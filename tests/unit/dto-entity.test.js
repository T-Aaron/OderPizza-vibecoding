import { describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import { isPasswordWithinBcryptLimit } from '../../apps/server/src/auth/auth.rules.js';
import {
  parseCreateOrderInput,
  toPublicOrderDto,
  toStaffOrderDto,
} from '../../apps/server/src/orders/order.dto.js';
import {
  normalizeOrder,
  priceOrder,
  validateTransition,
} from '../../apps/server/src/orders/order.rules.js';
import { orderBody } from '../fixtures.js';
import { Order } from '../../apps/server/src/orders/order.entity.js';

describe('framework-free entity and DTO contracts', () => {
  it.each([
    '',
    'a'.repeat(72),
    'a'.repeat(73),
    String.fromCodePoint(0x1f355).repeat(18),
    `${String.fromCodePoint(0x1f355).repeat(18)}x`,
    '\ud800'.repeat(24),
    '\ud800'.repeat(25),
  ])('preserves bcrypt byte-limit behavior for %j', (value) => {
    expect(isPasswordWithinBcryptLimit(value)).toBe(!bcrypt.truncates(value));
  });

  it('keeps transport normalization separate from quantity/pricing rules', () => {
    const { order } = parseCreateOrderInput(
      {
        ...orderBody,
        customerName: ' Demo ',
        items: [
          { pizzaId: 1, quantity: 1 },
          { pizzaId: 1, quantity: 2 },
        ],
      },
      '11111111-1111-4111-8111-111111111111',
    );
    expect(order.customerName).toBe('Demo');
    expect(order.items).toHaveLength(2);
    const entity = normalizeOrder(order);
    expect(entity.items).toEqual([{ pizzaId: 1, quantity: 3 }]);
    expect(
      priceOrder(entity.items, [
        { id: 1, name: 'Pizza', price: 99000, active: true },
      ]).total,
    ).toBe(297000);
    expect(validateTransition('pending', 'confirmed')).toBeNull();
  });

  it('whitelists public fields even when a service result contains private data', () => {
    const source = new Order({
      id: 'id',
      code: 'PZ-test',
      status: 'pending',
      total: 1,
      cancellationReason: null,
      createdAt: new Date(0),
      updatedAt: new Date(0),
      customerName: 'Private',
      phone: 'private',
      address: 'private',
      note: 'private',
      lookupToken: 'private-token',
      requestHash: 'private-hash',
      items: [
        {
          pizzaId: 1,
          name: 'Pizza',
          unitPrice: 1,
          quantity: 1,
          privateValue: 'secret',
        },
      ],
      history: [],
    });
    const dto = toPublicOrderDto(source);
    expect(Object.keys(dto).sort()).toEqual([
      'cancellationReason',
      'code',
      'createdAt',
      'items',
      'status',
      'total',
      'updatedAt',
    ]);
    expect(JSON.stringify(dto)).not.toContain('private');
    expect(dto.items[0]).not.toHaveProperty('privateValue');
    expect(toStaffOrderDto(source)).toHaveProperty('customerName', 'Private');
  });
});
