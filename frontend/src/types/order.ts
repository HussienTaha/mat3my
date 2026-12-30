export type OrderStatus = "NEW" | "PREPARING" | "READY" | "OUT_FOR_DELIVERY" | "SERVED" | "COMPLETED" | "CANCELLED";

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
  type: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  customerName?: string | null;
  customerPhone?: string | null;
  customerAddress?: string | null;
  deliveryFeeCents?: number;
  status: OrderStatus;
  tableId: number | null;
  totalCents: number;
  note: string | null;
  cancelReason: string | null;
  trackingToken: string | null;
  invoice?: { id: number; status: string } | null;
  items: OrderItem[];
  createdAt: string;
}

export const orderStatusLabels: Record<OrderStatus, string> = {
  NEW: "جديد",
  PREPARING: "بيتحضر",
  READY: "جاهز",
  OUT_FOR_DELIVERY: "خرج للتوصيل",
  SERVED: "اتقدم",
  COMPLETED: "اتقفل",
  CANCELLED: "ملغي",
};
