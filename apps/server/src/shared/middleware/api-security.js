import { rateLimit } from 'express-rate-limit';
import { ForbiddenError, UnsupportedMediaTypeError } from '../errors/index.js';

export function noStore(_req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}

export function requireTrustedOrigin(origin) {
  return (req, _res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (
      req.get('origin') !== origin ||
      req.get('sec-fetch-site') === 'cross-site'
    ) {
      return next(
        new ForbiddenError('UNTRUSTED_ORIGIN', 'Nguồn yêu cầu không hợp lệ.'),
      );
    }
    if (!req.is('application/json')) {
      return next(
        new UnsupportedMediaTypeError(
          'UNSUPPORTED_MEDIA_TYPE',
          'Yêu cầu phải dùng application/json.',
        ),
      );
    }
    next();
  };
}

export function createLimiterFactory(enabled) {
  return (limit, windowMs = 15 * 60 * 1000) =>
    rateLimit({
      windowMs,
      limit,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      skip: () => !enabled,
      message: { error: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.' },
    });
}
