import { auditLogRepository } from "../../DB/repositories/auditLog.repository.js";
import { refreshTokenRepository } from "../../DB/repositories/refreshToken.repository.js";
import { userRepository } from "../../DB/repositories/user.repository.js";
import { AppError } from "../../utils/AppError.js";
import { hashSecret } from "../../utils/password.js";
import type { AuthUser } from "../../utils/request.types.js";
import type { CreateUserDto, UpdateUserDto } from "./users.validation.js";

// Manager manages staff, but never ADMIN accounts and never themselves' role/status.
function assertCanManage(actor: AuthUser, targetRole: string, targetId?: number) {
  if (actor.role === "MANAGER" && targetRole === "ADMIN") {
    throw new AppError(403, "Manager cannot manage admin accounts");
  }
  if (targetId !== undefined && targetId === actor.id) {
    throw new AppError(403, "You cannot change your own role or status");
  }
}

export const usersService = {
  list: () => userRepository.list(),

  async create(actor: AuthUser, dto: CreateUserDto) {
    assertCanManage(actor, dto.role);
    try {
      const user = await userRepository.create({
        username: dto.username, name: dto.name, email: dto.email, phone: dto.phone,
        passwordHash: await hashSecret(dto.password),
        pinHash: dto.pin ? await hashSecret(dto.pin) : undefined,
        role: dto.role, permissions: dto.permissions ?? [], mustChangePassword: true,
      });
      await auditLogRepository.create(actor.id, "USER_CREATED", "User", user.id, { role: dto.role });
      return user;
    } catch (err: unknown) {
      if ((err as { code?: string }).code === "P2002") throw new AppError(409, "Username or email already exists");
      throw err;
    }
  },

  async update(actor: AuthUser, id: number, dto: UpdateUserDto) {
    const target = await userRepository.findById(id);
    if (!target) throw new AppError(404, "User not found");
    if (dto.role !== undefined || dto.isActive !== undefined) {
      assertCanManage(actor, target.role, id);
      if (dto.role) assertCanManage(actor, dto.role);
    } else if (actor.role === "MANAGER" && target.role === "ADMIN") {
      throw new AppError(403, "Manager cannot manage admin accounts");
    }
    const user = await userRepository.update(id, dto);
    if (dto.isActive === false) await refreshTokenRepository.revokeAllForUser(id);
    await auditLogRepository.create(actor.id, "USER_UPDATED", "User", id, dto as Record<string, unknown>);
    return user;
  },

  async resetPassword(actor: AuthUser, id: number, password: string) {
    const target = await userRepository.findById(id);
    if (!target) throw new AppError(404, "User not found");
    if (actor.role === "MANAGER" && target.role === "ADMIN") throw new AppError(403, "Manager cannot manage admin accounts");
    await userRepository.update(id, { passwordHash: await hashSecret(password), mustChangePassword: true });
    await refreshTokenRepository.revokeAllForUser(id);
    await auditLogRepository.create(actor.id, "USER_PASSWORD_RESET", "User", id);
  },

  async resetPin(actor: AuthUser, id: number, pin: string) {
    const target = await userRepository.findById(id);
    if (!target) throw new AppError(404, "User not found");
    if (actor.role === "MANAGER" && target.role === "ADMIN") throw new AppError(403, "Manager cannot manage admin accounts");
    await userRepository.update(id, { pinHash: await hashSecret(pin) });
    await auditLogRepository.create(actor.id, "USER_PIN_RESET", "User", id);
  },

  auditLogs: () => auditLogRepository.list(),
};
