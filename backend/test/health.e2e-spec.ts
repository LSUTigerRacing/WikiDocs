import { Controller, Get, HttpException, type LoggerService, Res } from '@nestjs/common';
import type { ServerResponse } from 'node:http';
import { Test } from '@nestjs/testing';
import type { ErrorResponse, HealthResponse } from '@wikidocs/contracts';
import { Pool } from 'pg';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PG_POOL } from '../database/database.module';

// A marker that must never reach a response body or a log line.
const LEAK = 'leakcheck';

@Controller('boom')
class BoomController {
  @Get()
  boom(): never {
    throw new Error(`${LEAK}: internal detail`);
  }

  @Get('bad-status')
  badStatus(): never {
    throw new HttpException('nonsense', 1000);
  }

  @Get('after-headers')
  afterHeaders(@Res() res: ServerResponse): never {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.write('partial');
    throw new Error(`${LEAK}: failed mid-stream`);
  }
}

class CollectingLogger implements LoggerService {
  lines: string[] = [];
  log(...args: unknown[]) { this.lines.push(JSON.stringify(args)); }
  error(...args: unknown[]) { this.lines.push(JSON.stringify(args)); }
  warn(...args: unknown[]) { this.lines.push(JSON.stringify(args)); }
}

async function start({ unreachableDb = false } = {}) {
  let builder = Test.createTestingModule({ imports: [AppModule], controllers: [BoomController] });
  if (unreachableDb) {
    builder = builder.overrideProvider(PG_POOL).useValue(
      new Pool({ connectionString: `postgres://${LEAK}:${LEAK}@127.0.0.1:1/${LEAK}`, connectionTimeoutMillis: 1000 }),
    );
  }
  const logger = new CollectingLogger();
  const app = (await builder.compile()).createNestApplication({ logger });
  configureApp(app);
  await app.listen(0);
  return { app, logger, url: await app.getUrl() };
}

describe('health and error shaping', () => {
  let ctx: Awaited<ReturnType<typeof start>>;
  afterEach(() => ctx.app.close());

  it('GET /v1/health reports the database reachable when it is up', async () => {
    ctx = await start();
    const res = await fetch(`${ctx.url}/v1/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual<HealthResponse>({ status: 'ok', database: 'reachable' });
  });

  it('GET /v1/health returns a generic 503 when the database is down, and the process stays up', async () => {
    ctx = await start({ unreachableDb: true });
    const res = await fetch(`${ctx.url}/v1/health`);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual<ErrorResponse>({ statusCode: 503, error: 'Service Unavailable' });

    // Still serving after the failure.
    expect((await fetch(`${ctx.url}/v1/health`)).status).toBe(503);
    // No host, credentials, or database name in the logs.
    expect(ctx.logger.lines.join('\n')).not.toMatch(new RegExp(`${LEAK}|127\\.0\\.0\\.1`));
  });

  it('unprefixed routes are not served', async () => {
    ctx = await start();
    const res = await fetch(`${ctx.url}/health`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual<ErrorResponse>({ statusCode: 404, error: 'Not Found' });
  });

  it('an unmapped exception is shaped generically, with nothing internal in the body or logs', async () => {
    ctx = await start();
    const res = await fetch(`${ctx.url}/v1/boom`);
    const text = await res.text();
    expect(res.status).toBe(500);
    expect(JSON.parse(text)).toEqual<ErrorResponse>({ statusCode: 500, error: 'Internal Server Error' });
    expect(text).not.toContain(LEAK);
    expect(ctx.logger.lines.join('\n')).not.toContain(LEAK);
  });

  it('an HttpException with a status that is not an error status takes the default branch', async () => {
    ctx = await start();
    const res = await fetch(`${ctx.url}/v1/boom/bad-status`);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual<ErrorResponse>({ statusCode: 500, error: 'Internal Server Error' });
  });

  it('an error after the response started ends it cleanly, and the server keeps serving', async () => {
    ctx = await start();
    const res = await fetch(`${ctx.url}/v1/boom/after-headers`);
    expect(res.status).toBe(200); // already sent before the failure; it cannot be changed
    expect(await res.text()).toBe('partial');
    expect(ctx.logger.lines.join('\n')).not.toContain(LEAK);
    expect((await fetch(`${ctx.url}/v1/health`)).status).toBe(200);
  });
});
