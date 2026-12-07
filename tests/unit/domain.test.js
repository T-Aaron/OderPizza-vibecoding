import { describe, expect, it } from 'vitest';
import {
  normalizeOrder as normalizeEntity,
  priceOrder,
  validateTransition,
} from '../../apps/server/src/orders/order.rules.js';
import { parseCreateOrderInput } from '../../apps/server/src/orders/order.dto.js';
function normalizeOrder(body) {
  return normalizeEntity(
    parseCreateOrderInput(body, '11111111-1111-4111-8111-111111111111').order,
  );
}
import { orderBody } from '../fixtures.js';

describe('order rules', () => {
  it('prices all items using trusted database prices', () => {
    const order = normalizeOrder({
      ...orderBody,
      total: 1,
      items: [
        { pizzaId: 1, quantity: 2, price: 1 },
        { pizzaId: 2, quantity: 1 },
      ],
    });
    expect(
      priceOrder(order.items, [
        { id: 1, name: 'A', price: 99000, active: true },
        { id: 2, name: 'B', price: 139000, active: true },
      ]).total,
    ).toBe(337000);
  });
  it.each([0, -1, 1.5, 21, '2', null])(
    'rejects invalid quantity %s',
    (quantity) => {
      expect(() =>
        normalizeOrder({ ...orderBody, items: [{ pizzaId: 1, quantity }] }),
      ).toThrow();
    },
  );
  it('merges duplicate pizza lines and rejects aggregate quantity above 20', () => {
    expect(
      normalizeOrder({
        ...orderBody,
        items: [
          { pizzaId: 1, quantity: 2 },
          { pizzaId: 1, quantity: 3 },
        ],
      }).items,
    ).toEqual([{ pizzaId: 1, quantity: 5 }]);
    expect(() =>
      normalizeOrder({
        ...orderBody,
        items: [
          { pizzaId: 1, quantity: 15 },
          { pizzaId: 1, quantity: 10 },
        ],
      }),
    ).toThrow();
  });
  it('rejects missing items, invalid contact and unavailable pizza', () => {
    expect(() => normalizeOrder({ ...orderBody, items: [] })).toThrow();
    expect(() =>
      normalizeOrder({ ...orderBody, phone: 'not a phone' }),
    ).toThrow();
    expect(() => priceOrder(orderBody.items, [])).toThrow();
    expect(() =>
      priceOrder(orderBody.items, [{ id: 1, active: false }]),
    ).toThrow();
  });
  it('enforces terminal states, ordered transitions and cancellation reasons', () => {
    expect(validateTransition('pending', 'confirmed')).toBeNull();
    expect(validateTransition('confirmed', 'cancelled', 'Khách đổi ý')).toBe(
      'Khách đổi ý',
    );
    expect(() => validateTransition('pending', 'completed')).toThrow();
    expect(() => validateTransition('pending', 'cancelled', '')).toThrow();
    expect(() =>
      validateTransition('completed', 'cancelled', 'Demo'),
    ).toThrow();
    expect(() => validateTransition('cancelled', 'confirmed')).toThrow();
  });
});
