import * as repo from './auth.repo.js';
import {
  assertSeedPassword,
  assertSeedUsername,
  isPasswordWithinBcryptLimit,
  SESSION_LIFETIME_MS,
} from './auth.rules.js';
import { Staff, StaffActor, Session } from './auth.entity.js';
import {
  authenticationRequired,
  invalidCredentials,
  invalidCredentialsInput,
  sessionExpired,
} from './auth.errors.js';
import { hashPassword, verifyPassword } from './password.js';
import { hashToken, newId, randomToken } from '../shared/crypto.js';
import { isOpaqueToken } from '../shared/validation.js';

export function createAuthService({ pool }) {
  return {
    async login({ username, password }) {
      if (!isPasswordWithinBcryptLimit(password))
        throw invalidCredentialsInput();
      const staff = await repo.findStaffByUsername(pool, username);
      const matches = await verifyPassword(password, staff?.passwordHash);
      if (!staff || !matches) throw invalidCredentials();
      const token = randomToken();
      await repo.deleteExpiredSessions(pool);
      await repo.insertSession(
        pool,
        new Session({
          tokenHash: hashToken(token),
          staffId: staff.id,
          expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS),
        }),
      );
      return {
        actor: new StaffActor(staff),
        token,
        maxAge: SESSION_LIFETIME_MS,
      };
    },
    async authenticate(token) {
      if (!isOpaqueToken(token)) throw authenticationRequired();
      const staff = await repo.findSessionActor(pool, hashToken(token));
      if (!staff) throw sessionExpired();
      return staff;
    },
    async logout(token) {
      if (token) await repo.deleteSession(pool, hashToken(token));
    },
  };
}

export async function prepareSeedStaff(username, password) {
  assertSeedUsername(username);
  assertSeedPassword(password);
  return new Staff({
    id: newId(),
    username,
    passwordHash: await hashPassword(password),
  });
}

export async function seedStaff(client, staff) {
  await repo.createStaffIfAbsent(client, staff);
}
