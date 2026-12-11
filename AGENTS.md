# Repository Guidelines

you are senior engineer for this task
Respond to the user politely and in Vietnamese.
use english for every md files.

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

For backend changes, follow [backend coding rules](agents/backend-coding-rules.md). Security rollout details are tracked in [security hardening](agents/security-hardening.md).

The backend follows feature-oriented layered architecture under `apps/server/src/`: `auth/`, `menu/`, `orders/`, `database/`, `health/`, and technical utilities in `shared/`.

- `app.js` assembles dependencies, middleware, and routers; `index.js` owns process startup/shutdown.
- Controllers parse input DTOs, call services, map output DTOs, and handle HTTP status/cookies. Routes only wire paths and middleware.
- Services own use cases and transaction boundaries. They must not import Express, controllers, DTOs, or another feature's repository.
- Entities are data classes with fields and constructors only. Put pure validation, pricing, state-transition rules and policies in `*.rules.js`/`*.policy.js`; services invoke them. Entities must not calculate, validate, throw, perform I/O, or access clocks/environment/crypto adapters.
- DTOs declare data contracts, validate transport shape, and whitelist response fields. Keep business behavior in rules/policies and services.
- Repositories contain SQL and storage-to-entity mapping using the supplied pool/client. They may import data entities, but never rules/policies, services, DTOs, or transaction helpers.
- Business SQL belongs only in repositories. Shared transaction plumbing and the migration engine are explicit technical exceptions.
- Use typed shared exceptions with code/message/cause, feature error factories, and focused guards. Only the HTTP error middleware maps exceptions to status codes.
- Keep current API/error messages, cookie behavior, server-side pricing, idempotency, restricted runtime permissions, and transaction semantics unchanged unless explicitly requested.
- ESLint enforces layer imports, repository-only query calls, and constructor-only entities; regression tests verify error and API compatibility.
- Do not create empty layers, generic base repositories, a service locator, or unrelated abstractions.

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

## Cloud Environments (GCP)

- Two GCP projects exist: `pizza-dev-516916` (development) and `pizza-prod-516916` (production). Use the exact project IDs, not display names.
- No QA environment exists yet. Do not create one unless explicitly requested.
- Deploy to `pizza-dev-516916` first. Deploy to `pizza-prod-516916` only after dev is verified and only with an explicit task.
- Billing is a single billing account with a monthly budget alert of 20 USD. The alert does not cap spending.
- Before running any `gcloud` command that creates or modifies resources, confirm the active project with `gcloud config list`.
- Never run commands that modify the production project unless explicitly authorized.
- Never commit gcloud configuration, service account keys, or `.env` values.
