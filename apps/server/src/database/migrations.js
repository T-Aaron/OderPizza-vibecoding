import { runner } from 'node-pg-migrate';
import { fileURLToPath } from 'node:url';

export async function migrate(databaseUrl) {
  await runner({
    databaseUrl,
    dir: fileURLToPath(new URL('../../migrations', import.meta.url)),
    direction: 'up',
    migrationsTable: 'pgmigrations',
    count: Infinity,
  });
}
