import { api } from "../api/client";
import type { User } from "../types/auth";

export const authService = {
  async me(): Promise<User> {
    const res = await api.get("/auth/me");
    return res.data.data;
  },
  async login(username: string, password: string): Promise<User> {
    const res = await api.post("/auth/login", { username, password });
    return res.data.data.user;
  },
  async pinLogin(username: string, pin: string): Promise<User> {
    const res = await api.post("/auth/pin-login", { username, pin });
    return res.data.data.user;
  },
  async logout(): Promise<void> {
    await api.post("/auth/logout").catch(() => undefined);
  },
};
