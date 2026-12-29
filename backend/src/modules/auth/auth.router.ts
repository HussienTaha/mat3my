import { Router } from "express";
import { authenticate, loginRateLimit } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as authController from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/login", loginRateLimit, asyncHandler(authController.login));
authRouter.post("/pin-login", loginRateLimit, asyncHandler(authController.pinLogin));
authRouter.post("/refresh", asyncHandler(authController.refresh));
authRouter.post("/logout", asyncHandler(authController.logout));
authRouter.get("/me", authenticate, asyncHandler(authController.me));
authRouter.post("/change-password", authenticate, asyncHandler(authController.changePassword));
