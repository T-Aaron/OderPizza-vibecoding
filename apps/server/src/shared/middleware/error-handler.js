import {
  ValidationError,
  AuthenticationError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  UnsupportedMediaTypeError,
} from '../errors/index.js';

const statuses = new Map([
  [ValidationError, 400],
  [AuthenticationError, 401],
  [ForbiddenError, 403],
  [NotFoundError, 404],
  [ConflictError, 409],
  [UnsupportedMediaTypeError, 415],
]);

export function createErrorHandler(logger) {
  return (error, req, res, _next) => {
    const typedStatus = [...statuses].find(
      ([ErrorType]) => error instanceof ErrorType,
    )?.[1];
    // Express body-parser errors retain their original HTTP status and JSON message.
    const status =
      typedStatus ||
      (error.status >= 400 && error.status < 600 ? error.status : 500);
    if (status >= 500)
      logger.error(
        JSON.stringify({
          requestId: req.requestId,
          error: error.code || error.name,
        }),
      );
    res.status(status).json({
      error:
        status >= 500
          ? 'Hệ thống đang bận. Vui lòng thử lại.'
          : error.type === 'entity.parse.failed'
            ? 'JSON không hợp lệ.'
            : error.message,
      requestId: req.requestId,
    });
  };
}
