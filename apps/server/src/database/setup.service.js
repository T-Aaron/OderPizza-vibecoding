import { withPool } from '../shared/db.js';
import { seed } from './seed.service.js';
import { assertSeedPassword } from '../auth/auth.rules.js';
import { migrate } from './migrations.js';
import {
  assertRuntimeRoleConfig,
  RUNTIME_ROLE,
} from './runtime-role.policy.js';
import { provisionRuntimeRole } from './runtime-role.service.js';

export async function initializeDatabase({
  migrationDatabaseUrl,
  runtimePassword,
  username,
  password,
  runtimeRole = RUNTIME_ROLE,
}) {
  // Validate secrets before running migrations or writing seed data.
  assertSeedPassword(password);
  assertRuntimeRoleConfig(runtimeRole, runtimePassword);
  await migrate(migrationDatabaseUrl);
  await withPool(migrationDatabaseUrl, async (pool) => {
    await seed(pool, username, password);
    await provisionRuntimeRole(pool, {
      role: runtimeRole,
      password: runtimePassword,
    });
  });
}
