import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import request from 'supertest';
import { resetTestDatabase } from '../database.js';
import { createPool } from '../../apps/server/src/shared/db.js';
import { seed } from '../../apps/server/src/database/seed.service.js';
import {
  inspectRuntimeRole,
  provisionRuntimeRole,
} from '../../apps/server/src/database/runtime-role.service.js';
import { appFor, orderBody, origin, password, username } from '../helpers.js';

describe('restricted PostgreSQL runtime role', () => {
  const role = `pizza_security_${randomBytes(6).toString('hex')}`;
  // Quotes, slash and @ verify server-side SQL quoting and URL encoding.
  const runtimePassword = `${randomBytes(24).toString('hex')}'\\@`;
  let admin;
  let runtime;
  let app;
  let roleCreated = false;

  beforeAll(async () => {
    admin = await resetTestDatabase(process.env.TEST_DATABASE_URL);
    await seed(admin, username, password);
    await provisionRuntimeRole(admin, { role, password: runtimePassword });
    roleCreated = true;
    const connection = new URL(process.env.TEST_DATABASE_URL);
    connection.username = role;
    connection.password = runtimePassword;
    runtime = createPool(connection.toString());
    app = appFor(runtime);
  });

  afterAll(async () => {
    await runtime?.end();
    // The role is random, owned only by this guarded test database, and never used by the real app.
    if (roleCreated) {
      await admin.query(`DROP OWNED BY "${role}"`);
      await admin.query(`DROP ROLE "${role}"`);
    }
    await admin?.end();
  });

  it('has no administrative, schema, temp or migration-ledger permissions', async () => {
    const privileges = await inspectRuntimeRole(runtime);
    expect(privileges.role).toBe(role);
    for (const [name, allowed] of Object.entries(privileges)) {
      if (name !== 'role') expect(allowed, name).toBe(false);
    }
  });

  it.each([
    'CREATE DATABASE pizza_forbidden_security_test',
    'CREATE ROLE pizza_forbidden_security_role',
    'CREATE TABLE public.forbidden_table(id integer)',
    'CREATE TEMP TABLE forbidden_temp(id integer)',
    'DROP TABLE public.orders',
    'TRUNCATE public.orders CASCADE',
    'DELETE FROM public.orders',
    "UPDATE public.orders SET customer_name='changed'",
    'SELECT * FROM public.pgmigrations',
    "INSERT INTO public.pizzas(slug,name,description,price,category,artwork) VALUES('forbidden','Forbidden','demo',1,'classic','demo')",
  ])('rejects unauthorized SQL: %s', async (sql) => {
    await expect(runtime.query(sql)).rejects.toHaveProperty('code', '42501');
  });

  it('supports menu, login, ordering, status changes, history and logout using only runtime credentials', async () => {
    await request(app).get('/api/menu').expect(200);
    const created = await request(app)
      .post('/api/orders')
      .set('Origin', origin)
      .set('Idempotency-Key', randomUUID())
      .send(orderBody)
      .expect(201);
    const agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .set('Origin', origin)
      .send({ username, password })
      .expect(200);
    const list = await agent.get('/api/staff/orders').expect(200);
    const id = list.body.orders[0].id;
    for (const [expectedStatus, status] of [
      ['pending', 'confirmed'],
      ['confirmed', 'preparing'],
      ['preparing', 'delivering'],
      ['delivering', 'completed'],
    ]) {
      await agent
        .patch(`/api/staff/orders/${id}/status`)
        .set('Origin', origin)
        .send({ expectedStatus, status })
        .expect(200);
    }
    const detail = await agent.get(`/api/staff/orders/${id}`).expect(200);
    expect(detail.body.history).toHaveLength(5);
    const lookup = await request(app)
      .get(`/api/orders/lookup/${created.body.lookupToken}`)
      .expect(200);
    expect(lookup.body.status).toBe('completed');
    await agent
      .post('/api/auth/logout')
      .set('Origin', origin)
      .send({})
      .expect(200);
    await agent.get('/api/staff/orders').expect(401);
  });

  it('reapplies grants without changing records/passwords and removes stale column grants', async () => {
    const staffBefore = (
      await admin.query('SELECT password_hash FROM staff WHERE username=$1', [
        username,
      ])
    ).rows[0].password_hash;
    const countBefore = (await admin.query('SELECT count(*) FROM orders'))
      .rows[0].count;
    await admin.query(
      `GRANT UPDATE (customer_name) ON public.orders TO "${role}"`,
    );
    await seed(admin, username, 'a-different-password-123');
    await provisionRuntimeRole(admin, { role, password: runtimePassword });
    expect(
      (
        await admin.query('SELECT password_hash FROM staff WHERE username=$1', [
          username,
        ])
      ).rows[0].password_hash,
    ).toBe(staffBefore);
    expect(
      (await admin.query('SELECT count(*) FROM orders')).rows[0].count,
    ).toBe(countBefore);
    await expect(
      runtime.query("UPDATE orders SET customer_name='changed'"),
    ).rejects.toHaveProperty('code', '42501');
  });

  it('refuses to modify an existing unrelated role', async () => {
    const unmanaged = `${role}_other`;
    await admin.query(`CREATE ROLE "${unmanaged}" NOLOGIN`);
    try {
      await expect(
        provisionRuntimeRole(admin, {
          role: unmanaged,
          password: runtimePassword,
        }),
      ).rejects.toThrow('unmanaged');
    } finally {
      await admin.query(`DROP ROLE "${unmanaged}"`);
    }
  });
});
