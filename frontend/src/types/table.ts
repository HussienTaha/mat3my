export type TableStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "OUT_OF_SERVICE";

export interface RestaurantTable {
  id: number;
  number: number;
  name: string | null;
  capacity: number;
  status: TableStatus;
  qrToken: string;
  isArchived: boolean;
  openSession: { id: number; openedAt: string; code?: string | null } | null;
}

export const tableStatusLabels: Record<TableStatus, string> = {
  AVAILABLE: "فاضية",
  OCCUPIED: "مشغولة",
  RESERVED: "محجوزة",
  OUT_OF_SERVICE: "خارج الخدمة",
};
