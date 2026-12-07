import { invalidOrderInput } from './order.errors.js';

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

export function normalizeOrder(order) {
  const merged = new Map();
  for (const item of order.items) {
    if (
      !item ||
      !Number.isInteger(item.pizzaId) ||
      item.pizzaId < 1 ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 20
    ) {
      throw invalidOrderInput('Món hoặc số lượng không hợp lệ (1–20).');
    }
    const quantity = (merged.get(item.pizzaId) || 0) + item.quantity;
    if (quantity > 20) throw invalidOrderInput('Mỗi món tối đa 20 chiếc.');
    merged.set(item.pizzaId, quantity);
  }
  return {
    customerName: order.customerName,
    phone: order.phone,
    address: order.address,
    note: order.note,
    items: [...merged]
      .sort(([a], [b]) => a - b)
      .map(([pizzaId, quantity]) => ({ pizzaId, quantity })),
  };
}

export function priceOrder(items, menu) {
  const lines = items.map(({ pizzaId, quantity }) => {
    const pizza = menu.find((p) => p.id === pizzaId && p.active);
    if (!pizza)
      throw invalidOrderInput('Một món không còn được bán. Hãy tải lại menu.');
    return { pizzaId, name: pizza.name, unitPrice: pizza.price, quantity };
  });
  return {
    lines,
    total: lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0),
  };
}

export function validateTransition(current, next, reason) {
  if (!transitions[current]?.includes(next))
    throw invalidOrderInput('Không thể chuyển sang trạng thái này.');
  if (next !== 'cancelled') return null;
  if (
    typeof reason !== 'string' ||
    reason.trim().length < 3 ||
    reason.trim().length > 300
  )
    throw invalidOrderInput('Lý do hủy không hợp lệ (3–300 ký tự).');
  return reason.trim();
}

export function validateOrderList({ status, page }) {
  if (
    (status && !statuses.includes(status)) ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > 10000
  )
    throw invalidOrderInput('Bộ lọc không hợp lệ.');
}
