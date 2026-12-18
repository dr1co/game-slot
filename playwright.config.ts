import { randomBytes } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run start -- --port 3100",
    env: { CRON_SECRET: "test-only-cleanup-secret-not-for-deployment", RATE_LIMIT_LOCAL_MODE: "1", CI: "true", RATE_LIMIT_SECRET: randomBytes(32).toString("hex"), NODE_OPTIONS: "--require ./tests/fixtures/catalog-fetch.cjs", IGDB_CLIENT_ID: "fixture", IGDB_CLIENT_SECRET: "fixture" },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
