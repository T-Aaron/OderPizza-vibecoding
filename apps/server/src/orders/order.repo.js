import {
  Order,
  OrderItem,
  OrderHistoryEntry,
  OrderSummary,
} from './order.entity.js';

export async function findOrderById(client, id, { forUpdate = false } = {}) {
  const { rows } = await client.query(
    `SELECT * FROM orders WHERE id = $1${forUpdate ? ' FOR UPDATE' : ''}`,
    [id],
  );
  return toOrder(rows[0]);
}

export async function findOrderByIdempotencyKey(client, key) {
  const { rows } = await client.query(
    'SELECT * FROM orders WHERE idempotency_key = $1',
    [key],
  );
  return toOrder(rows[0]);
}

export async function findOrderByLookupToken(client, token) {
  const { rows } = await client.query(
    'SELECT * FROM orders WHERE lookup_token = $1',
    [token],
  );
  return toOrder(rows[0]);
}

export async function listOrderItems(client, orderId) {
  const { rows } = await client.query(
    `SELECT pizza_id AS "pizzaId", name, unit_price AS "unitPrice", quantity
     FROM order_items WHERE order_id = $1 ORDER BY id`,
    [orderId],
  );
  return rows.map((row) => new OrderItem(row));
}

export async function listOrderHistory(client, orderId) {
  const { rows } = await client.query(
    `SELECT h.from_status AS "fromStatus", h.to_status AS "toStatus", h.reason,
            h.created_at AS "createdAt", s.username
     FROM order_history h LEFT JOIN staff s ON s.id = h.staff_id
     WHERE h.order_id = $1 ORDER BY h.id`,
    [orderId],
  );
  return rows.map((row) => new OrderHistoryEntry(row));
}

export async function insertOrder(client, order) {
  const { rows } = await client.query(
    `INSERT INTO orders(id,code,lookup_token,idempotency_key,request_hash,customer_name,phone,address,note,total)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT(idempotency_key) DO NOTHING RETURNING *`,
    [
      order.id,
      order.code,
      order.lookupToken,
      order.key,
      order.hash,
      order.customerName,
      order.phone,
      order.address,
      order.note,
      order.total,
    ],
  );
  return toOrder(rows[0]);
}

export async function insertOrderItem(client, orderId, line) {
  await client.query(
    'INSERT INTO order_items(order_id,pizza_id,name,unit_price,quantity) VALUES($1,$2,$3,$4,$5)',
    [orderId, line.pizzaId, line.name, line.unitPrice, line.quantity],
  );
}

export async function insertOrderHistory(
  client,
  { orderId, fromStatus = null, toStatus, staffId = null, reason = null },
) {
  await client.query(
    'INSERT INTO order_history(order_id,from_status,to_status,staff_id,reason) VALUES($1,$2,$3,$4,$5)',
    [orderId, fromStatus, toStatus, staffId, reason],
  );
}

export async function changeOrderStatus(client, id, status, reason) {
  const { rows } = await client.query(
    'UPDATE orders SET status=$1,cancellation_reason=$2,updated_at=NOW() WHERE id=$3 RETURNING *',
    [status, reason, id],
  );
  return toOrder(rows[0]);
}

export async function listOrders(client, { status, page }) {
  const values = status ? [status] : [];
  const where = status ? ' WHERE status=$1' : '';
  const {
    rows: [count],
  } = await client.query(
    `SELECT COUNT(*) AS count FROM orders${where}`,
    values,
  );
  const { rows } = await client.query(
    `SELECT id,code,customer_name AS "customerName",total,status,created_at AS "createdAt" FROM orders${where} ORDER BY created_at DESC,id DESC LIMIT 20 OFFSET $${values.length + 1}`,
    [...values, (page - 1) * 20],
  );
  return {
    orders: rows.map((row) => new OrderSummary(row)),
    total: Number(count.count),
    page,
    pageSize: 20,
  };
}

function toOrder(row) {
  return row
    ? new Order({
        id: row.id,
        code: row.code,
        lookupToken: row.lookup_token,
        idempotencyKey: row.idempotency_key,
        requestHash: row.request_hash,
        customerName: row.customer_name,
        phone: row.phone,
        address: row.address,
        note: row.note,
        total: row.total,
        status: row.status,
        cancellationReason: row.cancellation_reason,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })
    : undefined;
}
