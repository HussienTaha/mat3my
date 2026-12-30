import { useCallback, useEffect, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, ReceiptText } from "lucide-react";
import { apiErrorMessage } from "../../api/client";
import { EmptyState, PageSpinner, Toasts, type ToastData } from "../../components/ui/feedback";
import { ordersService } from "../../services/orders.service";
import { staffSocket } from "../../services/socket";
import { egp } from "../../types/menu";
import { orderStatusLabels, type Order, type OrderStatus } from "../../types/order";

const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  NEW: "PREPARING", PREPARING: "READY", READY: "SERVED", SERVED: "COMPLETED",
};
const statusStyles: Record<OrderStatus, string> = {
  NEW: "bg-amber-100 text-amber-800",
  PREPARING: "bg-blue-100 text-blue-800",
  READY: "bg-green-100 text-green-800",
  OUT_FOR_DELIVERY: "bg-blue-100 text-blue-800",
  SERVED: "bg-purple-100 text-purple-800",
  COMPLETED: "bg-stone-200 text-stone-600",
  CANCELLED: "bg-red-100 text-red-700",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [page, setPage] = useState(1);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const toast = useCallback((kind: ToastData["kind"], message: string) => {
    setToasts((prev) => [...prev.slice(-2), { id: Date.now() + Math.random(), kind, message }]);
  }, []);

  const load = useCallback(async () => {
    try {
      const paged = await ordersService.list(page, undefined, date);
      setOrders(paged.orders);
      setTotalPages(paged.totalPages);
      setTotal(paged.total);
    } catch (err) { toast("error", apiErrorMessage(err)); }
    finally { setLoading(false); }
  }, [page, date, toast]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const socket = staffSocket();
    const refresh = () => load();
    const onCreated = (order: Order) => { toast("success", `أوردر جديد #${order.id}`); load(); };
    socket.on("order:created", onCreated);
    socket.on("order:updated", refresh);
    socket.on("connect", refresh);
    return () => {
      socket.off("order:created", onCreated);
      socket.off("order:updated", refresh);
      socket.off("connect", refresh);
    };
  }, [load, toast]);

  async function move(order: Order) {
    const next = nextStatus[order.status];
    if (!next) return;
    try {
      await ordersService.updateStatus(order.id, next);
      toast("success", `الأوردر بقى ${orderStatusLabels[next]}`);
      await load();
    } catch (err) { toast("error", apiErrorMessage(err)); }
  }

  async function cancel(order: Order) {
    const reason = window.prompt("سبب الإلغاء؟");
    if (!reason) return;
    try {
      await ordersService.updateStatus(order.id, "CANCELLED", reason);
      toast("success", "الأوردر اتلغى");
      await load();
    } catch (err) { toast("error", apiErrorMessage(err)); }
  }

  if (loading) return <PageSpinner />;

  return (
    <div className="space-y-8">
      <Toasts toasts={toasts} dismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
      <header>
        <h1 className="text-2xl font-extrabold sm:text-3xl tracking-tight text-stone-900">الأوردرات</h1>
        <p className="mt-1 text-stone-500">أوردرات اليوم اللي تختاره بتعديلاتها، وحرك الحالة خطوة خطوة.</p>
        <label className="mt-4 flex w-fit items-center gap-2 rounded-2xl bg-white px-4 py-2.5 shadow-sm ring-1 ring-stone-100">
          <CalendarDays size={18} className="text-amber-600" />
          <input type="date" dir="ltr" value={date} aria-label="اختيار اليوم"
            onChange={(e) => { setDate(e.target.value); setPage(1); }}
            className="bg-transparent font-bold text-stone-900 outline-none" />
        </label>
      </header>

      {orders.length === 0 ? (
        <EmptyState message="مفيش أوردرات في اليوم ده." />
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {orders.map((order) => (
            <article key={order.id} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
              <div className="flex items-start justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-stone-900">
                  <ReceiptText size={20} className="text-amber-600" />
                  أوردر #{order.id}
                  {order.tableId && <span className="text-sm font-bold text-stone-500">ترابيزة {order.tableId}</span>}
                </h2>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyles[order.status]}`}>
                  {orderStatusLabels[order.status]}
                </span>
              </div>
              <p className="mt-1 text-sm text-stone-500">
                {new Date(order.createdAt).toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "numeric" })}
              </p>
              <ul className="mt-4 space-y-3">
                {order.items.map((item) => (
                  <li key={item.id} className="rounded-2xl bg-stone-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-stone-900">{item.nameSnapshot} × {item.quantity}</span>
                      <span className="font-extrabold text-amber-700">{egp(item.priceCents * item.quantity)}</span>
                    </div>
                    {item.modifiers.length > 0 && (
                      <ul className="mt-1.5 flex flex-wrap gap-1.5">
                        {item.modifiers.map((m) => (
                          <li key={m.id} className={`rounded-full px-2.5 py-1 text-xs font-bold ${m.kind === "REMOVED" ? "bg-red-100 text-red-700" : "bg-green-100 text-green-800"}`}>
                            {m.kind === "REMOVED" ? `من غير ${m.nameSnapshot}` : `+ ${m.nameSnapshot}`}
                          </li>
                        ))}
                      </ul>
                    )}
                    {item.note && <p className="mt-1.5 text-sm text-stone-600">ملحوظة: {item.note}</p>}
                  </li>
                ))}
              </ul>
              {order.note && <p className="mt-3 text-sm text-stone-600">ملحوظة الأوردر: {order.note}</p>}
              {order.cancelReason && <p className="mt-3 text-sm font-bold text-red-600">سبب الإلغاء: {order.cancelReason}</p>}
              <div className="mt-4 flex items-center gap-2 border-t border-stone-100 pt-4">
                <span className="text-lg font-extrabold text-stone-900">{egp(order.totalCents)}</span>
                <span className="ms-auto flex gap-2">
                  {(order.status === "NEW" || order.status === "PREPARING") && (
                    <button onClick={() => cancel(order)}
                      className="rounded-full bg-red-50 px-3.5 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-100 active:scale-95">
                      إلغاء
                    </button>
                  )}
                  {nextStatus[order.status] && (
                    <button onClick={() => move(order)}
                      className="rounded-full bg-stone-950 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-stone-800 active:scale-95">
                      {orderStatusLabels[nextStatus[order.status]!]}
                    </button>
                  )}
                </span>
              </div>
            </article>
          ))}
        </section>
      )}

      {total > 0 && (
        <nav className="flex items-center justify-center gap-2" aria-label="صفحات الأوردرات">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
            className="flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold text-stone-700 shadow-sm ring-1 ring-stone-100 transition enabled:hover:bg-amber-50 disabled:opacity-40">
            <ChevronRight size={16} /> السابق
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <button key={n} onClick={() => setPage(n)}
              className={`h-10 w-10 rounded-full text-sm font-extrabold shadow-sm ring-1 transition ${n === page ? "bg-amber-500 text-stone-950 ring-amber-500" : "bg-white text-stone-700 ring-stone-100 hover:bg-amber-50"}`}>
              {n}
            </button>
          ))}
          <span className="px-2 text-sm font-bold text-stone-500">{total} أوردر · صفحة {page} من {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
            className="flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold text-stone-700 shadow-sm ring-1 ring-stone-100 transition enabled:hover:bg-amber-50 disabled:opacity-40">
            التالي <ChevronLeft size={16} />
          </button>
        </nav>
      )}
    </div>
  );
}
