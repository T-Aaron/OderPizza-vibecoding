import '../apps/server/src/shared/config.js';
import { createPool } from '../apps/server/src/shared/db.js';
import { migrate } from '../apps/server/scripts/migrate.js';

export async function resetTestDatabase(connectionString) {
  if (!connectionString)
    throw new Error(
      'Set TEST_DATABASE_URL or E2E_DATABASE_URL to a dedicated *_test database.',
    );
  const url = new URL(connectionString);
  const name = decodeURIComponent(url.pathname.slice(1));
  if (!/^pizza(?:_[a-z0-9]+)*_test$/.test(name))
    throw new Error(
      'Refusing database reset: database must match pizza*_test.',
    );
  if (
    process.env.DATABASE_URL &&
    new URL(process.env.DATABASE_URL).pathname === url.pathname
  )
    throw new Error('Refusing to reset the application database.');
  const pool = createPool(connectionString);
  try {
    await pool.query('DROP SCHEMA public CASCADE');
    await pool.query('CREATE SCHEMA public');
    await migrate(connectionString);
    return pool;
  } catch (err) {
    await pool.end();
    throw err;
  }
}
