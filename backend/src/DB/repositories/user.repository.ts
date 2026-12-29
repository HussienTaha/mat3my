import { prisma } from "../prisma.js";
import type { Role } from "@prisma/client";

export const publicUserSelect = {
  id: true, username: true, name: true, email: true, phone: true,
  role: true, permissions: true, isActive: true, mustChangePassword: true,
  lastLoginAt: true, createdAt: true, updatedAt: true,
} as const;

export const userRepository = {
  findByUsername(username: string) {
    return prisma.user.findUnique({ where: { username } });
  },
  findById(id: number) {
    return prisma.user.findUnique({ where: { id } });
  },
  findPublicById(id: number) {
    return prisma.user.findUnique({ where: { id }, select: publicUserSelect });
  },
  list() {
    return prisma.user.findMany({ select: publicUserSelect, orderBy: [{ role: "asc" }, { name: "asc" }] });
  },
  create(data: { username: string; name: string; email?: string; phone?: string; passwordHash: string; pinHash?: string; role: Role; permissions?: string[]; mustChangePassword?: boolean }) {
    return prisma.user.create({ data, select: publicUserSelect });
  },
  update(id: number, data: Record<string, unknown>) {
    return prisma.user.update({ where: { id }, data, select: publicUserSelect });
  },
  touchLastLogin(id: number) {
    return prisma.user.update({ where: { id }, data: { lastLoginAt: new Date() } });
  },
};
