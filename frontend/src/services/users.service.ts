import { api } from "../api/client";
import type { Role, User } from "../types/auth";

export interface CreateUserInput {
  username: string; name: string; password: string; pin?: string; role: Role; permissions?: string[];
}

export const usersService = {
  async list(): Promise<User[]> {
    const res = await api.get("/users");
    return res.data.data;
  },
  async create(input: CreateUserInput): Promise<User> {
    const res = await api.post("/users", input);
    return res.data.data;
  },
  async setPermissions(id: number, permissions: string[]): Promise<User> {
    const res = await api.patch(`/users/${id}`, { permissions });
    return res.data.data;
  },
  async setActive(id: number, isActive: boolean): Promise<User> {
    const res = await api.patch(`/users/${id}`, { isActive });
    return res.data.data;
  },
};
