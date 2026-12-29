export type Role = "ADMIN" | "MANAGER" | "CASHIER" | "WAITER" | "KITCHEN";

export interface User {
  id: number;
  username: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const roleLabels: Record<Role, string> = {
  ADMIN: "أدمن",
  MANAGER: "مدير",
  CASHIER: "كاشير",
  WAITER: "ويتر",
  KITCHEN: "مطبخ",
};
