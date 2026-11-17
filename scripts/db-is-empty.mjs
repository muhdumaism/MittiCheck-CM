// Exit 0 if the database has no users yet (used by docker/entrypoint.sh before loading demo data), else 1.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
try {
  const users = await prisma.user.count();
  process.exit(users === 0 ? 0 : 1);
} finally {
  await prisma.$disconnect();
}
