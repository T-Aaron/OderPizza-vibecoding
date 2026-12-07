import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { resetTestDatabase } from '../database.js';
import { seed } from '../../apps/server/src/database/seed.service.js';
import { migrate } from '../../apps/server/scripts/migrate.js';
import { appFor, orderBody, origin, password, username } from '../helpers.js';

describe('real PostgreSQL transactions, migrations and concurrency', () => {
  let pool, app, agent;
  beforeAll(async () => {
    pool = await resetTestDatabase(process.env.TEST_DATABASE_URL);
    await seed(pool, username, password);
    app = appFor(pool);
    agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .set('Origin', origin)
      .send({ username, password })
      .expect(200);
  });
  afterAll(async () => {
    await pool?.end();
  });
  const submit = (key = randomUUID(), body = orderBody) =>
    request(app)
      .post('/api/orders')
      .set('Origin', origin)
      .set('Idempotency-Key', key)
      .send(body);
  it('replays migrations and seed without duplicating records or changing staff password', async () => {
    const before = (await pool.query('SELECT password_hash FROM staff')).rows[0]
      .password_hash;
    await migrate(process.env.TEST_DATABASE_URL);
    await seed(pool, username, 'a-different-password-123');
    expect(
      Number((await pool.query('SELECT COUNT(*) FROM pizzas')).rows[0].count),
    ).toBe(6);
    expect(
      Number((await pool.query('SELECT COUNT(*) FROM staff')).rows[0].count),
    ).toBe(1);
    expect(
      (await pool.query('SELECT password_hash FROM staff')).rows[0]
        .password_hash,
    ).toBe(before);
  });
  it('rolls back order, lines and history when an item insert fails', async () => {
    const before = Number(
      (await pool.query('SELECT COUNT(*) FROM orders')).rows[0].count,
    );
    await pool.query(
      "CREATE FUNCTION fail_item() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'simulated item failure'; END; $$",
    );
    await pool.query(
      'CREATE TRIGGER fail_item_insert BEFORE INSERT ON order_items FOR EACH ROW EXECUTE FUNCTION fail_item()',
    );
    try {
      await submit().expect(500);
    } finally {
      await pool.query('DROP TRIGGER fail_item_insert ON order_items');
      await pool.query('DROP FUNCTION fail_item()');
    }
    expect(
      Number((await pool.query('SELECT COUNT(*) FROM orders')).rows[0].count),
    ).toBe(before);
    expect(
      Number(
        (await pool.query('SELECT COUNT(*) FROM order_items')).rows[0].count,
      ),
    ).toBe(0);
    expect(
      Number(
        (await pool.query('SELECT COUNT(*) FROM order_history')).rows[0].count,
      ),
    ).toBe(0);
  });
  it('deduplicates simultaneous retries at the database constraint', async () => {
    const key = randomUUID();
    const responses = await Promise.all([submit(key), submit(key)]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 201]);
    expect(responses[0].body.lookupToken).toBe(responses[1].body.lookupToken);
    expect(
      Number(
        (
          await pool.query(
            'SELECT COUNT(*) FROM orders WHERE idempotency_key=$1',
            [key],
          )
        ).rows[0].count,
      ),
    ).toBe(1);
  });
  it('serializes conflicting status changes and records just one transition', async () => {
    const created = await submit().expect(201);
    const row = (
      await pool.query('SELECT id FROM orders WHERE lookup_token=$1', [
        created.body.lookupToken,
      ])
    ).rows[0];
    const update = (status) =>
      agent
        .patch(`/api/staff/orders/${row.id}/status`)
        .set('Origin', origin)
        .send({ expectedStatus: 'pending', status, reason: 'Khách yêu cầu' });
    const responses = await Promise.all([
      update('confirmed'),
      update('cancelled'),
    ]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(
      Number(
        (
          await pool.query(
            'SELECT COUNT(*) FROM order_history WHERE order_id=$1',
            [row.id],
          )
        ).rows[0].count,
      ),
    ).toBe(2);
  });
  it('hides inactive pizzas and rejects ordering them', async () => {
    await pool.query('UPDATE pizzas SET active=FALSE WHERE id=1');
    try {
      const menu = await request(app).get('/api/menu').expect(200);
      expect(menu.body.some((p) => p.id === 1)).toBe(false);
      await submit().expect(400);
    } finally {
      await pool.query('UPDATE pizzas SET active=TRUE WHERE id=1');
    }
  });
  it('rejects an expired session', async () => {
    await pool.query(
      "UPDATE sessions SET expires_at=NOW()-INTERVAL '1 second'",
    );
    await agent.get('/api/staff/orders').expect(401);
  });
});
