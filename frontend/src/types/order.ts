export type OrderStatus = "NEW" | "PREPARING" | "READY" | "SERVED" | "COMPLETED" | "CANCELLED";

export interface OrderModifier {
  id: number;
  nameSnapshot: string;
  kind: "REMOVED" | "EXTRA";
  priceCents: number;
}

export interface OrderItem {
  id: number;
  nameSnapshot: string;
  priceCents: number;
  quantity: number;
  note: string | null;
  modifiers: OrderModifier[];
}

export interface Order {
  id: number;
  type: "DINE_IN" | "TAKEAWAY";
  status: OrderStatus;
  tableId: number | null;
  totalCents: number;
  note: string | null;
  cancelReason: string | null;
  trackingToken: string | null;
  items: OrderItem[];
  createdAt: string;
}

export const orderStatusLabels: Record<OrderStatus, string> = {
  NEW: "جديد",
  PREPARING: "بيتحضر",
  READY: "جاهز",
  SERVED: "اتقدم",
  COMPLETED: "اتقفل",
  CANCELLED: "ملغي",
};
