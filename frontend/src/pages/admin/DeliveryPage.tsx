import { useCallback, useEffect, useState } from "react";
import { Bike, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { api, apiErrorMessage } from "../../api/client";
import { EmptyState, PageSpinner, Toasts, type ToastData } from "../../components/ui/feedback";
import ReceiptModal, { type ReceiptData } from "../../components/ui/ReceiptModal";
import { menuService } from "../../services/menu.service";
import { ordersService, type CartLineInput } from "../../services/orders.service";
import { egp, type MenuItem } from "../../types/menu";
import { orderStatusLabels, type Order, type OrderStatus } from "../../types/order";

interface CartLine extends CartLineInput { key: string; name: string; unitPriceCents: number; removedNames: string[]; extraNames: string[] }

const nextStep: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  NEW: { status: "PREPARING", label: "بدأ التحضير" },
  PREPARING: { status: "READY", label: "جاهز" },
};

export default function DeliveryPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "">("");
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [type, setType] = useState<"TAKEAWAY" | "DELIVERY">("TAKEAWAY");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [fee, setFee] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customizing, setCustomizing] = useState<MenuItem | null>(null);
  const [removed, setRemoved] = useState<number[]>([]);
  const [extras, setExtras] = useState<number[]>([]);
  const [extraPrices, setExtraPrices] = useState<Record<number, string>>({});
  const [customExtras, setCustomExtras] = useState<{ name: string; price: string }[]>([]);
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  const toast = useCallback((kind: ToastData["kind"], message: string) => {
    setToasts((prev) => [...prev.slice(-2), { id: Date.now() + Math.random(), kind, message }]);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await ordersService.list(page, statusFilter || undefined, undefined, typeFilter || "TAKEAWAY,DELIVERY");
      setOrders(res.orders); setTotal(res.total); setTotalPages(res.totalPages);
    } catch (err) { toast("error", apiErrorMessage(err)); }
    finally { setLoading(false); }
  }, [page, statusFilter, typeFilter, toast]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    menuService.listItems(false, 1, 50).then((r) => setItems(r.items.filter((i) => i.isAvailable))).catch(() => {});
  }, []);

  const cartTotal = cart.reduce((s, l) => s + l.unitPriceCents * l.quantity, 0);
  const feeCents = type === "DELIVERY" ? Math.round((parseFloat(fee) || 0) * 100) : 0;

  function openCustomize(item: MenuItem) { setCustomizing(item); setRemoved([]); setExtras([]); setExtraPrices({}); setCustomExtras([]); }
  function addToCart() {
    if (!customizing) return;
    const overrides = extras.map((ingredientId) => ({ ingredientId, priceCents: Math.round((parseFloat(extraPrices[ingredientId] ?? "") || 0) * 100) }));
    if (overrides.some((o) => o.priceCents < 0)) { toast("error", "سعر الإضافة مينفعش يبقى بالسالب"); return; }
    const customs = customExtras.filter((c) => c.name.trim()).map((c) => ({ name: c.name.trim(), priceCents: Math.round((parseFloat(c.price) || 0) * 100) }));
    if (customs.some((c) => c.priceCents < 0)) { toast("error", "سعر الإضافة مينفعش يبقى بالسالب"); return; }
    const extraPrice = overrides.reduce((sum, o) => sum + o.priceCents, 0) + customs.reduce((sum, c) => sum + c.priceCents, 0);
    setCart((prev) => [...prev, {
      key: `${customizing.id}-${Date.now()}`, menuItemId: customizing.id, quantity: 1,
      removedIngredientIds: removed, extraIngredientIds: extras, extraPriceOverrides: overrides, customExtras: customs,
      name: customizing.name, unitPriceCents: customizing.priceCents + extraPrice,
      removedNames: customizing.ingredients.filter((l) => removed.includes(l.ingredientId)).map((l) => l.ingredient.name),
      extraNames: [...customizing.ingredients.filter((l) => extras.includes(l.ingredientId)).map((l) => `${l.ingredient.name} (${egp(overrides.find((o) => o.ingredientId === l.ingredientId)?.priceCents ?? l.extraPriceCents)})`), ...customs.map((c) => `${c.name} (${egp(c.priceCents)})`)],
    }]);
    setCustomizing(null);
    toast("success", "اتضاف للسلة");
  }

  async function submit() {
    if (cart.length === 0) { toast("error", "ضيف صنف واحد على الأقل"); return; }
    if (name.trim().length < 2) { toast("error", "اكتب اسم الزبون"); return; }
    if (phone.trim().length < 5) { toast("error", "اكتب رقم موبايل الزبون"); return; }
    if (type === "DELIVERY" && address.trim().length < 5) { toast("error", "اكتب عنوان التوصيل"); return; }
    setSending(true);
    try {
      const order = await ordersService.createStaffOrder({
        type, customerName: name.trim(), customerPhone: phone.trim(),
        customerAddress: type === "DELIVERY" ? address.trim() : undefined,
        deliveryFeeCents: feeCents,
        items: cart.map(({ menuItemId, quantity, removedIngredientIds, extraIngredientIds, extraPriceOverrides, customExtras }) => ({ menuItemId, quantity, removedIngredientIds, extraIngredientIds, extraPriceOverrides, customExtras })),
      });
      toast("success", `الأوردر #${order.id} اتبعت للمطبخ`);
      setCart([]); setName(""); setPhone(""); setAddress(""); setFee("");
      setPage(1); await load();
    } catch (err) { toast("error", apiErrorMessage(err)); }
    finally { setSending(false); }
  }

  async function advance(order: Order) {
    let step = nextStep[order.status];
    if (order.status === "READY") {
      step = order.type === "DELIVERY"
        ? { status: "OUT_FOR_DELIVERY", label: "خرج للتوصيل" }
        : { status: "SERVED", label: "اتسلم للزبون" };
    } else if (order.status === "OUT_FOR_DELIVERY" || order.status === "SERVED") {
      step = { status: "COMPLETED", label: "اتقفل" };
    }
    if (!step) return;
    try {
      await ordersService.updateStatus(order.id, step.status);
      toast("success", `الأوردر #${order.id}: ${step.label}`);
      await load();
    } catch (err) { toast("error", apiErrorMessage(err)); }
  }

  async function pay(order: Order, method: "CASH" | "CARD") {
    try {
      const invoice = (await api.post(`/payments/orders/${order.id}/pay`, { method })).data.data;
      setReceipt({
        invoiceId: invoice.id, typeLabel: order.type === "DELIVERY" ? "دليفري" : "تيك أواي",
        method: method === "CASH" ? "كاش" : "كارت",
        paidAt: new Date().toLocaleString("ar-EG"),
        customerName: order.customerName, customerPhone: order.customerPhone,
        customerAddress: order.type === "DELIVERY" ? order.customerAddress : null,
        items: order.items,
        subtotalCents: order.totalCents - (order.deliveryFeeCents ?? 0),
        deliveryFeeCents: order.deliveryFeeCents ?? 0,
        totalCents: order.totalCents,
      });
      toast("success", `الأوردر #${order.id} اتدفع ${method === "CASH" ? "كاش" : "كارت"} ودخل خزنة الدليفري والتيك أواي`);
      await load();
    } catch (err) { toast("error", apiErrorMessage(err)); }
  }

  const inputClass = "w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 outline-none focus:border-amber-500 focus:bg-white";
  if (loading) return <PageSpinner />;

  return (
    <div className="space-y-6">
      <Toasts toasts={toasts} dismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
      {receipt && <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />}
      <h1 className="text-2xl font-extrabold text-stone-900">الدليفري والتيك أواي</h1>

      <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-stone-100">
        <div className="mb-4 flex gap-2">
          <button onClick={() => setType("TAKEAWAY")} className={`flex items-center gap-2 rounded-full px-5 py-2.5 font-extrabold ${type === "TAKEAWAY" ? "bg-amber-500 text-stone-950" : "bg-stone-100 text-stone-700"}`}><ShoppingBag size={18} /> تيك أواي</button>
          <button onClick={() => setType("DELIVERY")} className={`flex items-center gap-2 rounded-full px-5 py-2.5 font-extrabold ${type === "DELIVERY" ? "bg-amber-500 text-stone-950" : "bg-stone-100 text-stone-700"}`}><Bike size={18} /> دليفري</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسم الزبون" className={inputClass} />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="رقم الموبايل" dir="ltr" className={`${inputClass} text-left`} />
          {type === "DELIVERY" && (
            <>
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="عنوان التوصيل" className={inputClass} />
              <input value={fee} onChange={(e) => setFee(e.target.value)} placeholder="رسوم التوصيل بالجنيه" type="number" min="0" dir="ltr" className={`${inputClass} text-left`} />
            </>
          )}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <button key={item.id} onClick={() => openCustomize(item)} className="rounded-2xl bg-stone-50 p-4 text-start ring-1 ring-stone-100 transition hover:bg-amber-50">
              <span className="block font-extrabold text-stone-900">{item.name}</span>
              <span className="mt-1 block font-bold text-amber-700">{egp(item.priceCents)}</span>
            </button>
          ))}
        </div>
        {cart.length > 0 && (
          <ul className="mt-4 space-y-2">
            {cart.map((line) => (
              <li key={line.key} className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 px-4 py-2.5">
                <span className="font-bold">{line.name}
                  {line.removedNames.length > 0 && <span className="block text-xs text-red-600">من غير: {line.removedNames.join("، ")}</span>}
                  {line.extraNames.length > 0 && <span className="block text-xs text-green-700">إضافة: {line.extraNames.join("، ")}</span>}
                </span>
                <span className="flex items-center gap-2">
                  <button aria-label="نقص" onClick={() => setCart(cart.map((l) => l.key === line.key ? { ...l, quantity: Math.max(1, l.quantity - 1) } : l))}><Minus size={16} /></button>
                  <b>{line.quantity}</b>
                  <button aria-label="زود" onClick={() => setCart(cart.map((l) => l.key === line.key ? { ...l, quantity: l.quantity + 1 } : l))}><Plus size={16} /></button>
                  <b>{egp(line.unitPriceCents * line.quantity)}</b>
                  <button aria-label="شيل" onClick={() => setCart(cart.filter((l) => l.key !== line.key))} className="text-red-600"><Trash2 size={16} /></button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <button onClick={submit} disabled={sending} className="mt-4 w-full rounded-2xl bg-stone-950 py-3 font-extrabold text-white disabled:opacity-50">
          {sending ? "بيتبعت للمطبخ..." : `ابعت الأوردر للمطبخ · ${egp(cartTotal + feeCents)}`}
        </button>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} className="rounded-xl border border-stone-200 bg-white px-3 py-2 font-bold">
            <option value="">الكل</option><option value="TAKEAWAY">تيك أواي</option><option value="DELIVERY">دليفري</option>
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as OrderStatus | ""); setPage(1); }} className="rounded-xl border border-stone-200 bg-white px-3 py-2 font-bold">
            <option value="">كل الحالات</option>
            {(Object.keys(orderStatusLabels) as OrderStatus[]).map((s) => <option key={s} value={s}>{orderStatusLabels[s]}</option>)}
          </select>
        </div>
        {orders.length === 0 ? <EmptyState message="لسه مفيش أوردرات دليفري أو تيك أواي" /> : orders.map((order) => (
          <article key={order.id} className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-stone-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold">أوردر #{order.id} · {order.customerName ?? ""}</h3>
              <span className="flex gap-2">
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">{order.type === "DELIVERY" ? "دليفري" : "تيك أواي"}</span>
                <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-extrabold">{orderStatusLabels[order.status]}</span>
              </span>
            </div>
            <p className="mt-1 text-sm text-stone-500" dir="ltr">{order.customerPhone ?? ""}</p>
            {order.customerAddress && <p className="text-sm text-stone-500">{order.customerAddress}</p>}
            <ul className="mt-2 space-y-1 text-sm font-bold">
              {order.items.map((i) => (
                <li key={i.id}>{i.nameSnapshot} × {i.quantity}
                  {i.modifiers.map((m) => <span key={m.id} className={m.kind === "REMOVED" ? " text-red-600" : " text-green-700"}> · {m.kind === "REMOVED" ? "من غير" : "إضافة"} {m.nameSnapshot}</span>)}
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between">
              <b className="text-amber-700">{egp(order.totalCents)}{(order.deliveryFeeCents ?? 0) > 0 ? ` (شامل توصيل ${egp(order.deliveryFeeCents ?? 0)})` : ""}</b>
              <span className="flex flex-wrap gap-2">
              {order.invoice ? (
                <span className="rounded-xl bg-green-100 px-4 py-2 font-extrabold text-green-800">مدفوع ✓</span>
              ) : order.status !== "CANCELLED" && (
                <>
                  <button onClick={() => pay(order, "CASH")} className="rounded-xl bg-stone-950 px-4 py-2 font-extrabold text-white">ادفع كاش</button>
                  <button onClick={() => pay(order, "CARD")} className="rounded-xl bg-stone-100 px-4 py-2 font-extrabold">ادفع كارت</button>
                </>
              )}
              {!["COMPLETED", "CANCELLED"].includes(order.status) && (
                <button onClick={() => advance(order)} className="rounded-xl bg-amber-500 px-4 py-2 font-extrabold text-stone-950">
                  {order.status === "NEW" ? "بدأ التحضير" : order.status === "PREPARING" ? "جاهز" : order.status === "READY" ? (order.type === "DELIVERY" ? "خرج للتوصيل" : "اتسلم للزبون") : "اقفل الأوردر"}
                </button>
              )}
              </span>
            </div>
          </article>
        ))}
        <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow ring-1 ring-stone-100">
          <span className="font-bold">{total} أوردر · صفحة {page} من {totalPages}</span>
          <span className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-xl bg-stone-100 px-4 py-2 font-bold disabled:opacity-40">السابق</button>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="rounded-xl bg-stone-100 px-4 py-2 font-bold disabled:opacity-40">التالي</button>
          </span>
        </div>
      </section>

      {customizing && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6">
            <h2 className="text-xl font-extrabold">{customizing.name}</h2>
            <p className="mb-4 font-bold text-amber-700">{egp(customizing.priceCents + extras.reduce((sum, id) => sum + Math.round((parseFloat(extraPrices[id] ?? "") || 0) * 100), 0) + customExtras.reduce((sum, c) => sum + (c.name.trim() ? Math.round((parseFloat(c.price) || 0) * 100) : 0), 0))}</p>
            {customizing.ingredients.some((l) => l.isDefault) && (
              <>
                <h3 className="mb-2 font-bold">شيل اللي الزبون مش عاوزه</h3>
                <div className="mb-4 flex flex-wrap gap-2">
                  {customizing.ingredients.filter((l) => l.isDefault).map((l) => {
                    const off = removed.includes(l.ingredientId);
                    return <button key={l.ingredientId} onClick={() => { setRemoved(off ? removed.filter((id) => id !== l.ingredientId) : [...removed, l.ingredientId]); if (!off) setExtras(extras.filter((id) => id !== l.ingredientId)); }} className={`rounded-full px-4 py-2 text-sm font-bold ${off ? "bg-red-100 text-red-700 line-through" : "bg-stone-100"}`}>{l.ingredient.name}</button>;
                  })}
                </div>
              </>
            )}
            {customizing.ingredients.length > 0 && (
              <>
                <h3 className="mb-2 font-bold">زوّد إضافات</h3>
                <div className="mb-4 flex flex-wrap gap-2">
                  {customizing.ingredients.map((l) => {
                    const on = extras.includes(l.ingredientId);
                    return <button key={l.ingredientId} onClick={() => { setExtras(on ? extras.filter((id) => id !== l.ingredientId) : [...extras, l.ingredientId]); if (!on) { setRemoved(removed.filter((id) => id !== l.ingredientId)); setExtraPrices((prev) => ({ ...prev, [l.ingredientId]: String(l.extraPriceCents / 100) })); } }} className={`rounded-full px-4 py-2 text-sm font-bold ${on ? "bg-green-600 text-white" : "bg-green-50 text-green-700"}`}>+ {l.ingredient.name}{l.extraPriceCents > 0 ? ` · ${egp(l.extraPriceCents)}` : ""}</button>;
                  })}
                </div>
                {extras.length > 0 && (
                  <div className="mb-4 space-y-2">
                    <h3 className="font-bold">سعر كل إضافة (تقدر تغيّره)</h3>
                    {customizing.ingredients.filter((l) => extras.includes(l.ingredientId)).map((l) => (
                      <label key={l.ingredientId} className="flex items-center justify-between gap-3 rounded-xl bg-green-50 px-4 py-2.5">
                        <span className="font-bold text-green-800">{l.ingredient.name}</span>
                        <span className="flex items-center gap-1.5">
                          <input type="number" min="0" step="0.5" dir="ltr" value={extraPrices[l.ingredientId] ?? String(l.extraPriceCents / 100)}
                            onChange={(e) => setExtraPrices((prev) => ({ ...prev, [l.ingredientId]: e.target.value }))}
                            className="w-24 rounded-lg border border-green-200 bg-white px-2.5 py-1.5 text-left font-extrabold outline-none focus:border-green-500" />
                          <span className="text-sm font-bold text-green-800">ج.م</span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </>
            )}
            <div className="mb-4">
              <h3 className="mb-2 font-bold">ضيف أي حاجة تانية بالاسم والسعر اللي تحدده</h3>
              <div className="space-y-2">
                {customExtras.map((c, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input value={c.name} onChange={(e) => setCustomExtras(customExtras.map((x, i) => i === idx ? { ...x, name: e.target.value } : x))}
                      placeholder="اسم الحاجة، مثال: صوص زيادة" className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 outline-none focus:border-amber-500" />
                    <input type="number" min="0" step="0.5" dir="ltr" value={c.price} onChange={(e) => setCustomExtras(customExtras.map((x, i) => i === idx ? { ...x, price: e.target.value } : x))}
                      placeholder="السعر" className="w-24 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-left font-extrabold outline-none focus:border-amber-500" />
                    <span className="text-sm font-bold">ج.م</span>
                    <button aria-label="شيل" onClick={() => setCustomExtras(customExtras.filter((_, i) => i !== idx))} className="text-red-600"><Trash2 size={16} /></button>
                  </div>
                ))}
              </div>
              <button onClick={() => setCustomExtras([...customExtras, { name: "", price: "" }])} className="mt-2 rounded-full bg-amber-100 px-4 py-2 text-sm font-extrabold text-amber-900">+ ضيف حاجة</button>
            </div>
            <div className="flex gap-2">
              <button onClick={addToCart} className="flex-1 rounded-2xl bg-amber-500 py-3 font-extrabold text-stone-950">ضيف للسلة</button>
              <button onClick={() => setCustomizing(null)} className="flex-1 rounded-2xl bg-stone-100 py-3 font-bold">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
