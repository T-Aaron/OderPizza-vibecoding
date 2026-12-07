import { describe, expect, it } from 'vitest';
import {
  Staff,
  StaffActor,
  Session,
} from '../../apps/server/src/auth/auth.entity.js';
import { Pizza } from '../../apps/server/src/menu/menu.entity.js';
import {
  Order,
  OrderItem,
  OrderHistoryEntry,
  OrderSummary,
} from '../../apps/server/src/orders/order.entity.js';
import { RuntimeRole } from '../../apps/server/src/database/runtime-role.entity.js';

describe('constructor-only data entities', () => {
  it.each([
    Staff,
    StaffActor,
    Session,
    Pizza,
    Order,
    OrderItem,
    OrderHistoryEntry,
    OrderSummary,
    RuntimeRole,
  ])('%s declares data without behavioral methods', (Entity) => {
    expect(Object.getOwnPropertyNames(Entity.prototype)).toEqual([
      'constructor',
    ]);
    expect(new Entity({})).toBeInstanceOf(Entity);
  });

  it('does not calculate prices, validate state or normalize input in the constructor', () => {
    const entity = new Order({
      id: 'id',
      status: 'unknown',
      total: -1,
      customerName: ' Original ',
    });
    expect(entity.status).toBe('unknown');
    expect(entity.total).toBe(-1);
    expect(entity.customerName).toBe(' Original ');
    expect(entity.items).toEqual([]);
    expect(entity.history).toEqual([]);
  });
});
