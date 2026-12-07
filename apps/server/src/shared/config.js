import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { ValidationError } from './errors/index.js';
dotenv.config({
  path: fileURLToPath(new URL('../../../../.env', import.meta.url)),
  quiet: true,
});

export function readMigrationDatabaseUrl(env = process.env) {
  if (!env.MIGRATION_DATABASE_URL) {
    throw new ValidationError(
      'MISSING_MIGRATION_DATABASE_URL',
      'MIGRATION_DATABASE_URL is required for migration, seed and setup.',
    );
  }
  return env.MIGRATION_DATABASE_URL;
}

export function readConfig() {
  const port = Number(process.env.PORT || 3000);
  const origin = process.env.APP_ORIGIN || `http://localhost:${port}`;
  if (!process.env.DATABASE_URL)
    throw new ValidationError(
      'MISSING_DATABASE_URL',
      'DATABASE_URL is required. See .env.example.',
    );
  if (new URL(origin).origin !== origin)
    throw new ValidationError(
      'INVALID_APP_ORIGIN',
      'APP_ORIGIN must be an origin without a trailing slash.',
    );
  return {
    port,
    origin,
    databaseUrl: process.env.DATABASE_URL,
    secureCookies: origin.startsWith('https:'),
  };
}
