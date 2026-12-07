import { readConfig } from './shared/config.js';
import { createPool } from './shared/db.js';
import { createApp } from './app.js';
const config = readConfig();
const pool = createPool(config.databaseUrl);
pool.on('error', (error) =>
  console.error(JSON.stringify({ error: error.code || error.name })),
);
const server = createApp({ pool, ...config }).listen(
  config.port,
  '0.0.0.0',
  () => console.log(`Pizza House listening on port ${config.port}`),
);
function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
