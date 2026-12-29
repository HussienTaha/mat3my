import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as tablesController from "./tables.controller.js";

export const tablesRouter = Router();
tablesRouter.use(authenticate);
const managers = authorize("ADMIN", "MANAGER");
const floorStaff = authorize("ADMIN", "MANAGER", "CASHIER", "WAITER");

tablesRouter.get("/", asyncHandler(tablesController.listTables));
tablesRouter.post("/", managers, asyncHandler(tablesController.createTable));
tablesRouter.post("/bulk", managers, asyncHandler(tablesController.bulkCreateTables));
tablesRouter.patch("/:id", managers, asyncHandler(tablesController.updateTable));
tablesRouter.post("/:id/rotate-qr", managers, asyncHandler(tablesController.rotateQr));
tablesRouter.post("/:id/open-session", floorStaff, asyncHandler(tablesController.openSession));
tablesRouter.post("/:id/close-session", floorStaff, asyncHandler(tablesController.closeSession));

export const publicTablesRouter = Router();
publicTablesRouter.get("/:token", asyncHandler(tablesController.publicTable));
