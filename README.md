# GameSlot

GameSlot is a Next.js App Router application for sharing collaborative game recommendation boards. The repository currently includes the application scaffold, board creation rules, database persistence, transactional pick mutations, an IGDB catalog adapter, and the create, share, contribution and private management flows.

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
DATABASE_URL=postgresql://gameslot:gameslot@localhost:55432/gameslot_test npm run test:e2e
```

Integration tests create and remove their own board records; use a dedicated database. Playwright runs Chromium browser tests against the production build; build before running them. In CI, GitHub Actions provisions an isolated Postgres service and runs the same checks. CI applies the committed migrations before integration tests. The browser suite creates and removes a board in its dedicated migrated test database. Playwright runs a dedicated server on port 3100 and intercepts IGDB requests with local fixtures; it does not require live catalog credentials.

## Project structure

Keep routes and layouts in `app/`, static assets in `public/`, board rules in `features/boards/`, and database and catalog adapters in server-only modules. Read the relevant installed Next.js documentation under `node_modules/next/dist/docs/` before changing framework code.

## Pick persistence

Server-only pick mutations lock the board row before checking expiry, capacity and duplicate games, then assign the first free slot. Removal verifies the separate management token under the same lock. The submission Server Action resolves the game ID through the server-only catalog adapter; client-supplied titles and cover URLs are never trusted.

## Catalog search

Configure `IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET` in `.env.local` using a Twitch developer application. Search and individual game lookup run on the server; credentials and access tokens never go to the browser. The catalog route and selector require the current database migrations. A shared database gate serializes provider requests and limits request starts to protect the upstream quota; busy and unavailable responses are retryable. Per-user abuse limits are still planned before public rollout. The selector shows IGDB attribution and missing-cover fallbacks. Confirm provider terms and artwork rights before launch.

## Board creation and sharing

Creators can create a board and save their one-time private management link before opening the public board. Contributors can submit a catalog game and optional note; creators can remove picks with the private link. The handoff uses a full document navigation so the private token is not retained in a hidden creation page when the public board opens. Public boards render fresh database state and display expiry, picks and open slots. Public creation, submission and catalog search still require per-user abuse limits before rollout.
