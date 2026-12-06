import { newDb } from 'pg-mem';
import { readFileSync } from 'node:fs';
const schema = readFileSync(
  new URL(
    '../apps/server/migrations/sql/1733440000000-initial.sql',
    import.meta.url,
  ),
  'utf8',
);
import { seed } from '../apps/server/src/seed.js';
import { createApp } from '../apps/server/src/app.js';
export const origin = 'http://localhost:3000';
export const username = 'test_operator';
export const password = 'test-only-password-123';
export const orderBody = {
  customerName: 'Khách Demo',
  phone: '0900000000',
  address: '123 Đường Demo',
  note: '',
  items: [{ pizzaId: 1, quantity: 2 }],
};
export async function memoryApp() {
  const db = newDb();
  db.public.none(schema);
  const { Pool } = db.adapters.createPg();
  const pool = new Pool();
  await seed(pool, username, password);
  return { pool, app: appFor(pool) };
}
export function appFor(pool, options = {}) {
  return createApp({
    pool,
    origin,
    logger: { info() {}, error() {} },
    rateLimitEnabled: false,
    webDir: '/nonexistent-pizza-test-web',
    ...options,
  });
}
