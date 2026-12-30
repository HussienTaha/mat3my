import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as ordersController from "./orders.controller.js";

export const ordersRouter = Router();
ordersRouter.use(authenticate, authorize("ADMIN", "MANAGER", "CASHIER", "WAITER", "KITCHEN"));
ordersRouter.get("/", asyncHandler(ordersController.listOrders));
ordersRouter.post("/staff", authorize("ADMIN", "MANAGER", "CASHIER", "WAITER"), asyncHandler(ordersController.createStaffOrder));
ordersRouter.patch("/:id/status", asyncHandler(ordersController.updateOrderStatus));

export const publicOrdersRouter = Router();
publicOrdersRouter.get("/:token/menu", asyncHandler(ordersController.publicMenu));
publicOrdersRouter.post("/:token/orders", asyncHandler(ordersController.createTableOrder));
publicOrdersRouter.get("/:token/orders", asyncHandler(ordersController.sessionOrders));
