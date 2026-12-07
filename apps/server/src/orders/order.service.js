import * as repo from './order.repo.js';
import { Order } from './order.entity.js';
import {
  normalizeOrder,
  priceOrder,
  validateOrderList,
  validateTransition,
} from './order.rules.js';
import {
  orderRequestConflict,
  orderStateConflict,
  requireOrder,
} from './order.errors.js';
import { transaction } from '../shared/db.js';
import {
  newId,
  newOrderCode,
  randomToken,
  requestHash,
} from '../shared/crypto.js';

async function loadPublicOrder(client, row) {
  return new Order({
    ...row,
    items: await repo.listOrderItems(client, row.id),
  });
}

async function loadStaffOrder(client, row) {
  return new Order({
    ...(await loadPublicOrder(client, row)),
    history: await repo.listOrderHistory(client, row.id),
  });
}

export function createOrderService({ pool, menuService }) {
  return {
    async create({ order: input, key }) {
      const order = normalizeOrder(input);
      const hash = requestHash(order);
      return transaction(pool, async (client) => {
        async function replay(row) {
          if (row.requestHash !== hash) throw orderRequestConflict();
          return {
            order: await loadPublicOrder(client, row),
            lookupToken: row.lookupToken,
            replayed: true,
          };
        }
        const existing = await repo.findOrderByIdempotencyKey(client, key);
        if (existing) return replay(existing);
        const menu = await menuService.getAvailablePizzas(client);
        const { lines, total } = priceOrder(order.items, menu);
        const id = newId();
        const code = newOrderCode();
        const token = randomToken();
        const inserted = await repo.insertOrder(client, {
          ...order,
          id,
          code,
          lookupToken: token,
          key,
          hash,
          total,
        });
        // Preserve the unique-index wait and subsequent READ COMMITTED replay.
        if (!inserted)
          return replay(await repo.findOrderByIdempotencyKey(client, key));
        for (const line of lines) await repo.insertOrderItem(client, id, line);
        await repo.insertOrderHistory(client, {
          orderId: id,
          toStatus: 'pending',
        });
        return {
          order: await loadPublicOrder(client, inserted),
          lookupToken: token,
          replayed: false,
        };
      });
    },
    async getPublic(token) {
      return loadPublicOrder(
        pool,
        requireOrder(await repo.findOrderByLookupToken(pool, token)),
      );
    },
    async getStaff(id) {
      return loadStaffOrder(
        pool,
        requireOrder(await repo.findOrderById(pool, id)),
      );
    },
    async list(query) {
      validateOrderList(query);
      return repo.listOrders(pool, query);
    },
    async updateStatus(id, body, staffId) {
      return transaction(pool, async (client) => {
        const row = requireOrder(
          await repo.findOrderById(client, id, { forUpdate: true }),
        );
        if (row.status !== body.expectedStatus) throw orderStateConflict();
        const reason = validateTransition(row.status, body.status, body.reason);
        const updated = await repo.changeOrderStatus(
          client,
          id,
          body.status,
          reason,
        );
        await repo.insertOrderHistory(client, {
          orderId: id,
          fromStatus: row.status,
          toStatus: body.status,
          staffId,
          reason,
        });
        return loadStaffOrder(client, updated);
      });
    },
  };
}
