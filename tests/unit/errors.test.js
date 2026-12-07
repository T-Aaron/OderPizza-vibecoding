import { describe, expect, it, vi } from 'vitest';
import {
  ApplicationError,
  AuthenticationError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../apps/server/src/shared/errors/index.js';
import { createErrorHandler } from '../../apps/server/src/shared/middleware/error-handler.js';
import { requireOrder } from '../../apps/server/src/orders/order.errors.js';
import { runCli } from '../../apps/server/src/shared/cli.js';

describe('shared application exceptions', () => {
  it.each([
    [ValidationError, 400],
    [AuthenticationError, 401],
    [ForbiddenError, 403],
    [NotFoundError, 404],
    [ConflictError, 409],
  ])('maps %s only at the HTTP boundary', (ErrorType, status) => {
    const cause = new Error('private cause');
    const error = new ErrorType('AUDIT_ERROR', 'Public message', { cause });
    expect(error).toBeInstanceOf(ApplicationError);
    expect(error.cause).toBe(cause);
    expect(error).not.toHaveProperty('status');
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    createErrorHandler({ error: vi.fn() })(
      error,
      { requestId: 'test-id' },
      res,
      () => {},
    );
    expect(res.status).toHaveBeenCalledWith(status);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Public message',
      requestId: 'test-id',
    });
  });

  it('supports specialized subclasses without exposing their causes', () => {
    class SpecificValidationError extends ValidationError {}
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    createErrorHandler({ error: vi.fn() })(
      new SpecificValidationError('INVALID', 'invalid'),
      { requestId: 'id' },
      res,
      () => {},
    );
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('redacts unexpected errors from both response and structured logs', () => {
    const logger = { error: vi.fn() };
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    createErrorHandler(logger)(
      new Error('private-password-value'),
      { requestId: 'id' },
      res,
      () => {},
    );
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Hệ thống đang bận. Vui lòng thử lại.',
      requestId: 'id',
    });
    expect(JSON.stringify(logger.error.mock.calls)).not.toContain(
      'private-password-value',
    );
  });

  it('uses a feature guard for missing orders', () => {
    expect(() => requireOrder(undefined)).toThrow(NotFoundError);
    const row = { id: 'existing' };
    expect(requireOrder(row)).toBe(row);
  });

  it('sets a failing CLI exit code and does not print raw database secrets', async () => {
    const previous = process.exitCode;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await runCli(async () => {
        throw new Error('private-database-url');
      }, 'Task failed:');
      expect(process.exitCode).toBe(1);
      expect(log).toHaveBeenCalledWith('Task failed:', 'Error');
      expect(JSON.stringify(log.mock.calls)).not.toContain(
        'private-database-url',
      );
    } finally {
      process.exitCode = previous;
      log.mockRestore();
    }
  });
});
