import { describe, expect, it } from 'vitest';
import { resetTestDatabase } from '../database.js';

describe('destructive test database reset safety', () => {
  it('requires an explicit connection URL', async () => {
    await expect(resetTestDatabase(undefined)).rejects.toThrow('dedicated');
  });
  it.each(['pizza', 'postgres', 'customer_test', 'pizza_test_backup'])(
    'refuses database %s before connecting',
    async (name) => {
      await expect(
        resetTestDatabase(`postgres://user:unused@localhost:1/${name}`),
      ).rejects.toThrow('Refusing database reset');
    },
  );
  it('refuses the configured application database even when its name ends in _test', async () => {
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL =
      'postgres://user:unused@localhost:1/pizza_protected_test';
    try {
      await expect(resetTestDatabase(process.env.DATABASE_URL)).rejects.toThrow(
        'application database',
      );
    } finally {
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
    }
  });
});
