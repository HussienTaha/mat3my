import { api } from "../api/client";
import type { Category, MenuItem } from "../types/menu";
import type { Order, OrderStatus } from "../types/order";

export interface CartLineInput {
  menuItemId: number;
  quantity: number;
  note?: string;
  removedIngredientIds: number[];
  extraIngredientIds: number[];
  extraPriceOverrides?: { ingredientId: number; priceCents: number }[];
  customExtras?: { name: string; priceCents: number }[];
}

export const ordersService = {
  async list(page = 1, status?: OrderStatus, date?: string, type?: string): Promise<{ orders: Order[]; total: number; totalPages: number }> {
    const res = await api.get("/orders", { params: { page, status, date, type } });
    return { orders: res.data.data, total: res.data.pagination.total, totalPages: res.data.pagination.totalPages };
  },
  async createStaffOrder(input: {
    type: "TAKEAWAY" | "DELIVERY"; customerName: string; customerPhone: string;
    customerAddress?: string; deliveryFeeCents: number; items: CartLineInput[]; note?: string;
  }): Promise<Order> {
    return (await api.post("/orders/staff", input)).data.data;
  },
  async updateStatus(id: number, status: OrderStatus, cancelReason?: string): Promise<Order> {
    return (await api.patch(`/orders/${id}/status`, { status, cancelReason })).data.data;
  },
  async publicMenu(token: string): Promise<{
    table: { number: number; name: string | null; sessionOpen: boolean };
    categories: Category[];
    items: MenuItem[];
  }> {
    return (await api.get(`/public/tables/${token}/menu`)).data.data;
  },
  async sessionOrders(token: string): Promise<Order[]> {
    return (await api.get(`/public/tables/${token}/orders`)).data.data;
  },
  async createTableOrder(token: string, items: CartLineInput[], note?: string, sessionCode?: string): Promise<Order> {
    return (await api.post(`/public/tables/${token}/orders`, { items, note, sessionCode })).data.data;
  },
};
