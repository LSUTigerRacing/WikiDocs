// Shapes shared by the frontend and backend.
//
// Types only, as a declaration file: a .ts source here would sit outside the backend's
// rootDir and break its build. Once a runtime export is needed (validators, constants),
// this package needs its own build step.

/** GET /v1/health */
export interface HealthResponse {
  status: 'ok';
  database: 'reachable';
}

/** Every error response. Built from the status code alone — see the backend's AllExceptionsFilter. */
export interface ErrorResponse {
  statusCode: number;
  error: string;
}
