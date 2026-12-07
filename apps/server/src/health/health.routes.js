import { Router } from 'express';

export function createHealthRouter(controller) {
  const router = Router();
  router.get('/healthz', controller.liveness);
  router.get('/readyz', controller.readiness);
  return router;
}
