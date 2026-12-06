import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resetTestDatabase } from '../database.js';
import { seed } from '../../apps/server/src/seed.js';
import { createApp } from '../../apps/server/src/app.js';
import { password, username } from '../helpers.js';
const webDir = fileURLToPath(new URL('../../apps/web/dist', import.meta.url));
if (!existsSync(webDir)) throw new Error('Run npm run build before E2E.');
const pool = await resetTestDatabase(process.env.E2E_DATABASE_URL);
await seed(pool, username, password);
const server = createApp({
  pool,
  origin: 'http://localhost:3100',
  webDir,
}).listen(3100, '0.0.0.0');
function stop() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
