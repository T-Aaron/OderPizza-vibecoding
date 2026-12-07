import { describe, expect, it } from 'vitest';
import { ESLint } from 'eslint';
const eslint = new ESLint();

describe('enforced backend layer boundaries', () => {
  it.each([
    [
      'apps/server/src/orders/example.controller.js',
      "import { find } from './order.repo.js'; export const action = find;",
    ],
    [
      'apps/server/src/orders/example.service.js',
      "import express from 'express'; export const app = express();",
    ],
    [
      'apps/server/src/orders/example.service.js',
      "export const load = pool => pool.query('SELECT 1');",
    ],
    [
      'apps/server/src/orders/example.service.js',
      "import { find } from '../auth/auth.repo.js'; export const load = find;",
    ],
    [
      'apps/server/src/orders/example.entity.js',
      "import pg from 'pg'; export const pool = pg;",
    ],
    [
      'apps/server/src/orders/example.entity.js',
      'export const value = process.env.VALUE;',
    ],
    [
      'apps/server/src/orders/example.entity.js',
      'export class Order { confirm() { return true; } }',
    ],
    [
      'apps/server/src/orders/example.entity.js',
      'export class Order { constructor() { this.total = Math.random(); } }',
    ],
    [
      'apps/server/src/orders/example.rules.js',
      "import pg from 'pg'; export const pool = pg;",
    ],
    [
      'apps/server/src/orders/example.controller.js',
      "import { price } from './order.rules.js'; export const action = price;",
    ],
    [
      'apps/server/src/orders/example.repo.js',
      "import { price } from './order.rules.js'; export const find = price;",
    ],
    [
      'apps/server/src/orders/example.dto.js',
      "import { create } from './order.service.js'; export const input = create;",
    ],
    [
      'apps/server/src/orders/example.repo.js',
      "import { transaction } from '../shared/db.js'; export const save = transaction;",
    ],
    [
      'apps/server/src/shared/example.js',
      "import { createOrderService } from '../orders/order.service.js'; export const build = createOrderService;",
    ],
  ])('rejects forbidden dependencies in %s', async (filePath, source) => {
    const [result] = await eslint.lintText(source, { filePath });
    expect(
      result.messages.some((message) =>
        message.ruleId?.startsWith('no-restricted-'),
      ),
    ).toBe(true);
  });

  it('allows repository SQL and pure entities', async () => {
    const [repo] = await eslint.lintText(
      "export const find = async client => (await client.query('SELECT 1')).rows;",
      { filePath: 'apps/server/src/orders/example.repo.js' },
    );
    const [entity] = await eslint.lintText(
      'export class Order { constructor({id,total}) { this.id=id; this.total=total; } }',
      { filePath: 'apps/server/src/orders/example.entity.js' },
    );
    expect(repo.errorCount).toBe(0);
    expect(entity.errorCount).toBe(0);
  });
});
