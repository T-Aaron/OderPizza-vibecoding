import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { NotFoundError } from './shared/errors/index.js';
import { createErrorHandler } from './shared/middleware/error-handler.js';
import { createRequestContext } from './shared/middleware/request-context.js';
import {
  createLimiterFactory,
  noStore,
  requireTrustedOrigin,
} from './shared/middleware/api-security.js';
import { createAuthService } from './auth/auth.service.js';
import { createAuthController } from './auth/auth.controller.js';
import { createAuthRouter } from './auth/auth.routes.js';
import { createStaffAuthentication } from './auth/auth.middleware.js';
import { createMenuService } from './menu/menu.service.js';
import { createMenuController } from './menu/menu.controller.js';
import { createMenuRouter } from './menu/menu.routes.js';
import { createHealthService } from './health/health.service.js';
import { createHealthController } from './health/health.controller.js';
import { createHealthRouter } from './health/health.routes.js';
import { createOrderService } from './orders/order.service.js';
import { createOrderController } from './orders/order.controller.js';
import {
  createPublicOrderRouter,
  createStaffOrderRouter,
} from './orders/order.routes.js';

export function createApp({
  pool,
  origin = 'http://localhost:3000',
  secureCookies = false,
  logger = console,
  rateLimitEnabled = true,
  webDir = fileURLToPath(new URL('../../web/dist', import.meta.url)),
}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:'],
          'upgrade-insecure-requests': secureCookies ? [] : null,
        },
      },
      strictTransportSecurity: secureCookies ? undefined : false,
    }),
  );
  app.use(createRequestContext(logger));
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());
  app.use('/api', noStore, requireTrustedOrigin(origin));

  const limiter = createLimiterFactory(rateLimitEnabled);
  const authService = createAuthService({ pool });
  const authenticate = createStaffAuthentication(authService);
  const menuService = createMenuService({ pool });
  const orderController = createOrderController(
    createOrderService({ pool, menuService }),
  );

  app.use(
    createHealthRouter(createHealthController(createHealthService({ pool }))),
  );
  app.use('/api/menu', createMenuRouter(createMenuController(menuService)));
  app.use('/api/orders', createPublicOrderRouter(orderController, { limiter }));
  app.use(
    '/api/auth',
    createAuthRouter(createAuthController(authService, { secureCookies }), {
      authenticate,
      limiter,
    }),
  );
  app.use('/api/staff', authenticate);
  app.use('/api/staff/orders', createStaffOrderRouter(orderController));
  app.use('/api', (_req, _res, next) =>
    next(new NotFoundError('API_NOT_FOUND', 'API không tồn tại.')),
  );
  if (existsSync(webDir)) {
    app.use(express.static(webDir));
    app.get('/{*path}', (_req, res) => res.sendFile(webDir + '/index.html'));
  }
  app.use(createErrorHandler(logger));
  return app;
}
