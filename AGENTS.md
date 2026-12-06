# Repository Guidelines

Respond to the user politely and in Vietnamese.

## Project Structure & Module Organization

This npm-workspace project uses React/Vite in `apps/web/src/` and Express/PostgreSQL in `apps/server/src/`. Database migrations live in `apps/server/migrations/`; migration and seed commands are in `apps/server/scripts/`. Tests are grouped under `tests/unit/`, `tests/api/`, `tests/integration/`, and `tests/e2e/`. React builds into `apps/web/dist/`, which Express serves in the application container. Do not commit generated output.

## Build, Test, and Development Commands

Use Node.js 24 LTS and `npm ci`. On PowerShell, use `npm.cmd` if script execution policy blocks `npm`.

- `npm run dev`: start Express and Vite; set `APP_ORIGIN=http://localhost:5173`.
- `npm run build`: build the React frontend.
- `npm start`: serve the API and built frontend on port 3000.
- `npm run migrate` and `npm run seed`: initialize schema and demo menu/staff account.
- `docker compose build`: build the application container; follow README for database initialization.
- `npm run lint` and `npm run format:check`: check ESLint and Prettier conventions.

## Coding Style & Naming Conventions

Use JavaScript ES modules, two-space indentation, single quotes, and semicolons, as enforced by Prettier. Name React components in PascalCase; use camelCase for functions and variables, and snake_case for SQL columns. Keep database queries parameterized and business rules in server modules. Format only changed files; avoid repository-wide formatting unless explicitly requested.

## Testing Guidelines

`npm test` runs Vitest unit and HTTP tests using pg-mem. `npm run test:integration` checks real PostgreSQL transactions, migrations, and concurrency. `npm run test:e2e` runs Playwright against a separate test app; build first. Name tests `*.test.js` or Playwright `*.spec.js`. No blanket coverage threshold is configured; add behavior and regression tests. Reset commands require dedicated `pizza*_test` databases and must never target application data.

## Commit & Pull Request Guidelines

Use focused, imperative commit subjects, such as `Add order cancellation validation`. No established commit history exists. PRs should describe behavior, validation, related issues, and migration/configuration changes; include screenshots for UI changes.

## Security & Configuration

Never commit `.env`, passwords, session cookies, or lookup tokens. Preserve server-side pricing, idempotency, origin validation, staff authentication, and transaction boundaries. Use fake customer data only. Seed deliberately preserves existing account passwords. Changes beyond local/Docker deployment require an explicit task.

## Server Layering

The current backend contains inline routes, SQL, and authentication in apps/server/src/app.js, and SQL in orders.js. The rules below guide new code and explicitly requested refactors; do not reorganize unrelated code merely to satisfy them.

- Keep app assembly and middleware wiring in app.js. Put new route groups in dedicated modules.
- Route handlers handle HTTP input and responses, and delegate business operations to use cases. Do not add SQL to route handlers.
- Use cases own business rules and transaction boundaries. They must not depend on Express req/res.
- Put new SQL in focused repository modules. Keep pool and transaction utilities in db.js.
- Repository operations within a transaction must use the client supplied by the use case, not the shared pool.
- Put session, password, and authentication helpers in dedicated modules.
- Preserve API paths, response shapes, status codes, cookie names, pricing, idempotency, and authentication behavior unless the task explicitly requires changing them.
- Prefer small modules with clear responsibilities. Do not introduce generic base classes or additional layers without a concrete need.

## Codex Workflow

- Read relevant code and tests before editing. For multi-file changes or server behavior changes, briefly state the approach, affected areas, and risks.
- Ask for clarification only when scope, intended behavior, or a consequential tradeoff remains unclear. Do not request approval again for work already authorized by the task.
- Before refactoring, confirm relevant tests cover existing behavior; add characterization tests where meaningful coverage is missing.
- Keep changes focused and reviewable. Run relevant tests during work.
- At completion, run npm run lint, npm run format:check, and npm test. Run the frontend build for frontend changes, and integration/E2E tests when the affected behavior requires them.
- Use Node.js 24. Report actual check results, environment blockers, and pre-existing failures separately.
- Changes to migrations, schema, environment configuration, Docker, or CI require clarification only when outside the authorized scope.
- Never reset or delete non-test data. Obtain explicit authorization before running commands that modify a non-test database.

## Scope Limits

- Treat named files as the starting scope. If additional files are necessary, explain why; ask before expanding the feature's scope.
- Do not reformat, rename, or refactor unrelated code.
- Do not remove or weaken tests merely to make checks pass.
- Never claim a check passed unless it was actually run successfully.
