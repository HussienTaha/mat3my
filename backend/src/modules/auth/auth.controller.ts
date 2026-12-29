import { Router, type Response } from "express";
import { env } from "../../config/env.js";
import { authenticate, loginRateLimit } from "../../middleware/auth.js";
import type { AuthRequest } from "../../utils/request.types.js";
import { ACCESS_TOKEN_TTL_SECONDS, REFRESH_TOKEN_TTL_DAYS } from "../../utils/token.js";
import { authService } from "./auth.service.js";
import { changePasswordSchema, loginSchema, pinLoginSchema } from "./auth.validation.js";

export const authRouter = Router();

function setSessionCookies(res: Response, accessToken: string, refreshToken: string) {
  const secure = env.NODE_ENV === "production";
  res.cookie("access_token", accessToken, {
    httpOnly: true, secure, sameSite: "lax", maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
  });
  res.cookie("refresh_token", refreshToken, {
    httpOnly: true, secure, sameSite: "lax", path: "/api/auth",
    maxAge: REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

function clearSessionCookies(res: Response) {
  res.clearCookie("access_token");
  res.clearCookie("refresh_token", { path: "/api/auth" });
}

authRouter.post("/login", loginRateLimit, async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await authService.login(loginSchema.parse(req.body));
    setSessionCookies(res, result.accessToken, result.refreshToken);
    res.json({ success: true, data: { user: result.user, accessToken: result.accessToken } });
  } catch (err) { next(err); }
});

authRouter.post("/pin-login", loginRateLimit, async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await authService.pinLogin(pinLoginSchema.parse(req.body));
    setSessionCookies(res, result.accessToken, result.refreshToken);
    res.json({ success: true, data: { user: result.user, accessToken: result.accessToken } });
  } catch (err) { next(err); }
});

authRouter.post("/refresh", async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await authService.refresh(req.cookies?.refresh_token);
    setSessionCookies(res, result.accessToken, result.refreshToken);
    res.json({ success: true, data: { user: result.user, accessToken: result.accessToken } });
  } catch (err) { next(err); }
});

authRouter.post("/logout", async (req: AuthRequest, res: Response, next) => {
  try {
    await authService.logout(req.cookies?.refresh_token);
    clearSessionCookies(res);
    res.json({ success: true, message: "Logged out" });
  } catch (err) { next(err); }
});

authRouter.get("/me", authenticate, async (req: AuthRequest, res: Response, next) => {
  try {
    res.json({ success: true, data: await authService.me(req.user!.id) });
  } catch (err) { next(err); }
});

authRouter.post("/change-password", authenticate, async (req: AuthRequest, res: Response, next) => {
  try {
    await authService.changePassword(req.user!.id, changePasswordSchema.parse(req.body));
    clearSessionCookies(res);
    res.json({ success: true, message: "Password changed, please log in again" });
  } catch (err) { next(err); }
});
