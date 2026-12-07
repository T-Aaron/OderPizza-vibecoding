import { randomUUID } from 'node:crypto';

export function createRequestContext(logger) {
  return (req, res, next) => {
    req.requestId = randomUUID();
    res.setHeader('X-Request-Id', req.requestId);
    const started = Date.now();
    res.on('finish', () =>
      logger.info(
        JSON.stringify({
          requestId: req.requestId,
          method: req.method,
          status: res.statusCode,
          durationMs: Date.now() - started,
        }),
      ),
    );
    next();
  };
}
