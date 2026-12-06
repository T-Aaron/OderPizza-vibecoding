import { createHash } from 'node:crypto';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const statuses = [
  'pending',
  'confirmed',
  'preparing',
  'delivering',
  'completed',
  'cancelled',
];
const transitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['delivering'],
  delivering: ['completed'],
  completed: [],
  cancelled: [],
};
export const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function text(value, field, min, max) {
  if (
    typeof value !== 'string' ||
    value.trim().length < min ||
    value.trim().length > max
  )
    throw new HttpError(400, `${field} không hợp lệ (${min}–${max} ký tự).`);
  return value.trim();
}
export function normalizeOrder(body) {
  if (!body || typeof body !== 'object')
    throw new HttpError(400, 'Dữ liệu đơn hàng không hợp lệ.');
  const customerName = text(body.customerName, 'Tên', 2, 100);
  const phone = text(body.phone, 'Số điện thoại', 9, 20);
  if (
    !/^\+?[0-9 ()-]{9,20}$/.test(phone) ||
    phone.replace(/\D/g, '').length < 9
  )
    throw new HttpError(400, 'Số điện thoại không hợp lệ.');
  const address = text(body.address, 'Địa chỉ', 5, 300);
  const note = text(body.note ?? '', 'Ghi chú', 0, 500);
  if (
    !Array.isArray(body.items) ||
    body.items.length < 1 ||
    body.items.length > 30
  )
    throw new HttpError(400, 'Giỏ hàng phải có từ 1 đến 30 món.');
  const merged = new Map();
  for (const item of body.items) {
    if (
      !item ||
      !Number.isInteger(item.pizzaId) ||
      item.pizzaId < 1 ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 20
    )
      throw new HttpError(400, 'Món hoặc số lượng không hợp lệ (1–20).');
    const quantity = (merged.get(item.pizzaId) || 0) + item.quantity;
    if (quantity > 20) throw new HttpError(400, 'Mỗi món tối đa 20 chiếc.');
    merged.set(item.pizzaId, quantity);
  }
  return {
    customerName,
    phone,
    address,
    note,
    items: [...merged]
      .sort(([a], [b]) => a - b)
      .map(([pizzaId, quantity]) => ({ pizzaId, quantity })),
  };
}
export function priceOrder(items, menu) {
  const lines = items.map(({ pizzaId, quantity }) => {
    const pizza = menu.find((p) => p.id === pizzaId && p.active);
    if (!pizza)
      throw new HttpError(400, 'Một món không còn được bán. Hãy tải lại menu.');
    return { pizzaId, name: pizza.name, unitPrice: pizza.price, quantity };
  });
  return {
    lines,
    total: lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0),
  };
}
export function requestHash(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}
export function validateTransition(current, next, reason) {
  if (!transitions[current]?.includes(next))
    throw new HttpError(400, 'Không thể chuyển sang trạng thái này.');
  if (next === 'cancelled') return text(reason, 'Lý do hủy', 3, 300);
  return null;
}
