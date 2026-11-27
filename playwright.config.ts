import { defineConfig, devices } from "@playwright/test";

/**
 * E2E configuration (CLAUDE.md Phase 8). Runs against the PRODUCTION build
 * (`npm start`) with the database seeded fresh by e2e/global-setup.ts.
 * Prerequisites: MongoDB running (npm run dev:db or Docker) and `npm run build`.
 */
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false, // flows share one database; ordering keeps state sane
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Frontend (:3000) proxies /api/* to the backend (:8000); both run from
  // their production builds (`npm run build` builds both apps).
  webServer: [
    {
      command: "npm --prefix backend run start",
      url: "http://localhost:8000/api/health",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: "npm --prefix frontend run start",
      url: "http://localhost:3000/api/health",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
