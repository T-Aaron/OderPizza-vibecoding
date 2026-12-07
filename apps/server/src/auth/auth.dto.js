import { invalidCredentialsInput } from './auth.errors.js';

/** @typedef {{ username: string, password: string }} LoginInput */
export function parseLoginInput(body) {
  const { username, password } = body || {};
  if (typeof username !== 'string' || username.length > 50)
    throw invalidCredentialsInput();
  return { username, password };
}

/** @returns {{ username: string }} */
export const toUserDto = (actor) => ({ username: actor.username });
export const toLogoutDto = () => ({ ok: true });
