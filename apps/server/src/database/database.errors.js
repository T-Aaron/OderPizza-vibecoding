import { ValidationError } from '../shared/errors/index.js';

export const invalidRuntimeRole = () =>
  new ValidationError(
    'INVALID_RUNTIME_ROLE',
    'Runtime role must be a dedicated pizza_* identifier.',
  );
export const invalidRuntimePassword = () =>
  new ValidationError(
    'INVALID_RUNTIME_PASSWORD',
    'APP_DATABASE_PASSWORD must contain at least 24 characters and no null byte.',
  );
export const identicalDatabaseRoles = () =>
  new ValidationError(
    'IDENTICAL_DATABASE_ROLES',
    'Migration and runtime database roles must differ.',
  );
export const unmanagedRuntimeRole = () =>
  new ValidationError(
    'UNMANAGED_RUNTIME_ROLE',
    'Refusing to modify an unmanaged, privileged or owner runtime role.',
  );
