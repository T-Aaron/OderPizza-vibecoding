import { newDb } from 'pg-mem';
import { readFileSync } from 'node:fs';
const schema = readFileSync(
  new URL(
    '../apps/server/migrations/sql/1733440000000-initial.sql',
    import.meta.url,
  ),
  'utf8',
);
import { seed } from '../apps/server/src/database/seed.service.js';
import { createApp } from '../apps/server/src/app.js';
import { origin, username, password } from './fixtures.js';
export { origin, username, password, orderBody } from './fixtures.js';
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
