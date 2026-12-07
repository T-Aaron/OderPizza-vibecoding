import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resetTestDatabase } from '../database.js';
import { seed } from '../../apps/server/src/database/seed.service.js';
import { createApp } from '../../apps/server/src/app.js';
import { createPool } from '../../apps/server/src/shared/db.js';
import { provisionRuntimeRole } from '../../apps/server/src/database/runtime-role.service.js';
import { randomBytes } from 'node:crypto';
import { password, username } from '../helpers.js';
const webDir = fileURLToPath(new URL('../../apps/web/dist', import.meta.url));
if (!existsSync(webDir)) throw new Error('Run npm run build before E2E.');
const admin = await resetTestDatabase(process.env.E2E_DATABASE_URL);
let pool;
try {
  await seed(admin, username, password);
  const runtimePassword = randomBytes(24).toString('hex');
  const role = 'pizza_e2e_app';
  await provisionRuntimeRole(admin, { role, password: runtimePassword });
  const connection = new URL(process.env.E2E_DATABASE_URL);
  connection.username = role;
  connection.password = runtimePassword;
  pool = createPool(connection.toString());
} finally {
  await admin.end();
}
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
