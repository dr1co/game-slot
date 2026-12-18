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

The typecheck command generates Next.js route types before running TypeScript, so it also works in a clean checkout. Integration tests create and remove their own board records; use a dedicated database. Playwright runs Chromium browser tests against the production build; build before running them. In CI, GitHub Actions provisions an isolated Postgres service and runs the same checks. CI applies the committed migrations before integration tests. The browser suite creates and removes a board in its dedicated migrated test database. Playwright runs a dedicated server on port 3100 and intercepts IGDB requests with local fixtures; it does not require live catalog credentials.

## Project structure

Keep routes and layouts in `app/`, static assets in `public/`, board rules in `features/boards/`, and database and catalog adapters in server-only modules. Read the relevant installed Next.js documentation under `node_modules/next/dist/docs/` before changing framework code.

## Pick persistence

Server-only pick mutations lock the board row before checking expiry, capacity and duplicate games, then assign the first free slot. Removal verifies the separate management token under the same lock. The submission Server Action resolves the game ID through the server-only catalog adapter; client-supplied titles and cover URLs are never trusted.

## Catalog search

Configure `IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET` in `.env.local` using a Twitch developer application. Search and individual game lookup run on the server; credentials and access tokens never go to the browser. The catalog route and selector require the current database migrations. A shared database gate serializes provider requests and limits request starts to protect the upstream quota; busy and unavailable responses are retryable. Catalog searches are subject to a shared per-client rate limit. The selector shows IGDB attribution and missing-cover fallbacks; selecting a game replaces the results with the chosen game and a control to change it. Confirm provider terms and artwork rights before launch.

## Board creation and sharing

Creators can create a board and save their one-time private management link before opening the public board. Contributors can submit a catalog game and optional note; creators can remove picks with the private link. The handoff uses a full document navigation so the private token is not retained in a hidden creation page when the public board opens. Public boards render fresh database state and display expiry, picks and open slots. Filled slots use IGDB cover artwork when available, with a placeholder otherwise; notes appear on hover and can also be opened by keyboard or touch. Saved picks retain the cover metadata captured at submission. Creation, submission and catalog search use shared Postgres-backed per-client limits.

## Operations and expiry

Boards become unavailable at their expiry even if cleanup is delayed. Vercel Schedules invokes `GET /api/internal/cleanup` every 15 minutes; configure a random `CRON_SECRET` of at least 32 bytes in the Vercel environment. The handler requires `Authorization: Bearer <CRON_SECRET>`, deletes expired boards and their picks in bounded batches, and removes rate-limit records more than one day past their window. Repeated invocations are safe. A full batch cap returns 503 and a `cleanup_backlog` event; run the schedule again until it succeeds.

Before rollout, set separate high-entropy `RATE_LIMIT_SECRET` and `CRON_SECRET` values per environment, apply the migrations, enable and manually verify the schedule in the Vercel dashboard, and configure operational alerts for missed or failed schedule runs, `cleanup_failed`, `cleanup_backlog`, `rate_limit_unavailable`, and repeated `catalog_search_failed` events. If cleanup fails, check the schedule, secret and database health, then use Vercel's Run Schedule action to retry. On Hobby, schedules have a 15-minute jitter window and usage limits; monitor skipped runs and backlog. Do not copy local example secrets into deployments.

Rate limits are 5 board creations/hour, 20 submissions/hour and 60 searches/minute per client. They use HMAC-SHA256 keys derived from the Vercel-provided client address and never store the raw address. Configure `RATE_LIMIT_SECRET` consistently across instances in each environment; rotating it resets active limits. Requests fail closed if the secret or trusted Vercel client address is missing. In local development, requests share one bucket; the CI-only `RATE_LIMIT_LOCAL_MODE` is for the Playwright server and must not be enabled on deployments. Self-hosted production requires a trusted address integration before these endpoints can be used.

Management links now use `/manage/<board-id>#<token>`: fragments stay in the browser and the token is sent only in the Server Action body, not the request URL. Earlier development links in the form `/manage/<board-id>/<token>` must be manually converted by replacing the final slash with `#` before opening them. Existing tokens and stored boards remain valid. Do not visit the old URL because hosting request logs may record its path. Game search text is also sent in the request body. Application logs contain only fixed event names and cleanup counts; verify hosting log and drain settings do not record request bodies, credentials or private URLs.

See [Vercel Schedules](https://vercel.com/docs/schedules/migrate-from-cron-jobs) and [Vercel request headers](https://vercel.com/docs/headers/request-headers) for platform behavior. The configured schedule is not active until deployed and verified.

## Production release and preview setup

The production workflow in `.github/workflows/release.yml` links pull and deployment with `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`, and passes `VERCEL_ORG_ID` explicitly as the CLI team scope for promotion. It starts only after the **CI** workflow succeeds for a push to `main`. It checks that the tested commit is still the current `main` head before migrations and again before promotion, applies committed migrations, creates a staged Vercel production deployment, checks the homepage and read-only `/api/health`, and promotes the staged deployment. Releases are serialized; obsolete pending releases may be superseded. The health endpoint checks required runtime configuration and access to the expected database tables; it does not test live IGDB search or write production data.

Before enabling this workflow:

1. In GitHub, protect `main` and require the CI `checks` job and review before merge. Create a protected `production` environment with branch restrictions; put `PRODUCTION_DIRECT_DATABASE_URL`, `VERCEL_TOKEN`, and `VERCEL_AUTOMATION_BYPASS_SECRET` in that environment's secrets, and set `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` as environment variables. The database URL must be a direct, migration-capable production connection. The bypass secret must match Vercel's Protection Bypass for Automation.
2. In Vercel, set Node 24 and configure production runtime variables `DATABASE_URL` (pooled), `IGDB_CLIENT_ID`, `IGDB_CLIENT_SECRET`, `RATE_LIMIT_SECRET`, and `CRON_SECRET`. Do not put the direct migration credential in the runtime. Disable automatic production domain assignment and Git-triggered production builds while retaining PR previews; confirm a CLI-created staged production deployment can still build. Only the release workflow should promote production.
3. Provision an independent Neon preview database containing synthetic data. Bind preview deployments to preview-only credentials. For every schema-changing PR, create a separate branch from that synthetic preview database, apply the reviewed migrations through its direct connection, bind that PR's Vercel preview to the branch's pooled connection, and verify the preview before merge. Never branch previews from production data or use production credentials. Delete the isolated branch after review. Provisioning and branch binding are external configuration and are not automated by this repository.
4. Require reviewers to check every migration is compatible with both the current and prior app version. CI checks that the schema has no ungenerated migration and applies the committed migrations to ephemeral Postgres; it cannot prove backward compatibility or verify external preview isolation.
5. Configure and test the cleanup schedule and alerts described above. Confirm IGDB credentials, attribution and applicable artwork terms. Validate the staged deployment's live search and core flow on a separate synthetic preview database before rolling out to a small group across devices.

If a migration or smoke test fails, the workflow does not promote the staged deployment. Applied migrations are not automatically rolled back: the current deployment must remain compatible with the new schema. Investigate and fix forward, or use Vercel rollback to a previously promoted compatible deployment. A new commit reaching `main` during release causes the older release to stop rather than promote; rerun CI for the current head if necessary. The workflow and project settings must be verified together in the real GitHub, Neon and Vercel accounts before relying on this release path.
