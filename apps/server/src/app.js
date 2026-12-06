import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { HttpError, statuses, uuidPattern } from './domain.js';
import { createOrder, hydrateOrder, updateStatus } from './orders.js';

const digest = (token) => createHash('sha256').update(token).digest('hex');
const sessionCookie = 'pizza_session';
// A real bcrypt comparison also runs for unknown usernames.
const dummyHash = bcrypt.hashSync('not-a-real-staff-password', 12);

export function createApp({
  pool,
  origin = 'http://localhost:3000',
  secureCookies = false,
  logger = console,
  rateLimitEnabled = true,
  webDir = fileURLToPath(new URL('../../web/dist', import.meta.url)),
}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:'],
          'upgrade-insecure-requests': secureCookies ? [] : null,
        },
      },
      strictTransportSecurity: secureCookies ? undefined : false,
    }),
  );
  app.use((req, res, next) => {
    req.requestId = randomUUID();
    res.setHeader('X-Request-Id', req.requestId);
    const started = Date.now();
    res.on('finish', () =>
      logger.info(
        JSON.stringify({
          requestId: req.requestId,
          method: req.method,
          status: res.statusCode,
          durationMs: Date.now() - started,
        }),
      ),
    );
    next();
  });
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', (req, _res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (
      req.get('origin') !== origin ||
      req.get('sec-fetch-site') === 'cross-site'
    )
      return next(new HttpError(403, 'Nguồn yêu cầu không hợp lệ.'));
    if (!req.is('application/json'))
      return next(new HttpError(415, 'Yêu cầu phải dùng application/json.'));
    next();
  });
  const limiter = (limit, windowMs = 15 * 60 * 1000) =>
    rateLimit({
      windowMs,
      limit,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      skip: () => !rateLimitEnabled,
      message: { error: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.' },
    });
  app.get('/healthz', (_req, res) => res.json({ status: 'ok' }));
  app.get('/readyz', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ready' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });
  app.get('/api/menu', async (_req, res) =>
    res.json(
      (
        await pool.query(
          'SELECT id,slug,name,description,price,category,artwork FROM pizzas WHERE active=TRUE ORDER BY id',
        )
      ).rows,
    ),
  );
  app.post('/api/orders', limiter(30), async (req, res) => {
    const order = await createOrder(pool, req.body, req.get('idempotency-key'));
    res.status(order.replayed ? 200 : 201).json(order);
  });
  app.get('/api/orders/lookup/:token', limiter(120), async (req, res) => {
    if (!/^[a-f0-9]{64}$/.test(req.params.token))
      throw new HttpError(404, 'Không tìm thấy đơn.');
    const row = (
      await pool.query('SELECT * FROM orders WHERE lookup_token=$1', [
        req.params.token,
      ])
    ).rows[0];
    if (!row) throw new HttpError(404, 'Không tìm thấy đơn.');
    res.json(await hydrateOrder(pool, row));
  });
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookies,
    path: '/',
  };
  app.post('/api/auth/login', limiter(10), async (req, res) => {
    const { username, password } = req.body || {};
    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      username.length > 50 ||
      password.length > 72
    )
      throw new HttpError(400, 'Thông tin đăng nhập không hợp lệ.');
    const staff = (
      await pool.query('SELECT * FROM staff WHERE username=$1', [username])
    ).rows[0];
    const matches = await bcrypt.compare(
      password,
      staff?.password_hash || dummyHash,
    );
    if (!staff || !matches)
      throw new HttpError(401, 'Tên đăng nhập hoặc mật khẩu không đúng.');
    const token = randomBytes(32).toString('hex');
    await pool.query('DELETE FROM sessions WHERE expires_at < NOW()');
    await pool.query(
      'INSERT INTO sessions(token_hash,staff_id,expires_at) VALUES($1,$2,$3)',
      [digest(token), staff.id, new Date(Date.now() + 8 * 60 * 60 * 1000)],
    );
    res
      .cookie(sessionCookie, token, {
        ...cookieOptions,
        maxAge: 8 * 60 * 60 * 1000,
      })
      .json({ username: staff.username });
  });
  const authenticate = async (req, _res, next) => {
    const token = req.cookies[sessionCookie];
    if (!token || !/^[a-f0-9]{64}$/.test(token))
      throw new HttpError(401, 'Vui lòng đăng nhập.');
    const staff = (
      await pool.query(
        'SELECT s.id,s.username FROM sessions t JOIN staff s ON s.id=t.staff_id WHERE t.token_hash=$1 AND t.expires_at>NOW()',
        [digest(token)],
      )
    ).rows[0];
    if (!staff)
      throw new HttpError(401, 'Phiên đã hết hạn. Vui lòng đăng nhập lại.');
    req.staff = staff;
    next();
  };
  app.get('/api/auth/me', authenticate, (req, res) =>
    res.json({ username: req.staff.username }),
  );
  app.post('/api/auth/logout', async (req, res) => {
    if (req.cookies[sessionCookie])
      await pool.query('DELETE FROM sessions WHERE token_hash=$1', [
        digest(req.cookies[sessionCookie]),
      ]);
    res.clearCookie(sessionCookie, cookieOptions).json({ ok: true });
  });
  app.use('/api/staff', authenticate);
  app.get('/api/staff/orders', async (req, res) => {
    const status = req.query.status || '';
    const page = Number(req.query.page || 1);
    if (
      (status && !statuses.includes(status)) ||
      !Number.isInteger(page) ||
      page < 1 ||
      page > 10000
    )
      throw new HttpError(400, 'Bộ lọc không hợp lệ.');
    const values = status ? [status] : [];
    const where = status ? ' WHERE status=$1' : '';
    const count = Number(
      (await pool.query(`SELECT COUNT(*) AS count FROM orders${where}`, values))
        .rows[0].count,
    );
    const rows = (
      await pool.query(
        `SELECT id,code,customer_name AS "customerName",total,status,created_at AS "createdAt" FROM orders${where} ORDER BY created_at DESC,id DESC LIMIT 20 OFFSET $${values.length + 1}`,
        [...values, (page - 1) * 20],
      )
    ).rows;
    res.json({ orders: rows, total: count, page, pageSize: 20 });
  });
  app.get('/api/staff/orders/:id', async (req, res) => {
    if (!uuidPattern.test(req.params.id))
      throw new HttpError(404, 'Không tìm thấy đơn.');
    const row = (
      await pool.query('SELECT * FROM orders WHERE id=$1', [req.params.id])
    ).rows[0];
    if (!row) throw new HttpError(404, 'Không tìm thấy đơn.');
    res.json(await hydrateOrder(pool, row, true));
  });
  app.patch('/api/staff/orders/:id/status', async (req, res) =>
    res.json(
      await updateStatus(pool, req.params.id, req.body || {}, req.staff.id),
    ),
  );
  app.use('/api', (_req, _res, next) =>
    next(new HttpError(404, 'API không tồn tại.')),
  );
  if (existsSync(webDir)) {
    app.use(express.static(webDir));
    app.get('/{*path}', (_req, res) => res.sendFile(`${webDir}/index.html`));
  }
  app.use((err, req, res, _next) => {
    const status = err.status >= 400 && err.status < 600 ? err.status : 500;
    if (status >= 500)
      logger.error(
        JSON.stringify({
          requestId: req.requestId,
          error: err.code || err.name,
        }),
      );
    res.status(status).json({
      error:
        status >= 500
          ? 'Hệ thống đang bận. Vui lòng thử lại.'
          : err.type === 'entity.parse.failed'
            ? 'JSON không hợp lệ.'
            : err.message,
      requestId: req.requestId,
    });
  });
  return app;
}
