import { readMigrationDatabaseUrl } from '../src/shared/config.js';
import { withPool } from '../src/shared/db.js';
import { runCli } from '../src/shared/cli.js';
import { seed } from '../src/database/seed.service.js';
await runCli(async () => {
  await withPool(readMigrationDatabaseUrl(), (pool) =>
    seed(pool, process.env.STAFF_USERNAME, process.env.STAFF_PASSWORD),
  );
  console.log(
    'Menu and staff seed completed. Existing accounts are unchanged.',
  );
}, 'Seed failed:');
