import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import {
  appFor,
  memoryApp,
  orderBody,
  origin,
  password,
  username,
} from '../helpers.js';

describe('HTTP API against in-memory PostgreSQL adapter', () => {
  let app, pool, token, orderId;
  const staff = () => request.agent(app);
  beforeAll(async () => {
    ({ app, pool } = await memoryApp());
  });
  afterAll(async () => {
    await pool?.end();
  });
  it('serves health, readiness and seeded menu', async () => {
    await request(app).get('/healthz').expect(200);
    await request(app).get('/readyz').expect(200);
    const response = await request(app).get('/api/menu').expect(200);
    expect(response.body).toHaveLength(6);
    expect(response.body[0].price).toBe(99000);
  });
  it('rejects cross-site writes and unauthenticated staff access', async () => {
    await request(app)
      .post('/api/orders')
      .set('Origin', 'https://evil.example')
      .send(orderBody)
      .expect(403);
    await request(app).get('/api/staff/orders').expect(401);
  });
  it('creates, replays and looks up an order without exposing customer details', async () => {
    const key = randomUUID();
    const response = await request(app)
      .post('/api/orders')
      .set('Origin', origin)
      .set('Idempotency-Key', key)
      .send({ ...orderBody, total: 1 })
      .expect(201);
    token = response.body.lookupToken;
    expect(response.body.total).toBe(198000);
    const replay = await request(app)
      .post('/api/orders')
      .set('Origin', origin)
      .set('Idempotency-Key', key)
      .send(orderBody)
      .expect(200);
    expect(replay.body.lookupToken).toBe(token);
    await request(app)
      .post('/api/orders')
      .set('Origin', origin)
      .set('Idempotency-Key', key)
      .send({ ...orderBody, note: 'Changed' })
      .expect(409);
    const lookup = await request(app)
      .get(`/api/orders/lookup/${token}`)
      .expect(200);
    expect(lookup.body).not.toHaveProperty('phone');
    expect(lookup.body).not.toHaveProperty('address');
    expect(lookup.body).not.toHaveProperty('customerName');
    await request(app)
      .get(`/api/orders/lookup/${'0'.repeat(64)}`)
      .expect(404);
  });
  it('rejects invalid input and nonexistent pizzas', async () => {
    for (const body of [
      { ...orderBody, items: [] },
      { ...orderBody, items: [{ pizzaId: 99999, quantity: 1 }] },
    ])
      await request(app)
        .post('/api/orders')
        .set('Origin', origin)
        .set('Idempotency-Key', randomUUID())
        .send(body)
        .expect(400);
  });
  it('authenticates, processes an order and invalidates logout session', async () => {
    const agent = staff();
    await agent
      .post('/api/auth/login')
      .set('Origin', origin)
      .send({ username, password: 'wrong' })
      .expect(401);
    const login = await agent
      .post('/api/auth/login')
      .set('Origin', origin)
      .send({ username, password })
      .expect(200);
    expect(login.headers['set-cookie'][0]).toContain('HttpOnly');
    await agent.get('/api/auth/me').expect(200);
    const list = await agent.get('/api/staff/orders').expect(200);
    orderId = list.body.orders[0].id;
    const detail = await agent.get(`/api/staff/orders/${orderId}`).expect(200);
    expect(detail.body.phone).toBe(orderBody.phone);
    for (const [expectedStatus, status] of [
      ['pending', 'confirmed'],
      ['confirmed', 'preparing'],
      ['preparing', 'delivering'],
      ['delivering', 'completed'],
    ]) {
      await agent
        .patch(`/api/staff/orders/${orderId}/status`)
        .set('Origin', origin)
        .send({ expectedStatus, status })
        .expect(200);
    }
    await agent
      .patch(`/api/staff/orders/${orderId}/status`)
      .set('Origin', origin)
      .send({ expectedStatus: 'pending', status: 'confirmed' })
      .expect(409);
    await agent
      .patch(`/api/staff/orders/${orderId}/status`)
      .set('Origin', origin)
      .send({
        expectedStatus: 'completed',
        status: 'cancelled',
        reason: 'Demo',
      })
      .expect(400);
    const lookup = await request(app)
      .get(`/api/orders/lookup/${token}`)
      .expect(200);
    expect(lookup.body.status).toBe('completed');
    const finished = await agent
      .get(`/api/staff/orders/${orderId}`)
      .expect(200);
    expect(finished.body.history).toHaveLength(5);
    await agent
      .post('/api/auth/logout')
      .set('Origin', origin)
      .send({})
      .expect(200);
    await agent.get('/api/staff/orders').expect(401);
  });
  it('requires a cancellation reason and exposes it to the customer', async () => {
    const created = await request(app)
      .post('/api/orders')
      .set('Origin', origin)
      .set('Idempotency-Key', randomUUID())
      .send(orderBody)
      .expect(201);
    const row = (
      await pool.query('SELECT id FROM orders WHERE lookup_token=$1', [
        created.body.lookupToken,
      ])
    ).rows[0];
    const agent = staff();
    await agent
      .post('/api/auth/login')
      .set('Origin', origin)
      .send({ username, password })
      .expect(200);
    await agent
      .patch(`/api/staff/orders/${row.id}/status`)
      .set('Origin', origin)
      .send({ expectedStatus: 'pending', status: 'cancelled', reason: '' })
      .expect(400);
    await agent
      .patch(`/api/staff/orders/${row.id}/status`)
      .set('Origin', origin)
      .send({
        expectedStatus: 'pending',
        status: 'cancelled',
        reason: 'Khách yêu cầu hủy',
      })
      .expect(200);
    const lookup = await request(app)
      .get(`/api/orders/lookup/${created.body.lookupToken}`)
      .expect(200);
    expect(lookup.body.status).toBe('cancelled');
    expect(lookup.body.cancellationReason).toBe('Khách yêu cầu hủy');
    await agent
      .patch(`/api/staff/orders/${row.id}/status`)
      .set('Origin', origin)
      .send({ expectedStatus: 'cancelled', status: 'confirmed' })
      .expect(400);
  });
  it('returns readiness 503 without disclosing database errors', async () => {
    const broken = appFor({
      query: async () => {
        throw new Error('private database password');
      },
    });
    await request(broken).get('/healthz').expect(200);
    const response = await request(broken).get('/readyz').expect(503);
    expect(JSON.stringify(response.body)).not.toContain('password');
  });

  it('preserves 404 responses for invalid/missing order identifiers', async () => {
    await request(app).get('/api/orders/lookup/not-a-token').expect(404);
    const agent = staff();
    await agent
      .post('/api/auth/login')
      .set('Origin', origin)
      .send({ username, password })
      .expect(200);
    for (const id of ['not-a-uuid', randomUUID()]) {
      await agent.get(`/api/staff/orders/${id}`).expect(404);
      await agent
        .patch(`/api/staff/orders/${id}/status`)
        .set('Origin', origin)
        .send({ expectedStatus: 'pending', status: 'confirmed' })
        .expect(404);
    }
  });
});
