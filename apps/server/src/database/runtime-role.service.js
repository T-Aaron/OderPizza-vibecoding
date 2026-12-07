import * as repo from './runtime-role.repo.js';
import {
  assertDifferentDatabaseRoles,
  assertManagedRuntimeRole,
  assertRuntimeRoleConfig,
  ROLE_MARKER,
  RUNTIME_ROLE,
} from './runtime-role.policy.js';
import { transaction } from '../shared/db.js';

export async function provisionRuntimeRole(
  pool,
  { role = RUNTIME_ROLE, password },
) {
  assertRuntimeRoleConfig(role, password);
  await transaction(pool, async (client) => {
    await repo.lockRuntimeRole(client, role);
    const names = await repo.getProvisioningNames(client, role, password);
    assertDifferentDatabaseRoles(names.admin, role);
    const existing = await repo.findRuntimeRole(client, role);
    if (existing) {
      const memberships = await repo.listRoleMemberships(client, existing.oid);
      const ownership = await repo.listRoleOwnership(client, existing.oid);
      assertManagedRuntimeRole(existing, memberships, ownership);
    }
    await repo.saveRuntimeRole(client, names, {
      exists: Boolean(existing),
      marker: ROLE_MARKER,
    });
    await repo.revokeRuntimePrivileges(client, names);
    await repo.grantRuntimePrivileges(client, names);
  });
}

export const inspectRuntimeRole = (pool) => repo.readRuntimePrivileges(pool);
