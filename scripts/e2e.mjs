// Builds the app into .next-e2e and runs Playwright against it with its own SQLite database (prisma/e2e.db).
// Usage: npm run test:e2e   (pass extra Playwright args after --, e.g. npm run test:e2e -- --project=mobile)
import { spawnSync } from "node:child_process";

const env = { ...process.env, NEXT_DIST_DIR: ".next-e2e", DATABASE_URL: "file:./e2e.db", E2E: "1", APP_URL: "http://localhost:3100", NEXT_TELEMETRY_DISABLED: "1" };
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", env, shell: process.platform === "win32" });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

if (!process.argv.includes("--no-build")) run("npx", ["next", "build"]);
run("npx", ["playwright", "test", ...process.argv.slice(2).filter((a) => a !== "--no-build")]);
