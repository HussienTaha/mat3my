import { refreshTokenRepository } from "../../DB/repositories/refreshToken.repository.js";
import { publicUserSelect, userRepository } from "../../DB/repositories/user.repository.js";
import { prisma } from "../../DB/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { hashSecret, verifySecret } from "../../utils/password.js";
import { createRefreshToken, hashRefreshToken, signAccessToken } from "../../utils/token.js";
import type { ChangePasswordDto, LoginDto, PinLoginDto } from "./auth.validation.js";

async function issueSession(userId: number, role: string) {
  const refresh = createRefreshToken();
  await refreshTokenRepository.create(userId, refresh.tokenHash, refresh.expiresAt);
  return { accessToken: signAccessToken({ id: userId, role }), refreshToken: refresh.token };
}

function publicUser(user: Record<string, unknown>) {
  return Object.fromEntries(Object.keys(publicUserSelect).map((k) => [k, user[k]]));
}

export const authService = {
  async login(dto: LoginDto) {
    const user = await userRepository.findByUsername(dto.username);
    if (!user || !(await verifySecret(dto.password, user.passwordHash))) {
      throw new AppError(401, "Invalid username or password");
    }
    if (!user.isActive) throw new AppError(403, "Account is disabled");
    await userRepository.touchLastLogin(user.id);
    return { user: publicUser(user), ...(await issueSession(user.id, user.role)) };
  },

  async pinLogin(dto: PinLoginDto) {
    const user = await userRepository.findByUsername(dto.username);
    if (!user?.pinHash || !(await verifySecret(dto.pin, user.pinHash))) {
      throw new AppError(401, "Invalid username or PIN");
    }
    if (!user.isActive) throw new AppError(403, "Account is disabled");
    await userRepository.touchLastLogin(user.id);
    return { user: publicUser(user), ...(await issueSession(user.id, user.role)) };
  },

  async refresh(refreshToken: string | undefined) {
    if (!refreshToken) throw new AppError(401, "Refresh token required");
    const stored = await refreshTokenRepository.findByHash(hashRefreshToken(refreshToken));
    if (!stored || stored.revokedAt || stored.expiresAt < new Date() || !stored.user.isActive) {
      throw new AppError(401, "Invalid or expired refresh token");
    }
    await refreshTokenRepository.revoke(stored.id); // rotate on every use
    return { user: publicUser(stored.user), ...(await issueSession(stored.user.id, stored.user.role)) };
  },

  async logout(refreshToken: string | undefined) {
    if (!refreshToken) return;
    const stored = await refreshTokenRepository.findByHash(hashRefreshToken(refreshToken));
    if (stored && !stored.revokedAt) await refreshTokenRepository.revoke(stored.id);
  },

  async me(userId: number) {
    const user = await userRepository.findPublicById(userId);
    if (!user || !user.isActive) throw new AppError(401, "Account is disabled");
    return user;
  },

  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await userRepository.findById(userId);
    if (!user || !(await verifySecret(dto.currentPassword, user.passwordHash))) {
      throw new AppError(401, "Current password is incorrect");
    }
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { passwordHash: await hashSecret(dto.newPassword), mustChangePassword: false },
      }),
      prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  },
};
