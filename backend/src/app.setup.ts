import { type INestApplication, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

const logger = new Logger('HTTP');

/** Everything main.ts applies to the app. Shared with the tests so they exercise the same wiring. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('v1');
  app.useGlobalFilters(new AllExceptionsFilter());

  app.use((req: IncomingMessage & { id?: string; originalUrl?: string }, res: ServerResponse, next: () => void) => {
    const started = performance.now();
    req.id = randomUUID();
    res.setHeader('x-request-id', req.id);
    // 'close', not 'finish': 'finish' never fires when the client gives up first, and those
    // abandoned requests are exactly the slow and stuck ones worth seeing.
    res.on('close', () =>
      logger.log({
        requestId: req.id,
        method: req.method,
        // Path only. A query string can carry search terms, which are content.
        path: (req.originalUrl ?? req.url ?? '').split('?')[0],
        status: res.statusCode,
        completed: res.writableFinished,
        ms: Math.round(performance.now() - started),
      }),
    );
    next();
  });
}
