import { createHash, randomBytes, randomUUID } from 'node:crypto';

export const newId = () => randomUUID();
export const randomToken = () => randomBytes(32).toString('hex');
export const newOrderCode = () =>
  `PZ-${randomBytes(6).toString('hex').toUpperCase()}`;
export const hashToken = (token) =>
  createHash('sha256').update(token).digest('hex');
export const requestHash = (value) => hashToken(JSON.stringify(value));
