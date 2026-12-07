import { describe, expect, it } from 'vitest';
import { readMigrationDatabaseUrl } from '../../apps/server/src/shared/config.js';
import { assertRuntimeRoleConfig } from '../../apps/server/src/database/runtime-role.policy.js';

describe('separate administrative credentials', () => {
  it('never falls back to the runtime database URL for migrations', () => {
    expect(() =>
      readMigrationDatabaseUrl({
        DATABASE_URL: 'postgres://runtime@localhost/pizza',
      }),
    ).toThrow('MIGRATION_DATABASE_URL');
    expect(
      readMigrationDatabaseUrl({
        MIGRATION_DATABASE_URL: 'postgres://admin@localhost/pizza',
      }),
    ).toBe('postgres://admin@localhost/pizza');
  });

  it.each(['pizza', 'postgres', 'pizza_app;DROP ROLE pizza', 'pizza_"admin'])(
    'refuses unsafe runtime role %s',
    (role) => {
      expect(() => assertRuntimeRoleConfig(role, 'a'.repeat(32))).toThrow(
        'dedicated',
      );
    },
  );

  it('rejects missing, short and null-byte database passwords', () => {
    for (const password of [undefined, 'short', `${'a'.repeat(32)}\0`]) {
      expect(() => assertRuntimeRoleConfig('pizza_app', password)).toThrow(
        'APP_DATABASE_PASSWORD',
      );
    }
  });
});
