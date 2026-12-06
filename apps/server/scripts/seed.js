import { readConfig } from '../src/config.js';
import { createPool } from '../src/db.js';
import { seed } from '../src/seed.js';
const pool = createPool(readConfig().databaseUrl);
try {
  await seed(pool, process.env.STAFF_USERNAME, process.env.STAFF_PASSWORD);
  console.log(
    'Menu and staff seed completed. Existing accounts are unchanged.',
  );
} catch (error) {
  console.error('Seed failed:', error.code || error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
