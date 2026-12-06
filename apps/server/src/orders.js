import { randomBytes, randomUUID } from 'node:crypto';
import { transaction } from './db.js';
import {
  HttpError,
  normalizeOrder,
  priceOrder,
  requestHash,
  uuidPattern,
  validateTransition,
} from './domain.js';

export async function hydrateOrder(client, row, internal = false) {
  const items = (
    await client.query(
      'SELECT pizza_id AS "pizzaId",name,unit_price AS "unitPrice",quantity FROM order_items WHERE order_id=$1 ORDER BY id',
      [row.id],
    )
  ).rows;
  const result = {
    code: row.code,
    status: row.status,
    total: row.total,
    cancellationReason: row.cancellation_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items,
  };
  if (internal) {
    Object.assign(result, {
      id: row.id,
      customerName: row.customer_name,
      phone: row.phone,
      address: row.address,
      note: row.note,
    });
    result.history = (
      await client.query(
        'SELECT h.from_status AS "fromStatus",h.to_status AS "toStatus",h.reason,h.created_at AS "createdAt",s.username FROM order_history h LEFT JOIN staff s ON s.id=h.staff_id WHERE h.order_id=$1 ORDER BY h.id',
        [row.id],
      )
    ).rows;
  }
  return result;
}

export async function createOrder(pool, body, key) {
  if (!uuidPattern.test(key || ''))
    throw new HttpError(400, 'Idempotency-Key phải là UUID.');
  const order = normalizeOrder(body);
  const hash = requestHash(order);
  return transaction(pool, async (client) => {
    const existing = (
      await client.query('SELECT * FROM orders WHERE idempotency_key=$1', [key])
    ).rows[0];
    if (existing) return replay(existing);
    const menu = (await client.query('SELECT * FROM pizzas WHERE active=TRUE'))
      .rows;
    const { lines, total } = priceOrder(order.items, menu);
    const id = randomUUID();
    const code = `PZ-${randomBytes(6).toString('hex').toUpperCase()}`;
    const token = randomBytes(32).toString('hex');
    const inserted = (
      await client.query(
        'INSERT INTO orders(id,code,lookup_token,idempotency_key,request_hash,customer_name,phone,address,note,total) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT(idempotency_key) DO NOTHING RETURNING *',
        [
          id,
          code,
          token,
          key,
          hash,
          order.customerName,
          order.phone,
          order.address,
          order.note,
          total,
        ],
      )
    ).rows[0];
    // A concurrent retry waits on the unique index before reading the committed order.
    if (!inserted)
      return replay(
        (
          await client.query('SELECT * FROM orders WHERE idempotency_key=$1', [
            key,
          ])
        ).rows[0],
      );
    for (const line of lines)
      await client.query(
        'INSERT INTO order_items(order_id,pizza_id,name,unit_price,quantity) VALUES($1,$2,$3,$4,$5)',
        [id, line.pizzaId, line.name, line.unitPrice, line.quantity],
      );
    await client.query(
      "INSERT INTO order_history(order_id,to_status) VALUES($1,'pending')",
      [id],
    );
    return {
      ...(await hydrateOrder(client, inserted)),
      lookupToken: token,
      replayed: false,
    };
    async function replay(row) {
      if (row.request_hash !== hash)
        throw new HttpError(
          409,
          'Yêu cầu đã thay đổi. Hãy bắt đầu một đơn mới.',
        );
      return {
        ...(await hydrateOrder(client, row)),
        lookupToken: row.lookup_token,
        replayed: true,
      };
    }
  });
}

export async function updateStatus(pool, id, body, staffId) {
  if (!uuidPattern.test(id)) throw new HttpError(404, 'Không tìm thấy đơn.');
  return transaction(pool, async (client) => {
    const row = (
      await client.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [id])
    ).rows[0];
    if (!row) throw new HttpError(404, 'Không tìm thấy đơn.');
    if (row.status !== body.expectedStatus)
      throw new HttpError(
        409,
        'Đơn đã được cập nhật. Hãy kiểm tra trạng thái mới.',
      );
    const reason = validateTransition(row.status, body.status, body.reason);
    const updated = (
      await client.query(
        'UPDATE orders SET status=$1,cancellation_reason=$2,updated_at=NOW() WHERE id=$3 RETURNING *',
        [body.status, reason, id],
      )
    ).rows[0];
    await client.query(
      'INSERT INTO order_history(order_id,from_status,to_status,staff_id,reason) VALUES($1,$2,$3,$4,$5)',
      [id, row.status, body.status, staffId, reason],
    );
    return hydrateOrder(client, updated, true);
  });
}
