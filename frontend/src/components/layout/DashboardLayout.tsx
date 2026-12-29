import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Armchair, ChefHat, LayoutDashboard, LogOut, ReceiptText, UtensilsCrossed, Users, Wallet, Calculator, Boxes, BarChart3, Settings } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { roleLabels } from "../../types/auth";

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const canManageStaff = user?.role === "ADMIN" || user?.role === "MANAGER";
  const canSeeTables = canManageStaff || user?.role === "CASHIER" || user?.role === "WAITER";

  async function onLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium ${isActive ? "bg-amber-500 text-stone-950" : "text-stone-300 hover:bg-stone-800"}`;

  return (
    <div className="min-h-screen overflow-x-hidden bg-stone-100 md:flex">
      <aside className="bg-stone-950 p-4 text-stone-50 md:sticky md:top-0 md:min-h-screen md:w-64 md:shrink-0">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-stone-950">
            <ChefHat size={24} />
          </div>
          <div>
            <p className="font-bold leading-tight">مطعمي</p>
            <p className="text-xs text-stone-400">{user?.name} · {user ? roleLabels[user.role] : ""}</p>
          </div>
        </div>
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-col md:overflow-visible md:px-0 md:pb-0">
          <NavLink to="/" end className={linkClass}><LayoutDashboard size={18} /> نظرة عامة</NavLink>
          {canManageStaff && (
            <NavLink to="/menu" className={linkClass}><UtensilsCrossed size={18} /> المنيو</NavLink>
          )}
          {canSeeTables && (
            <NavLink to="/tables" className={linkClass}><Armchair size={18} /> الترابيزات</NavLink>
          )}
          <NavLink to="/orders" className={linkClass}><ReceiptText size={18} /> الأوردرات</NavLink>
          {(user?.role === "ADMIN" || user?.role === "MANAGER" || user?.role === "CASHIER") && (
            <NavLink to="/cashier" className={linkClass}><Wallet size={18} /> الكاشير</NavLink>
          )}
          {canManageStaff && (
            <NavLink to="/accounts" className={linkClass}><Calculator size={18} /> الحسابات</NavLink>
          )}
          {canManageStaff && (
            <NavLink to="/inventory" className={linkClass}><Boxes size={18} /> المخزون</NavLink>
          )}
          {canManageStaff && (
            <NavLink to="/reports" className={linkClass}><BarChart3 size={18} /> التقارير</NavLink>
          )}
          {canManageStaff && (
            <NavLink to="/settings" className={linkClass}><Settings size={18} /> الإعدادات</NavLink>
          )}
          {(user?.role === "ADMIN" || user?.role === "MANAGER" || user?.role === "KITCHEN") && (
            <NavLink to="/kitchen" className={linkClass}><ChefHat size={18} /> المطبخ</NavLink>
          )}
          {canManageStaff && (
            <NavLink to="/staff" className={linkClass}><Users size={18} /> الموظفين</NavLink>
          )}
          <button onClick={onLogout}
            className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium text-stone-300 hover:bg-stone-800 md:mt-auto">
            <LogOut size={18} /> خروج
          </button>
        </nav>
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-6xl p-3 sm:p-4 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}
