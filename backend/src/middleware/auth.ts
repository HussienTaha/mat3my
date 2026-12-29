import type { NextFunction, Response } from "express";
import { AppError } from "../utils/AppError.js";
import type { AuthRequest } from "../utils/request.types.js";
import { verifyAccessToken } from "../utils/token.js";

export function authenticate(req: AuthRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : req.cookies?.access_token;
  if (!token) return next(new AppError(401, "Authentication required"));
  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(new AppError(401, "Invalid or expired token"));
  }
}

export function authorize(...roles: string[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, "Authentication required"));
    if (!roles.includes(req.user.role)) return next(new AppError(403, "Insufficient permissions"));
    next();
  };
}

// Small in-memory login limiter: 10 attempts / 15 min per IP+username.
// shortcut: per-process only; move to Redis if the API runs on many instances.
const attempts = new Map<string, { count: number; resetAt: number }>();

export function loginRateLimit(req: AuthRequest, _res: Response, next: NextFunction) {
  const key = `${req.ip}:${String(req.body?.username ?? "")}`;
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return next();
  }
  entry.count += 1;
  if (entry.count > 10) return next(new AppError(429, "Too many login attempts, try again later"));
  next();
}
