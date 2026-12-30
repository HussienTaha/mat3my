import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { uploadItemImage } from "../../middleware/upload.js";
import * as paymentsController from "./payments.controller.js";

export const paymentsRouter = Router();
paymentsRouter.use(authenticate);
const cashierUp = authorize("ADMIN", "MANAGER", "CASHIER");
const managers = authorize("ADMIN", "MANAGER");

paymentsRouter.get("/settings", cashierUp, asyncHandler(paymentsController.getSettings));
paymentsRouter.patch("/settings", managers, asyncHandler(paymentsController.updateSettings));
paymentsRouter.post("/settings/logo", managers, uploadItemImage, asyncHandler(paymentsController.uploadLogo));
paymentsRouter.get("/tables/:id/bill", cashierUp, asyncHandler(paymentsController.tableBill));
paymentsRouter.post("/tables/:id/pay", cashierUp, asyncHandler(paymentsController.payTable));
paymentsRouter.post("/orders/:id/pay", authorize("ADMIN", "MANAGER", "CASHIER", "WAITER"), asyncHandler(paymentsController.payOrder));
paymentsRouter.get("/invoices", cashierUp, asyncHandler(paymentsController.listInvoices));
paymentsRouter.get("/accounts/daily", managers, asyncHandler(paymentsController.dailyAccounts));
paymentsRouter.post("/invoices/:id/cancel", managers, asyncHandler(paymentsController.cancelInvoice));
paymentsRouter.post("/shifts/open", cashierUp, asyncHandler(paymentsController.openShift));
paymentsRouter.get("/shifts/current", cashierUp, asyncHandler(paymentsController.currentShift));
paymentsRouter.post("/shifts/close", cashierUp, asyncHandler(paymentsController.closeShift));

export const publicBrandingRouter = Router();
publicBrandingRouter.get("/branding", asyncHandler(paymentsController.getSettings));
