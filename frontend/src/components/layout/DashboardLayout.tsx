import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { api } from "../../api/client";
import { Armchair, Bike, ChefHat, LayoutDashboard, LogOut, ReceiptText, UtensilsCrossed, Users, Wallet, Calculator, Boxes, BarChart3, Settings } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { canSee, roleLabels } from "../../types/auth";

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const manager = user?.role === "ADMIN" || user?.role === "MANAGER";
  const [brand, setBrand] = useState<{ name: string; logoUrl: string | null }>({ name: "مطعمي", logoUrl: null });
  useEffect(() => {
    api.get("/payments/settings").then((res) => {
      setBrand({ name: res.data.data.restaurantName ?? "مطعمي", logoUrl: res.data.data.logoUrl ?? null });
    }).catch(() => {});
  }, []);
  const show = (permission: string, roleAllowed: boolean) => canSee(user, permission, roleAllowed);

  async function onLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${isActive ? "bg-gradient-to-l from-amber-400 to-amber-500 text-stone-950 shadow-lg shadow-amber-500/25" : "text-stone-300 hover:bg-white/10 hover:text-white"}`;

  return (
    <div className="min-h-screen overflow-x-hidden md:flex">
      <aside className="bg-gradient-to-b from-stone-950 via-stone-900 to-stone-950 p-4 text-stone-50 shadow-2xl md:sticky md:top-0 md:min-h-screen md:w-64 md:shrink-0">
        <div className="mb-6 flex items-center gap-3">
          {brand.logoUrl ? (
            <img src={brand.logoUrl} alt="لوجو المطعم" className="h-11 w-11 rounded-xl object-cover" />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-stone-950">
              <ChefHat size={24} />
            </div>
          )}
          <div>
            <p className="font-bold leading-tight">{brand.name}</p>
            <p className="text-xs text-stone-400">{user?.name} · {user ? roleLabels[user.role] : ""}</p>
          </div>
        </div>
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-col md:overflow-visible md:px-0 md:pb-0">
          {show("dashboard", true) && (
            <NavLink to="/" end className={linkClass}><LayoutDashboard size={18} /> نظرة عامة</NavLink>
          )}
          {show("menu", manager) && (
            <NavLink to="/menu" className={linkClass}><UtensilsCrossed size={18} /> المنيو</NavLink>
          )}
          {show("tables", manager || user?.role === "CASHIER" || user?.role === "WAITER") && (
            <NavLink to="/tables" className={linkClass}><Armchair size={18} /> الترابيزات</NavLink>
          )}
          {show("orders", true) && (
            <NavLink to="/orders" className={linkClass}><ReceiptText size={18} /> الأوردرات</NavLink>
          )}
          {show("delivery", manager || user?.role === "CASHIER" || user?.role === "WAITER") && (
            <NavLink to="/delivery" className={linkClass}><Bike size={18} /> الدليفري والتيك أواي</NavLink>
          )}
          {show("cashier", manager || user?.role === "CASHIER") && (
            <NavLink to="/cashier" className={linkClass}><Wallet size={18} /> الكاشير</NavLink>
          )}
          {show("accounts", manager) && (
            <NavLink to="/accounts" className={linkClass}><Calculator size={18} /> الحسابات</NavLink>
          )}
          {show("inventory", manager) && (
            <NavLink to="/inventory" className={linkClass}><Boxes size={18} /> المخزون</NavLink>
          )}
          {show("reports", manager) && (
            <NavLink to="/reports" className={linkClass}><BarChart3 size={18} /> التقارير</NavLink>
          )}
          {show("settings", manager) && (
            <NavLink to="/settings" className={linkClass}><Settings size={18} /> الإعدادات</NavLink>
          )}
          {show("kitchen", manager || user?.role === "KITCHEN") && (
            <NavLink to="/kitchen" className={linkClass}><ChefHat size={18} /> المطبخ</NavLink>
          )}
          {show("staff", manager) && (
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
