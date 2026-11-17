import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/** Fresh SQLite database for the unit tests (prisma/test.db), separate from the dev database. */
export default function setup() {
  const file = path.join(process.cwd(), "prisma", "test.db");
  for (const f of [file, `${file}-journal`]) if (fs.existsSync(f)) fs.rmSync(f);
  execSync("npx prisma db push --skip-generate", {
    stdio: "pipe",
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
  });
}
