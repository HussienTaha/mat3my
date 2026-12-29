import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;

export function staffSocket(): Socket {
  if (!socket) socket = io({ withCredentials: true });
  return socket;
}

export function customerSocket(): Socket {
  return io({ withCredentials: true });
}
