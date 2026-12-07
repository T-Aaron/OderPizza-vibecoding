import { Router } from 'express';

export function createMenuRouter(controller) {
  const router = Router();
  router.get('/', controller.list);
  return router;
}
