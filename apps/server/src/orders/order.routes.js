import { Router } from 'express';

export function createPublicOrderRouter(controller, { limiter }) {
  const router = Router();
  router.post('/', limiter(30), controller.create);
  router.get('/lookup/:token', limiter(120), controller.getPublic);
  return router;
}

export function createStaffOrderRouter(controller) {
  const router = Router();
  router.get('/', controller.list);
  router.get('/:id', controller.getStaff);
  router.patch('/:id/status', controller.updateStatus);
  return router;
}
