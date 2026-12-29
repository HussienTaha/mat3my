import { api } from "../api/client";
import type { RestaurantTable, TableStatus } from "../types/table";

export const tablesService = {
  async list(): Promise<RestaurantTable[]> {
    return (await api.get("/tables")).data.data;
  },
  async create(number: number, capacity: number): Promise<RestaurantTable> {
    return (await api.post("/tables", { number, capacity })).data.data;
  },
  async bulkCreate(count: number, capacity: number): Promise<RestaurantTable[]> {
    return (await api.post("/tables/bulk", { count, capacity })).data.data;
  },
  async update(id: number, input: { name?: string | null; capacity?: number; status?: TableStatus; isArchived?: boolean }): Promise<RestaurantTable> {
    return (await api.patch(`/tables/${id}`, input)).data.data;
  },
  async rotateQr(id: number): Promise<RestaurantTable> {
    return (await api.post(`/tables/${id}/rotate-qr`)).data.data;
  },
  async openSession(id: number): Promise<RestaurantTable> {
    return (await api.post(`/tables/${id}/open-session`)).data.data;
  },
  async closeSession(id: number): Promise<RestaurantTable> {
    return (await api.post(`/tables/${id}/close-session`)).data.data;
  },
  async publicByToken(token: string): Promise<{ number: number; name: string | null; status: TableStatus; sessionOpen: boolean }> {
    return (await api.get(`/public/tables/${token}`)).data.data;
  },
};
