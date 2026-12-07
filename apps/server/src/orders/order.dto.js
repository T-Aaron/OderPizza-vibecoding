import { uuidPattern } from '../shared/validation.js';
import { invalidOrderInput, orderNotFound } from './order.errors.js';

/** @typedef {{ customerName: string, phone: string, address: string, note: string, items: Array<{pizzaId: number, quantity: number}> }} CreateOrderInput */
function text(value, field, min, max) {
  if (
    typeof value !== 'string' ||
    value.trim().length < min ||
    value.trim().length > max
  ) {
    throw invalidOrderInput(`${field} không hợp lệ (${min}–${max} ký tự).`);
  }
  return value.trim();
}

export function parseCreateOrderInput(body, key) {
  // Preserve the original validation order: key, contact fields, then item array.
  if (!uuidPattern.test(key || ''))
    throw invalidOrderInput('Idempotency-Key phải là UUID.');
  if (!body || typeof body !== 'object')
    throw invalidOrderInput('Dữ liệu đơn hàng không hợp lệ.');
  const customerName = text(body.customerName, 'Tên', 2, 100);
  const phone = text(body.phone, 'Số điện thoại', 9, 20);
  if (
    !/^\+?[0-9 ()-]{9,20}$/.test(phone) ||
    phone.replace(/\D/g, '').length < 9
  )
    throw invalidOrderInput('Số điện thoại không hợp lệ.');
  const address = text(body.address, 'Địa chỉ', 5, 300);
  const note = text(body.note ?? '', 'Ghi chú', 0, 500);
  if (
    !Array.isArray(body.items) ||
    body.items.length < 1 ||
    body.items.length > 30
  )
    throw invalidOrderInput('Giỏ hàng phải có từ 1 đến 30 món.');
  return {
    key,
    order: { customerName, phone, address, note, items: body.items },
  };
}

export function parseOrderId(id) {
  if (!uuidPattern.test(id)) throw orderNotFound();
  return id;
}

export function parseLookupToken(token) {
  if (!/^[a-f0-9]{64}$/.test(token)) throw orderNotFound();
  return token;
}

export function parseStatusUpdate(body) {
  // Missing expectedStatus historically produces 409 after the row is found.
  // Do not introduce earlier required-field validation during a refactor.
  const input = body || {};
  return {
    expectedStatus: input.expectedStatus,
    status: input.status,
    reason: input.reason,
  };
}

export function parseOrderListQuery(query) {
  return { status: query.status || '', page: Number(query.page || 1) };
}

export function toPublicOrderDto(order) {
  return {
    code: order.code,
    status: order.status,
    total: order.total,
    cancellationReason: order.cancellationReason,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: order.items.map(({ pizzaId, name, unitPrice, quantity }) => ({
      pizzaId,
      name,
      unitPrice,
      quantity,
    })),
  };
}

export function toCreatedOrderDto(result) {
  return {
    ...toPublicOrderDto(result.order),
    lookupToken: result.lookupToken,
    replayed: result.replayed,
  };
}

export function toStaffOrderDto(order) {
  return {
    ...toPublicOrderDto(order),
    id: order.id,
    customerName: order.customerName,
    phone: order.phone,
    address: order.address,
    note: order.note,
    history: order.history.map(
      ({ fromStatus, toStatus, reason, createdAt, username }) => ({
        fromStatus,
        toStatus,
        reason,
        createdAt,
        username,
      }),
    ),
  };
}

export function toOrderListDto(result) {
  return {
    orders: result.orders.map(
      ({ id, code, customerName, total, status, createdAt }) => ({
        id,
        code,
        customerName,
        total,
        status,
        createdAt,
      }),
    ),
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
  };
}
