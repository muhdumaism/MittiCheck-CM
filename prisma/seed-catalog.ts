/**
 * Safe setup: adds the ready-made labs, soil test types and upcoming time slots WITHOUT deleting anything.
 * Same logic as the "Add ready-made labs, tests and slots" button in Admin → Labs (src/lib/catalogue.ts).
 * Runs on container start with SEED_CATALOG=1 (which also keeps the slot calendar topped up),
 * or by hand: npx tsx prisma/seed-catalog.ts
 */
import { PrismaClient } from "@prisma/client";
import { addCatalogue } from "../src/lib/catalogue";

const prisma = new PrismaClient();

async function main() {
  const days = Math.min(90, Math.max(1, Number(process.env.CATALOG_SLOT_DAYS) || 28));
  const r = await addCatalogue(prisma, days);
  console.log(`Catalogue ready: ${r.labs} lab(s), ${r.testTypes} test type(s) and ${r.slots} slot(s) added (nothing removed or changed).`);
}

main()
  .catch((err) => {
    console.error("Catalogue setup failed:", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
