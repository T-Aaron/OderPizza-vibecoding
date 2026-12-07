import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { memoryApp, origin } from '../helpers.js';
import { seed } from '../../apps/server/src/database/seed.service.js';

describe('bcrypt password byte boundary', () => {
  let pool;
  let app;
  const prefix = String.fromCodePoint(0x1f355).repeat(18);

  beforeAll(async () => {
    ({ pool, app } = await memoryApp());
  });
  afterAll(async () => {
    await pool?.end();
  });

  it('rejects seed passwords above 72 bytes before writing anything', async () => {
    const invalid = `${prefix}A`;
    expect(invalid.length).toBeLessThan(72);
    expect(Buffer.byteLength(invalid, 'utf8')).toBe(73);
    await expect(seed(pool, 'invalid_unicode', invalid)).rejects.toThrow('72');
    expect(
      (
        await pool.query('SELECT id FROM staff WHERE username=$1', [
          'invalid_unicode',
        ])
      ).rows,
    ).toHaveLength(0);
  });

  it('rejects both suffix variants of a legacy truncated password', async () => {
    const username = 'legacy_unicode';
    const hash = await bcrypt.hash(`${prefix}A`, 4);
    await pool.query(
      'INSERT INTO staff(id,username,password_hash) VALUES($1,$2,$3)',
      [randomUUID(), username, hash],
    );
    for (const suffix of ['A', 'B']) {
      const response = await request(app)
        .post('/api/auth/login')
        .set('Origin', origin)
        .send({ username, password: `${prefix}${suffix}` });
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
      expect(response.headers['set-cookie']).toBeUndefined();
    }
  });

  it.each([
    ['ascii', 'x'.repeat(72)],
    ['unicode', prefix],
  ])(
    'accepts %s passwords of exactly 72 UTF-8 bytes',
    async (kind, password) => {
      const username = `boundary_${kind}`;
      await seed(pool, username, password);
      await request(app)
        .post('/api/auth/login')
        .set('Origin', origin)
        .send({ username, password })
        .expect(200);
      const incorrect =
        kind === 'ascii'
          ? `y${password.slice(1)}`
          : `${String.fromCodePoint(0x1f354)}${prefix.slice(2)}`;
      await request(app)
        .post('/api/auth/login')
        .set('Origin', origin)
        .send({ username, password: incorrect })
        .expect(401);
    },
  );
});
