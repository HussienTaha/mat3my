import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { reportSummary } from "./reports.controller.js";

export const reportsRouter = Router();
reportsRouter.use(authenticate, authorize("ADMIN", "MANAGER"));
reportsRouter.get("/summary", asyncHandler(reportSummary));
