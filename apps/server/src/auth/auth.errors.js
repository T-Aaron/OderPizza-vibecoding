import {
  AuthenticationError,
  ValidationError,
} from '../shared/errors/index.js';

export const invalidCredentialsInput = () =>
  new ValidationError(
    'INVALID_CREDENTIALS_INPUT',
    'Thông tin đăng nhập không hợp lệ.',
  );
export const invalidCredentials = () =>
  new AuthenticationError(
    'INVALID_CREDENTIALS',
    'Tên đăng nhập hoặc mật khẩu không đúng.',
  );
export const authenticationRequired = () =>
  new AuthenticationError('AUTHENTICATION_REQUIRED', 'Vui lòng đăng nhập.');
export const sessionExpired = () =>
  new AuthenticationError(
    'SESSION_EXPIRED',
    'Phiên đã hết hạn. Vui lòng đăng nhập lại.',
  );
export const invalidSeedUsername = () =>
  new ValidationError(
    'INVALID_SEED_USERNAME',
    'STAFF_USERNAME must be 3–50 letters, numbers, dot, dash or underscore.',
  );
export const invalidSeedPassword = () =>
  new ValidationError(
    'INVALID_SEED_PASSWORD',
    'STAFF_PASSWORD must contain at least 12 characters and at most 72 UTF-8 bytes.',
  );
