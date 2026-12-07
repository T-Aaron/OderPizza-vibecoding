import {
  identicalDatabaseRoles,
  invalidRuntimePassword,
  invalidRuntimeRole,
  unmanagedRuntimeRole,
} from './database.errors.js';

export const RUNTIME_ROLE = 'pizza_app';
export const ROLE_MARKER = 'pizza-house managed runtime role';

export function assertRuntimeRoleConfig(role, password) {
  if (typeof role !== 'string' || !/^pizza_[a-z0-9_]{1,50}$/.test(role))
    throw invalidRuntimeRole();
  if (
    typeof password !== 'string' ||
    password.length < 24 ||
    password.includes('\0')
  )
    throw invalidRuntimePassword();
}

export function assertDifferentDatabaseRoles(admin, role) {
  if (admin === role) throw identicalDatabaseRoles();
}

export function assertManagedRuntimeRole(existing, memberships, ownership) {
  if (!existing) return;
  const privileged =
    existing.rolsuper ||
    existing.rolcreatedb ||
    existing.rolcreaterole ||
    existing.rolreplication ||
    existing.rolbypassrls;
  if (
    existing.marker !== ROLE_MARKER ||
    privileged ||
    memberships.length ||
    ownership.length
  )
    throw unmanagedRuntimeRole();
}
