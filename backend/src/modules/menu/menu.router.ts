import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as menuController from "./menu.controller.js";
import { uploadItemImage } from "../../middleware/upload.js";

export const menuRouter = Router();
menuRouter.use(authenticate);
const managers = authorize("ADMIN", "MANAGER");

// Categories
menuRouter.get("/categories", asyncHandler(menuController.listCategories));
menuRouter.post("/categories", managers, asyncHandler(menuController.createCategory));
menuRouter.patch("/categories/:id", managers, asyncHandler(menuController.updateCategory));

// Items
menuRouter.get("/items", asyncHandler(menuController.listItems));
menuRouter.post("/items", managers, asyncHandler(menuController.createItem));
menuRouter.patch("/items/:id", asyncHandler(menuController.updateItem));
menuRouter.delete("/items/:id", managers, asyncHandler(menuController.deleteItem));
menuRouter.put("/items/:id/ingredients", managers, asyncHandler(menuController.setItemIngredients));
menuRouter.post("/items/:id/image", managers, uploadItemImage, asyncHandler(menuController.uploadItemImage));

// Ingredients
menuRouter.get("/ingredients", asyncHandler(menuController.listIngredients));
menuRouter.post("/ingredients", managers, asyncHandler(menuController.createIngredient));
menuRouter.patch("/ingredients/:id", managers, asyncHandler(menuController.updateIngredient));
