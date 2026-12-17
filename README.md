# GameSlot

GameSlot is a Next.js App Router application for sharing collaborative game recommendation boards. The repository currently contains the application scaffold and development tooling; board functionality and persistence are planned, not yet implemented.

## Local development

Use Node.js 24.14.1 (the version in `.nvmrc`) and Docker with Compose:

```sh
nvm use
npm ci
docker compose up -d
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The local database uses development-only credentials and a named Docker volume. To stop the database without deleting data, run `docker compose stop`. Database adapters and migrations will be added in a later implementation step; the example variables are not yet consumed.

## Checks

```sh
npm run lint
npm run typecheck
npm run test
npx playwright install chromium
npm run build
npm run test:e2e
```

Vitest currently allows an empty suite until application tests are introduced. Playwright runs a Chromium smoke test against the production build; build before running it. In CI, GitHub Actions provisions an isolated Postgres service and runs the same checks. Integration tests, migrations and the full browser flow will be added with their corresponding features.

## Project structure

Keep routes and layouts in `app/`, static assets in `public/`, board rules in `features/boards/`, and database and catalog adapters in server-only modules. Read the relevant installed Next.js documentation under `node_modules/next/dist/docs/` before changing framework code.
