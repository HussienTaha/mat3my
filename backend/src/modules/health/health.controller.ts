import { Router, type Request, type Response } from "express";
import { prisma } from "../../DB/prisma.js";

export const healthRouter = Router();

// Liveness: server is up (no DB check).
healthRouter.get("/health", (_req: Request, res: Response) => {
  res.json({ success: true, message: "Server is running" });
});

// Readiness: server + database are up.
healthRouter.get("/ready", async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ success: true, message: "Server and database are ready" });
  } catch {
    res.status(503).json({ success: false, message: "Database is not reachable" });
  }
});
