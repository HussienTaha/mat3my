import { api } from "../api/client";
import type { Order } from "../types/order";

export interface TableBill {
  table: { id: number; number: number };
  sessionId: number;
  orders: Order[];
  settings: { taxPercent: number; servicePercent: number };
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  serviceCents: number;
  totalCents: number;
}

export interface Shift {
  id: number;
  openingCashCents: number;
  countedCashCents: number | null;
  openedAt: string;
  closedAt: string | null;
  expectedCashCents?: number;
  differenceCents?: number;
}

export const paymentsService = {
  async bill(tableId: number): Promise<TableBill> {
    return (await api.get(`/payments/tables/${tableId}/bill`)).data.data;
  },
  async pay(tableId: number, payments: { method: "CASH" | "CARD"; amountCents: number }[], discountPercent = 0, discountReason?: string) {
    return (await api.post(`/payments/tables/${tableId}/pay`, { payments, discountPercent, discountReason })).data.data;
  },
  async currentShift(): Promise<Shift | null> {
    return (await api.get("/payments/shifts/current")).data.data;
  },
  async openShift(openingCashCents: number): Promise<Shift> {
    return (await api.post("/payments/shifts/open", { openingCashCents })).data.data;
  },
  async closeShift(countedCashCents: number): Promise<Shift> {
    return (await api.post("/payments/shifts/close", { countedCashCents })).data.data;
  },
};
