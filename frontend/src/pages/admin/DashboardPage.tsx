import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Armchair, Banknote, ChefHat, ReceiptText, TriangleAlert, Wallet } from "lucide-react";
import { api } from "../../api/client";
import { apiErrorMessage } from "../../api/client";
import { PageSpinner, Toasts, type ToastData } from "../../components/ui/feedback";
import { useAuth } from "../../context/AuthContext";
import { ordersService } from "../../services/orders.service";
import { tablesService } from "../../services/tables.service";
import { egp } from "../../types/menu";
import { roleLabels } from "../../types/auth";

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [stats, setStats] = useState({
    todayTotalCents: 0, invoiceCount: 0, liveOrders: 0, occupiedTables: 0, totalTables: 0,
  });

  const toast = useCallback((kind: ToastData["kind"], message: string) => {
    setToasts((prev) => [...prev.slice(-2), { id: Date.now() + Math.random(), kind, message }]);
  }, []);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    Promise.allSettled([
      api.get("/payments/accounts/daily", { params: { date: today } }),
      ordersService.list(1, "NEW"),
      ordersService.list(1, "PREPARING"),
      tablesService.list(1, 50),
    ]).then(([accounts, fresh, preparing, tables]) => {
      setStats({
        todayTotalCents: accounts.status === "fulfilled" ? accounts.value.data.data.totalCents : 0,
        invoiceCount: accounts.status === "fulfilled" ? accounts.value.data.data.invoiceCount : 0,
        liveOrders: (fresh.status === "fulfilled" ? fresh.value.total : 0) + (preparing.status === "fulfilled" ? preparing.value.total : 0),
        occupiedTables: tables.status === "fulfilled" ? tables.value.tables.filter((t) => t.openSession).length : 0,
        totalTables: tables.status === "fulfilled" ? tables.value.total : 0,
      });
    }).catch((err) => toast("error", apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <PageSpinner />;

  const cards = [
    { label: "مبيعات النهاردة", value: egp(stats.todayTotalCents), icon: Banknote, to: "/accounts" },
    { label: "فواتير النهاردة", value: String(stats.invoiceCount), icon: ReceiptText, to: "/accounts" },
    { label: "أوردرات شغالة دلوقتي", value: String(stats.liveOrders), icon: ChefHat, to: "/kitchen" },
    { label: "ترابيزات مشغولة", value: `${stats.occupiedTables} / ${stats.totalTables}`, icon: Armchair, to: "/tables" },
  ];

  return (
    <div className="space-y-8">
      <Toasts toasts={toasts} dismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
      <header>
        <h1 className="text-2xl font-extrabold sm:text-3xl tracking-tight text-stone-900">أهلًا {user?.name}</h1>
        <p className="mt-1 text-stone-500">داخل كـ{user ? roleLabels[user.role] : ""}، ودي صورة المطعم دلوقتي.</p>
      </header>

      {user?.mustChangePassword && (
        <p className="flex items-center gap-2 rounded-2xl bg-amber-100 px-4 py-3 font-bold text-amber-900">
          <TriangleAlert size={18} /> كلمة المرور دي مؤقتة، غيرها أول ما تقدر.
        </p>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.label} to={card.to}
            className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100 transition hover:ring-amber-300">
            <card.icon size={24} className="text-amber-600" />
            <p className="mt-3 text-sm font-bold text-stone-500">{card.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-stone-900">{card.value}</p>
          </Link>
        ))}
      </section>

      <section className="flex flex-wrap gap-2">
        <Link to="/cashier" className="flex items-center gap-2 rounded-full bg-stone-950 px-5 py-2.5 font-bold text-white transition hover:bg-stone-800">
          <Wallet size={17} /> روح للكاشير
        </Link>
        <Link to="/orders" className="flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-bold text-stone-700 shadow-sm ring-1 ring-stone-100 transition hover:bg-amber-50">
          <ReceiptText size={17} /> كل الأوردرات
        </Link>
      </section>
    </div>
  );
}
