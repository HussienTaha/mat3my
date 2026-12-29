import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { healthRouter } from "./modules/health/health.controller.js";
import { authRouter } from "./modules/auth/auth.controller.js";
import { usersRouter } from "./modules/users/users.controller.js";
import { menuRouter } from "./modules/menu/menu.controller.js";
import { publicTablesRouter, tablesRouter } from "./modules/tables/tables.controller.js";

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
  app.use(express.json());
  app.use(cookieParser());

  app.use(healthRouter);
  app.use("/api/auth", authRouter); // Sprint 1
  app.use("/api/users", usersRouter); // Sprint 1
  app.use("/api/menu", menuRouter); // Sprint 2
  app.use("/api/tables", tablesRouter); // Sprint 3
  app.use("/api/public/tables", publicTablesRouter); // Sprint 3 customer QR

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
