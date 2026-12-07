import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ Pool: vi.fn() }));
vi.mock('pg', () => ({ default: { Pool: mocks.Pool } }));
import { withPool } from '../../apps/server/src/shared/db.js';

describe('shared pool lifecycle', () => {
  let pool;
  beforeEach(() => {
    pool = { end: vi.fn().mockResolvedValue(undefined) };
    mocks.Pool.mockImplementation(function () {
      return pool;
    });
  });

  it('returns the task result and closes its pool', async () => {
    const work = vi.fn().mockResolvedValue('completed');
    await expect(withPool('postgres://test-only', work)).resolves.toBe(
      'completed',
    );
    expect(work).toHaveBeenCalledWith(pool);
    expect(pool.end).toHaveBeenCalledTimes(1);
  });

  it('closes its pool when the task fails', async () => {
    const failure = new Error('task failed');
    await expect(
      withPool('postgres://test-only', async () => {
        throw failure;
      }),
    ).rejects.toBe(failure);
    expect(pool.end).toHaveBeenCalledTimes(1);
  });
});
