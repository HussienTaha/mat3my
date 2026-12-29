import { PrismaClient } from "@prisma/client";

// One Prisma client for the whole app (connection pool lives here).
export const prisma = new PrismaClient();
