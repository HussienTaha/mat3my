import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { healthRouter } from "./modules/health/health.router.js";
import { authRouter } from "./modules/auth/auth.router.js";
import { usersRouter } from "./modules/users/users.router.js";
import { menuRouter } from "./modules/menu/menu.router.js";
import { publicTablesRouter, tablesRouter } from "./modules/tables/tables.router.js";
import { ordersRouter, publicOrdersRouter } from "./modules/orders/orders.router.js";
import { paymentsRouter, publicBrandingRouter } from "./modules/payments/payments.router.js";
import { inventoryRouter } from "./modules/inventory/inventory.router.js";
import { reportsRouter } from "./modules/reports/reports.router.js";

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
  app.use(express.json());
  app.use("/uploads", express.static("uploads")); // Sprint 4 item images (local)
  app.use(cookieParser());

  app.use(healthRouter);
  app.use("/api/auth", authRouter); // Sprint 1
  app.use("/api/users", usersRouter); // Sprint 1
  app.use("/api/menu", menuRouter); // Sprint 2
  app.use("/api/tables", tablesRouter); // Sprint 3
  app.use("/api/public/tables", publicTablesRouter); // Sprint 3 customer QR
  app.use("/api/orders", ordersRouter); // Sprint 4
  app.use("/api/public/tables", publicOrdersRouter); // Sprint 4 customer menu + order
  app.use("/api/payments", paymentsRouter); // Sprint 6
  app.use("/api/public", publicBrandingRouter);
  app.use("/api/inventory", inventoryRouter); // Sprint 7
  app.use("/api/reports", reportsRouter); // Sprint 8

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
