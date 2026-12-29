import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as inventoryController from "./inventory.controller.js";

export const inventoryRouter = Router();
inventoryRouter.use(authenticate, authorize("ADMIN", "MANAGER"));
inventoryRouter.get("/", asyncHandler(inventoryController.listInventory));
inventoryRouter.get("/movements", asyncHandler(inventoryController.listMovements));
inventoryRouter.patch("/:id", asyncHandler(inventoryController.updateIngredientStock));
inventoryRouter.post("/:id/adjust", asyncHandler(inventoryController.adjustStock));
