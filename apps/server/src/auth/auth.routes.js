import { Router } from 'express';

export function createAuthRouter(controller, { authenticate, limiter }) {
  const router = Router();
  router.post('/login', limiter(10), controller.login);
  router.get('/me', authenticate, controller.me);
  router.post('/logout', controller.logout);
  return router;
}
