# Backend Coding Rules

## Architecture and directory layout

Use JavaScript ES modules on Node.js 24. Organize the server by feature under `apps/server/src/`: `auth`, `menu`, `orders`, `database`, and `health`. Put technical utilities in `shared`; never put order or account business rules there.

```text
src/
  app.js                    Dependency composition and middleware/router wiring
  index.js                  Process startup and shutdown
  <feature>/
    <feature>.routes.js     Paths and middleware
    <feature>.controller.js HTTP adaptation
    <feature>.dto.js        Input parsing and output whitelists
    <feature>.service.js    Use cases and transaction ownership
    <feature>.entity.js     Data classes with fields and constructors only
    <feature>.rules.js      Pure business rules
    <feature>.policy.js     Pure infrastructure/security policies when needed
    <feature>.repo.js       Parameterized SQL
    <feature>.errors.js     Feature error factories and focused guards
  shared/
    errors/                 Framework-independent exception types
    middleware/             HTTP error mapping, request context, API protection
    db.js                   Pool lifecycle and transaction plumbing
    config.js               Environment loading and validation
    crypto.js               Token, identifier, and digest utilities
    cli.js                  Safe CLI failure handling
```

Create a layer only when it has a responsibility. Persisted models such as `Order`, `Staff`, `Pizza`, and `RuntimeRole` use data classes. Health diagnostics do not need an empty entity. CLI-only seed/setup use cases do not need controllers or HTTP DTOs. Seed data is a fixture, not an entity. Do not introduce an ORM, base CRUD classes, or a DI framework without a concrete requirement.

## Dependency rules

- Routes wire controllers and middleware; they contain no SQL or business logic.
- Controllers parse DTOs, call services, and serialize DTOs. They own HTTP status, cookie options, and response handling; never import repositories or entities directly.
- DTOs use JSDoc and plain objects. Input parsers validate transport structure; response mappers explicitly select allowed fields. They must not calculate prices, change order states, or access storage.
- Services orchestrate entities and repositories and own transactions. They must not import Express, controllers, routes, or DTOs. Use factories with explicit dependencies for HTTP use cases; focused named functions are appropriate for CLI use cases.
- Entities are data classes containing declared fields and a constructor that assigns supplied values. Do not put validation, calculations, state transitions, I/O, clocks, hashing, or behavioral methods in them. Constructors must not throw validation errors or silently normalize data.
- Pure rules and policies live in `*.rules.js` or `*.policy.js`. Services invoke them before writing data. They must not access `process.env`, database clients, HTTP objects, or hashing/token adapters.
- Repositories execute SQL using their supplied client and may materialize entity data classes. Map storage names to entity fields in the repository. They must not open transactions, call services, or apply rules/policies. The service assembles related entities; controllers serialize only DTOs, never complete entities.
- Features collaborate through services. For example, order pricing gets the catalog through the menu service, passing the current transaction client.
- Shared technical code must not import a feature. Keep dependencies one-way and avoid circular imports.

## Database and transaction rules

All application queries belong in `*.repo.js`. `shared/db.js` may execute transaction-control statements; the migration engine may execute versioned migration artifacts. These exceptions do not permit business SQL in shared utilities, services, controllers, or CLI scripts.

Use `transaction(pool, work)` at the use-case boundary. Every repository participating in that operation must receive the transaction client, including calls through another feature's service. Do not substitute the global pool during a transaction.

Use `withPool(url, work)` for short-lived CLI tasks. The HTTP server keeps its pool alive until process shutdown. Runtime uses restricted credentials; migration/seed/setup use their separate administrative URL without falling back to runtime credentials. Role-provisioning decisions live in the database policy/service; the repository performs the corresponding SQL and the entity only holds role data.

## Shared exceptions and guards

Use `ValidationError`, `AuthenticationError`, `ForbiddenError`, `NotFoundError`, and `ConflictError` from `shared/errors`. Exceptions carry `code`, `message`, and optional `cause`; they do not carry `req`, `res`, or HTTP status metadata. Transport-only errors belong at the HTTP boundary.

Prefer feature error factories for repeated code/message pairs, such as `orderNotFound()`, `orderStateConflict()`, and `invalidCredentials()`. Use focused guards such as `requireOrder()` to avoid duplicating the same existence check. One-off configuration errors may construct the relevant typed exception directly.

Do not create a generic `throwError(status, message)` helper. Do not merge unrelated errors merely because they map to the same status.

Only the error middleware maps application exceptions to HTTP status codes. Preserve existing error messages and `{ error, requestId }` responses. Parser errors retain their HTTP behavior; the rate limiter retains its existing `{ error }` response. Unknown failures return a generic 500 message and log only the request ID and safe error code/name. Never serialize a cause, stack, SQL parameters, credentials, or customer data.

CLI scripts use `runCli()` to return a nonzero exit code and a safe failure message. Never print raw database error messages or connection URLs.

## Compatibility and security

- Preserve validation order: invalid idempotency key precedes body validation; missing `expectedStatus` remains a conflict after row lookup; invalid/missing order identifiers remain 404.
- Preserve server-side pricing, quantity aggregation, idempotency hashes, `FOR UPDATE`, state transitions, and transaction rollback.
- Keep public and staff response DTOs separate. Public DTOs must not expose contact details, database IDs, lookup tokens from stored rows, password hashes, or request hashes.
- Validate password limits by UTF-8 bytes. Never trim, normalize, or silently truncate passwords. Hash/compare only through the authentication adapter; preserve the existing bcrypt cost.
- Preserve cookie name, flags, eight-hour session lifetime, origin checks, throttling, and logout behavior.
- Seed must not replace existing employee passwords. Do not reset or modify a non-test database without explicit task authorization.

## Reuse and implementation workflow

Extract shared methods when they have the same responsibility and behavior, rather than merely similar syntax. Use focused repository methods for order lookups/items/history. Do not introduce generic `.rows[0]` wrappers or callbacks with unrelated flags.

Before each feature refactor, read its code and tests and run the relevant baseline. Add characterization tests where existing coverage cannot prove compatibility. Complete and test one feature before moving to the next.

Format only changed files. At completion run `npm run lint`, `npm run format:check`, and `npm test`; run integration tests for database/transaction changes, E2E for user flows, and Docker build for runtime packaging changes. Only dedicated `pizza*_test` databases may be reset. Restore the original container state after temporary verification.

ESLint enforces forbidden layer imports, cross-feature repository access, query calls outside repositories, and constructor-only entities. Repository imports of their entity classes are allowed; imports of rules/policies are forbidden. Boundary tests exercise those checks; they supplement API, rules, DTO privacy, concurrency, and permission tests rather than replacing them.
