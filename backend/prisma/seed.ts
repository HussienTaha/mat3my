import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hashSecret } from "../src/utils/password.js";

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME ?? "Admin";
  if (!username || !password) {
    throw new Error("Set ADMIN_USERNAME and ADMIN_PASSWORD in backend/.env before seeding");
  }
  const admin = await prisma.user.upsert({
    where: { username },
    update: {},
    create: { username, name, passwordHash: await hashSecret(password), role: "ADMIN" },
  });
  console.log(`Admin ready: ${admin.username} (${admin.role})`);
}

main()
  .catch((err) => { console.error(err); process.exit(1); })
  .finally(() => prisma.$disconnect());
