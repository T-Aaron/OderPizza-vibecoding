import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
dotenv.config({
  path: fileURLToPath(new URL('../../../.env', import.meta.url)),
  quiet: true,
});

export function readConfig() {
  const port = Number(process.env.PORT || 3000);
  const origin = process.env.APP_ORIGIN || `http://localhost:${port}`;
  if (!process.env.DATABASE_URL)
    throw new Error('DATABASE_URL is required. See .env.example.');
  if (new URL(origin).origin !== origin)
    throw new Error('APP_ORIGIN must be an origin without a trailing slash.');
  return {
    port,
    origin,
    databaseUrl: process.env.DATABASE_URL,
    secureCookies: origin.startsWith('https:'),
  };
}
