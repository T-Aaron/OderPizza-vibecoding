import {
  ValidationError,
  NotFoundError,
  ConflictError,
} from '../shared/errors/index.js';

export const invalidOrderInput = (message) =>
  new ValidationError('INVALID_ORDER_INPUT', message);
export const orderNotFound = () =>
  new NotFoundError('ORDER_NOT_FOUND', 'Không tìm thấy đơn.');
export const orderStateConflict = () =>
  new ConflictError(
    'ORDER_STATE_CONFLICT',
    'Đơn đã được cập nhật. Hãy kiểm tra trạng thái mới.',
  );
export const orderRequestConflict = () =>
  new ConflictError(
    'ORDER_REQUEST_CONFLICT',
    'Yêu cầu đã thay đổi. Hãy bắt đầu một đơn mới.',
  );

export function requireOrder(row) {
  if (!row) throw orderNotFound();
  return row;
}
