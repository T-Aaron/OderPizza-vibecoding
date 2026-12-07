import { readMigrationDatabaseUrl } from '../src/shared/config.js';
import { runCli } from '../src/shared/cli.js';
import { initializeDatabase } from '../src/database/setup.service.js';
await runCli(async () => {
  await initializeDatabase({
    migrationDatabaseUrl: readMigrationDatabaseUrl(),
    runtimePassword: process.env.APP_DATABASE_PASSWORD,
    username: process.env.STAFF_USERNAME,
    password: process.env.STAFF_PASSWORD,
  });
  console.log(
    'Database initialized with a restricted runtime role. Existing data and accounts are preserved.',
  );
}, 'Database initialization failed:');
