import { defineConfig, devices } from "@playwright/test";

// Run with `npm run test:e2e` (scripts/e2e.mjs builds into .next-e2e and sets DATABASE_URL=file:./e2e.db).
const PORT = 3100;

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", locale: "en-IN", timezoneId: "Asia/Kolkata" },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /farmer|verify|capacity|datasets/ },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } }, testMatch: /staff/ },
  ],
  webServer: {
    command: `npx prisma db push --skip-generate && npx tsx prisma/seed.ts && npx next start -p ${PORT}`,
    port: PORT,
    timeout: 180_000,
    reuseExistingServer: false,
    env: { DATABASE_URL: "file:./e2e.db", NEXT_DIST_DIR: ".next-e2e", E2E: "1", APP_URL: `http://localhost:${PORT}` },
  },
});
