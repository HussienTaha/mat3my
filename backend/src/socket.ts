import type { Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";
import { verifyAccessToken } from "./utils/token.js";

let io: Server | null = null;

export function initSocket(server: HttpServer) {
  io = new Server(server, { cors: { origin: true, credentials: true } });

  io.use((socket: Socket, next) => {
    const cookie = socket.handshake.headers.cookie ?? "";
    const token = cookie.match(/access_token=([^;]+)/)?.[1];
    if (!token) return next(); // customer tracking connects with tracking token below
    try {
      const payload = verifyAccessToken(token);
      socket.data.user = payload;
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    if (socket.data.user) socket.join("staff");
    socket.on("track-order", (trackingToken: string) => {
      if (typeof trackingToken === "string" && trackingToken.length >= 16) {
        socket.join(`order:${trackingToken}`);
      }
    });
  });
  return io;
}

export function emitOrderCreated(order: unknown) {
  io?.to("staff").emit("order:created", order);
}

export function emitOrderUpdated(order: { trackingToken?: string | null }) {
  io?.to("staff").emit("order:updated", order);
  if (order.trackingToken) io?.to(`order:${order.trackingToken}`).emit("order:updated", order);
}
