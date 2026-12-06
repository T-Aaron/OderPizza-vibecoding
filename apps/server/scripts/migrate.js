import { runner } from 'node-pg-migrate';
import { fileURLToPath } from 'node:url';
import { readConfig } from '../src/config.js';

export async function migrate(databaseUrl) {
  await runner({
    databaseUrl,
    dir: fileURLToPath(new URL('../migrations', import.meta.url)),
    direction: 'up',
    migrationsTable: 'pgmigrations',
    count: Infinity,
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await migrate(readConfig().databaseUrl);
  } catch (error) {
    console.error('Migration failed:', error.code || error.message);
    process.exitCode = 1;
  }
}
