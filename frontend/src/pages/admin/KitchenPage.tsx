import { useCallback, useEffect, useRef, useState } from "react";
import { ChefHat, Clock } from "lucide-react";
import { apiErrorMessage } from "../../api/client";
import { EmptyState, PageSpinner, Toasts, type ToastData } from "../../components/ui/feedback";
import { ordersService } from "../../services/orders.service";
import { staffSocket } from "../../services/socket";
import { orderStatusLabels, type Order } from "../../types/order";

function waitMinutes(createdAt: string, now: number) {
  return Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60000));
}
function waitClock(createdAt: string, now: number) {
  const seconds = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function KitchenPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const audioRef = useRef<AudioContext | null>(null);

  const toast = useCallback((kind: ToastData["kind"], message: string) => {
    setToasts((prev) => [...prev.slice(-2), { id: Date.now() + Math.random(), kind, message }]);
  }, []);

  const load = useCallback(async () => {
    try {
      const [fresh, preparing] = await Promise.all([
        ordersService.list(1, "NEW"),
        ordersService.list(1, "PREPARING"),
      ]);
      setOrders([...fresh.orders, ...preparing.orders].sort((a, b) => a.id - b.id));
    } catch (err) { toast("error", apiErrorMessage(err)); }
    finally { setLoading(false); }
  }, [toast]);

  function beep() {
    try {
      audioRef.current ??= new AudioContext();
      const ctx = audioRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.value = 0.15;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch { /* sound needs a user gesture first */ }
  }

  useEffect(() => {
    load();
    const clock = setInterval(() => setNow(Date.now()), 1000);
    const socket = staffSocket();
    const onCreated = (order: Order) => { beep(); toast("success", `أوردر جديد #${order.id}`); load(); };
    const onUpdated = () => load();
    socket.on("order:created", onCreated);
    socket.on("order:updated", onUpdated);
    socket.on("connect", onUpdated);
    return () => {
      clearInterval(clock);
      socket.off("order:created", onCreated);
      socket.off("order:updated", onUpdated);
      socket.off("connect", onUpdated);
    };
  }, [load, toast]);

  async function move(order: Order) {
    try {
      await ordersService.updateStatus(order.id, order.status === "NEW" ? "PREPARING" : "READY");
      await load();
    } catch (err) { toast("error", apiErrorMessage(err)); }
  }

  if (loading) return <PageSpinner />;

  return (
    <div className="space-y-8">
      <Toasts toasts={toasts} dismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl tracking-tight text-stone-900">
          <ChefHat className="text-amber-600" /> المطبخ
        </h1>
        <p className="mt-1 text-stone-500">الأوردرات بتوصل لايف بالتعديلات، الأقدم الأول.</p>
      </header>

      {orders.length === 0 ? (
        <EmptyState message="المطبخ هادي، مفيش أوردرات مستنية." />
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {orders.map((order) => {
            const wait = waitMinutes(order.createdAt, now);
            const ring = wait >= 20 ? "ring-red-400" : wait >= 10 ? "ring-amber-400" : "ring-stone-100";
            return (
              <article key={order.id} className={`rounded-3xl bg-white p-5 shadow-sm ring-2 ${ring}`}>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-xl font-extrabold text-stone-900">
                    أوردر #{order.id}
                    {order.tableId && <span className="ms-2 text-sm font-bold text-stone-500">ترابيزة {order.tableId}</span>}
                    {order.type === "DELIVERY" && <span className="ms-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-extrabold text-blue-800">دليفري</span>}
                    {order.type === "TAKEAWAY" && <span className="ms-2 rounded-full bg-purple-100 px-3 py-1 text-xs font-extrabold text-purple-800">تيك أواي</span>}
                  </h2>
                  <span className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${wait >= 20 ? "bg-red-100 text-red-700" : wait >= 10 ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-600"}`}>
                    <Clock size={13} /> <span dir="ltr">{waitClock(order.createdAt, now)}</span>
                  </span>
                </div>
                <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${order.status === "NEW" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"}`}>
                  {orderStatusLabels[order.status]}
                </span>
                <ul className="mt-4 space-y-3">
                  {order.items.map((item) => (
                    <li key={item.id} className="rounded-2xl bg-stone-50 p-3">
                      <span className="text-lg font-extrabold text-stone-900">{item.nameSnapshot} × {item.quantity}</span>
                      {item.modifiers.length > 0 && (
                        <ul className="mt-1.5 flex flex-wrap gap-1.5">
                          {item.modifiers.map((m) => (
                            <li key={m.id} className={`rounded-full px-2.5 py-1 text-xs font-bold ${m.kind === "REMOVED" ? "bg-red-100 text-red-700" : "bg-green-100 text-green-800"}`}>
                              {m.kind === "REMOVED" ? `من غير ${m.nameSnapshot}` : `+ ${m.nameSnapshot}`}
                            </li>
                          ))}
                        </ul>
                      )}
                      {item.note && <p className="mt-1.5 font-bold text-stone-700">ملحوظة: {item.note}</p>}
                    </li>
                  ))}
                </ul>
                <button onClick={() => move(order)}
                  className="mt-4 w-full rounded-2xl bg-stone-950 py-3 font-extrabold text-white transition hover:bg-stone-800 active:scale-[0.99]">
                  {order.status === "NEW" ? "ابدأ التحضير" : "جاهز للتقديم"}
                </button>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
