import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as usersController from "./users.controller.js";

export const usersRouter = Router();
usersRouter.use(authenticate, authorize("ADMIN", "MANAGER"));

usersRouter.get("/", asyncHandler(usersController.listUsers));
usersRouter.post("/", asyncHandler(usersController.createUser));
usersRouter.patch("/:id", asyncHandler(usersController.updateUser));
usersRouter.post("/:id/reset-password", asyncHandler(usersController.resetPassword));
usersRouter.post("/:id/reset-pin", asyncHandler(usersController.resetPin));
usersRouter.get("/audit-logs", authorize("ADMIN"), asyncHandler(usersController.listAuditLogs));
