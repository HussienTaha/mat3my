import type { NextFunction, Request, Response } from "express";
import type { AuthRequest } from "./request.types.js";

// Wraps an async controller so thrown errors reach the error handler
// without try/catch in every handler (Hussien's socialApp pattern).
type Handler = (req: AuthRequest, res: Response, next: NextFunction) => Promise<unknown>;

export const asyncHandler = (fn: Handler) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as AuthRequest, res, next)).catch(next);
  };
