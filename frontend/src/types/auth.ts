export type Role = "ADMIN" | "MANAGER" | "CASHIER" | "WAITER" | "KITCHEN";

export interface User {
  id: number;
  username: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  permissions?: string[];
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

export const permissionLabels: Record<string, string> = {
  dashboard: "نظرة عامة", menu: "المنيو", tables: "الترابيزات", orders: "الأوردرات",
  cashier: "الكاشير", accounts: "الحسابات", inventory: "المخزون", reports: "التقارير",
  settings: "الإعدادات", kitchen: "المطبخ", staff: "الموظفين", delivery: "الدليفري والتيك أواي",
};
export const allPermissions = Object.keys(permissionLabels);

// Empty permissions = role defaults. Admin always sees everything.
export function canSee(user: User | null, permission: string, roleAllowed: boolean): boolean {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  if (user.permissions && user.permissions.length > 0) return user.permissions.includes(permission);
  return roleAllowed;
}
