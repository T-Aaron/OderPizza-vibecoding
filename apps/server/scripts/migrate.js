import { fileURLToPath } from 'node:url';
import { readMigrationDatabaseUrl } from '../src/shared/config.js';
import { runCli } from '../src/shared/cli.js';
import { migrate } from '../src/database/migrations.js';
export { migrate };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await runCli(() => migrate(readMigrationDatabaseUrl()), 'Migration failed:');
}
