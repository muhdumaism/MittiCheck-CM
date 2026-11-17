// Writes prisma/postgres/schema.prisma with provider = "postgresql".
// Usage: npm run db:pg:schema && npx prisma db push --schema prisma/postgres/schema.prisma
import fs from "node:fs";
const src = fs.readFileSync("prisma/schema.prisma", "utf8");
const out = src.replace(/provider\s*=\s*"sqlite"/, 'provider = "postgresql"');
fs.mkdirSync("prisma/postgres", { recursive: true });
fs.writeFileSync("prisma/postgres/schema.prisma", out);
console.log("Wrote prisma/postgres/schema.prisma");
