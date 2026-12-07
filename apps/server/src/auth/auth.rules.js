import { invalidSeedPassword, invalidSeedUsername } from './auth.errors.js';

export const SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000;

export function isPasswordWithinBcryptLimit(password) {
  return (
    typeof password === 'string' &&
    new TextEncoder().encode(password).length <= 72
  );
}

export function assertSeedPassword(password) {
  if (!isPasswordWithinBcryptLimit(password) || password.length < 12)
    throw invalidSeedPassword();
}

export function assertSeedUsername(username) {
  if (!username || !/^[a-zA-Z0-9_.-]{3,50}$/.test(username))
    throw invalidSeedUsername();
}
