import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { type IncomingMessage, type ServerResponse, STATUS_CODES } from 'node:http';
import type { ErrorResponse } from '@wikidocs/contracts';

/**
 * The only place an error response is shaped. v2's denial semantics — absent and forbidden
 * responses byte-identical — depend on nothing else writing error bodies.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<IncomingMessage & { id?: string }>();
    const res = http.getResponse<ServerResponse>();

    // Only an HttpException carrying a real error status is trusted. Everything else — driver
    // errors, constraint violations that may carry a title, plain Errors, an HttpException built
    // with a nonsense status — takes this default branch.
    const status =
      exception instanceof HttpException && isErrorStatus(exception.getStatus()) ? exception.getStatus() : 500;

    // Class name and error code only. Messages and stacks can carry content or connection
    // details, so they never reach a log line.
    // ponytail: debugging a 500 from its class name alone is slow; add a redacted dev-only stack if it hurts.
    if (status >= 500 || res.headersSent) {
      this.logger.error({ requestId: req.id, status, exception: nameOf(exception), code: codeOf(exception) });
    }

    // The response already started (streaming, say), so its status and headers are gone. Writing
    // them now would throw from inside the only error path. End it; the log line above records why.
    if (res.headersSent) {
      res.end();
      return;
    }

    // Built from the status alone, never from the exception, so nothing it carries reaches the client.
    const body: ErrorResponse = { statusCode: status, error: STATUS_CODES[status] ?? 'Error' };
    res.statusCode = status;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(body));
  }
}

const isErrorStatus = (status: number): boolean => Number.isInteger(status) && status >= 400 && status <= 599;

const nameOf = (e: unknown): string => (e instanceof Error ? e.constructor.name : typeof e);

const codeOf = (e: unknown): string | undefined =>
  typeof e === 'object' && e !== null && 'code' in e ? String(e.code) : undefined;
