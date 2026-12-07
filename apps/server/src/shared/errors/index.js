export class ApplicationError extends Error {
  constructor(code, message, { cause } = {}) {
    super(message, { cause });
    this.name = new.target.name;
    this.code = code;
  }
}

export class ValidationError extends ApplicationError {}
export class AuthenticationError extends ApplicationError {}
export class ForbiddenError extends ApplicationError {}
export class NotFoundError extends ApplicationError {}
export class ConflictError extends ApplicationError {}
// Transport-only: entities and use cases must not use this error.
export class UnsupportedMediaTypeError extends ApplicationError {}
