import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import {
  memoryApp,
  orderBody,
  origin,
  username,
  password,
} from '../helpers.js';

describe('HTTP error and validation-order contract', () => {
  let app, pool;
  beforeAll(async () => {
    ({ app, pool } = await memoryApp());
  });
  afterAll(async () => {
    await pool?.end();
  });

  async function check(response, status, message) {
    const result = await response;
    expect(result.status).toBe(status);
    expect(result.body).toEqual({
      error: message,
      requestId: expect.any(String),
    });
    expect(result.headers['x-request-id']).toBe(result.body.requestId);
  }

  it('preserves origin, content-type and malformed JSON errors', async () => {
    await check(
      request(app).post('/api/orders').send({}),
      403,
      'Nguồn yêu cầu không hợp lệ.',
    );
    await check(
      request(app)
        .post('/api/orders')
        .set('Origin', origin)
        .set('Content-Type', 'text/plain')
        .send('body'),
      415,
      'Yêu cầu phải dùng application/json.',
    );
    await check(
      request(app)
        .post('/api/orders')
        .set('Origin', origin)
        .set('Content-Type', 'application/json')
        .send('{'),
      400,
      'JSON không hợp lệ.',
    );
  });

  it('checks the idempotency key before validating the body', async () => {
    await check(
      request(app).post('/api/orders').set('Origin', origin).send({}),
      400,
      'Idempotency-Key phải là UUID.',
    );
    await check(
      request(app)
        .post('/api/orders')
        .set('Origin', origin)
        .set('Idempotency-Key', randomUUID())
        .send({}),
      400,
      'Tên không hợp lệ (2–100 ký tự).',
    );
  });

  it('keeps auth and unknown-route responses unchanged', async () => {
    await check(
      request(app).get('/api/staff/not-a-route'),
      401,
      'Vui lòng đăng nhập.',
    );
    await check(
      request(app).get('/api/not-a-route'),
      404,
      'API không tồn tại.',
    );
    await check(
      request(app)
        .post('/api/auth/login')
        .set('Origin', origin)
        .send({ username, password: 'wrong' }),
      401,
      'Tên đăng nhập hoặc mật khẩu không đúng.',
    );
    await request(app)
      .post('/api/auth/logout')
      .set('Origin', origin)
      .send({})
      .expect(200, { ok: true });
  });

  it('keeps missing expectedStatus as conflict and preserves cookie flags', async () => {
    await request(app)
      .post('/api/orders')
      .set('Origin', origin)
      .set('Idempotency-Key', randomUUID())
      .send(orderBody)
      .expect(201);
    const agent = request.agent(app);
    const login = await agent
      .post('/api/auth/login')
      .set('Origin', origin)
      .send({ username, password })
      .expect(200);
    expect(login.body).toEqual({ username });
    expect(login.headers['set-cookie'][0]).toContain('pizza_session=');
    expect(login.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(login.headers['set-cookie'][0]).toContain('SameSite=Lax');
    const list = await agent.get('/api/staff/orders').expect(200);
    expect(Object.keys(list.body).sort()).toEqual([
      'orders',
      'page',
      'pageSize',
      'total',
    ]);
    const id = list.body.orders[0].id;
    await check(
      agent
        .patch(`/api/staff/orders/${id}/status`)
        .set('Origin', origin)
        .send({ status: 'completed' }),
      409,
      'Đơn đã được cập nhật. Hãy kiểm tra trạng thái mới.',
    );
    await check(
      agent.get('/api/staff/orders?status=unknown'),
      400,
      'Bộ lọc không hợp lệ.',
    );
  });
});
