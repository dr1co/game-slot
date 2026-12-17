# GameSlot

GameSlot is a Next.js App Router application for sharing collaborative game recommendation boards. The repository currently includes the application scaffold, board creation rules, database persistence, and transactional pick mutations and an IGDB catalog search adapter; the board UI and submission flow are not yet connected.

## Local development

Use Node.js 24.14.1 (the version in `.nvmrc`) and Docker with Compose:

```sh
nvm use
npm ci
docker compose up -d
cp .env.example .env.local
npm run db:migrate
npm run dev
```

Open http://localhost:3000. The local database uses development-only credentials and a named Docker volume. To stop the database without deleting data, run `docker compose stop`. Postgres is exposed on localhost port 55432. Runtime reads use `DATABASE_URL`; migrations use `DIRECT_DATABASE_URL` and load `.env.local`. Use a pooled runtime URL and a direct migration URL for hosted Neon databases. Review generated SQL before applying it; run `npm run db:generate` after changing the schema.

## Checks

```sh
npm run lint
npm run typecheck
npm run test
# Create a dedicated test database once, then migrate and test it.
docker compose exec postgres createdb -U gameslot gameslot_test
DIRECT_DATABASE_URL=postgresql://gameslot:gameslot@localhost:55432/gameslot_test npm run db:migrate
DATABASE_URL=postgresql://gameslot:gameslot@localhost:55432/gameslot_test npm run test:integration
npx playwright install chromium
npm run build
npm run test:e2e
```

Integration tests create and remove their own board records; use a dedicated database. Playwright runs a Chromium smoke test against the production build; build before running it. In CI, GitHub Actions provisions an isolated Postgres service and runs the same checks. CI applies the committed migrations before integration tests. The full browser flow will be added with its corresponding features.

## Project structure

Keep routes and layouts in `app/`, static assets in `public/`, board rules in `features/boards/`, and database and catalog adapters in server-only modules. Read the relevant installed Next.js documentation under `node_modules/next/dist/docs/` before changing framework code.

## Pick persistence

Server-only pick mutations lock the board row before checking expiry, capacity and duplicate games, then assign the first free slot. Removal verifies the separate management token under the same lock. The mutation accepts catalog metadata only from trusted server-side code; the future catalog integration and Server Action must resolve game IDs on the server and must never pass client-supplied titles or cover URLs as trusted data. No public submission endpoint exists yet.

## Catalog search

Configure `IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET` in `.env.local` using a Twitch developer application. Search and individual game lookup run on the server; credentials and access tokens never go to the browser. The catalog route and selector require the current database migrations. A shared database gate serializes provider requests and limits request starts to protect the upstream quota; busy and unavailable responses are retryable. Per-user abuse limits are still planned before public rollout. The selector shows IGDB attribution and missing-cover fallbacks. Confirm provider terms and artwork rights before launch.
