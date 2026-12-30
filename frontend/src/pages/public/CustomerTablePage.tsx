import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, Loader2, Minus, Plus, ShoppingBasket, Trash2, UtensilsCrossed, X } from "lucide-react";
import { api, apiErrorMessage } from "../../api/client";
import { ordersService, type CartLineInput } from "../../services/orders.service";
import { customerSocket } from "../../services/socket";
import type { Order, OrderStatus } from "../../types/order";
import { egp, type Category, type MenuItem } from "../../types/menu";
import { customerLanguages, customerStrings, type CustomerLang } from "./customerI18n";

interface CartLine extends CartLineInput {
  key: string;
  name: string;
  unitPriceCents: number;
  removedNames: string[];
  extraNames: string[];
}


const trackingSteps: { status: OrderStatus; label: string }[] = [
  { status: "NEW", label: "وصل المطبخ" },
  { status: "PREPARING", label: "بيتحضر" },
  { status: "READY", label: "جاهز" },
  { status: "SERVED", label: "وصل ترابيزتك" },
];


function popularityStars(today: number, week: number, month: number): number {
  // Each star needs a real milestone: day 5, week 20, month 50, month 100, month 200.
  let stars = 0;
  if (month >= 1) stars = 1;
  if (today >= 5 || week >= 20) stars = Math.max(stars, 2);
  if (month >= 50) stars = Math.max(stars, 3);
  if (month >= 100) stars = Math.max(stars, 4);
  if (month >= 200) stars = 5;
  // Partial progress toward next star for smooth fill
  const nextTargets = [1, 20, 50, 100, 200];
  const current = stars === 0 ? 0 : nextTargets[stars - 1];
  const next = nextTargets[stars] ?? 200;
  const base = stars === 1 ? Math.max(week, month) : month;
  const progress = stars >= 5 ? 0 : Math.min(0.9, Math.max(0, (base - current) / Math.max(1, next - current)));
  return Math.min(5, stars + progress);
}

function Stars({ value }: { value: number }) {
  return (
    <span className="relative inline-block text-lg leading-none" dir="ltr" aria-label={`${value.toFixed(1)} stars`}>
      <span className="text-stone-300">★★★★★</span>
      <span className="absolute inset-y-0 left-0 overflow-hidden text-amber-500 transition-all duration-700" style={{ width: `${(value / 5) * 100}%` }}>
        ★★★★★
      </span>
    </span>
  );
}

export default function CustomerTablePage() {
  const { token } = useParams();
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [table, setTable] = useState<{ number: number; name: string | null; sessionOpen: boolean } | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customizing, setCustomizing] = useState<MenuItem | null>(null);
  const [removed, setRemoved] = useState<number[]>([]);
  const [extras, setExtras] = useState<number[]>([]);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sentOrderId, setSentOrderId] = useState<number | null>(null);
  const [tracked, setTracked] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [sessionCode, setSessionCode] = useState(() => sessionStorage.getItem(`session-code-${token}`) ?? "");
  const [lang, setLang] = useState<CustomerLang>(() => (localStorage.getItem("customer-lang") as CustomerLang) || "ar");
  const [langOpen, setLangOpen] = useState(false);
  const s = customerStrings[lang];
  const dir = customerLanguages.find((l) => l.code === lang)?.dir ?? "rtl";
  function changeLang(next: CustomerLang) { setLang(next); localStorage.setItem("customer-lang", next); }
  const [brand, setBrand] = useState<{ name: string; logoUrl: string | null }>({ name: "مطعمي", logoUrl: null });
  useEffect(() => {
    api.get("/public/branding").then((res) => {
      setBrand({ name: res.data.data.restaurantName ?? "مطعمي", logoUrl: res.data.data.logoUrl ?? null });
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) { setState("error"); return; }
    ordersService.publicMenu(token)
      .then((data) => {
        setTable(data.table); setCategories(data.categories); setItems(data.items); setState("ok");
        ordersService.sessionOrders(token).then(setTracked).catch(() => {});
      })
      .catch(() => setState("error"));
  }, [token]);

  useEffect(() => {
    const socket = customerSocket();
    const join = () => tracked.forEach((o) => o.trackingToken && socket.emit("track-order", o.trackingToken));
    socket.on("connect", join);
    socket.on("order:updated", (order: Order) => {
      setTracked((prev) => prev.map((o) => (o.id === order.id ? order : o)));
    });
    join();
    return () => { socket.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracked.length]);

  const totalCents = useMemo(
    () => cart.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0),
    [cart],
  );

  function openCustomize(item: MenuItem) {
    setCustomizing(item); setRemoved([]); setExtras([]); setNote("");
  }

  function addToCart() {
    if (!customizing) return;
    const extraLinks = customizing.ingredients.filter((l) => extras.includes(l.ingredientId));
    const unitPriceCents = customizing.priceCents + extraLinks.reduce((s, l) => s + l.extraPriceCents, 0);
    setCart((prev) => [...prev, {
      key: `${Date.now()}-${Math.random()}`,
      menuItemId: customizing.id,
      name: customizing.name,
      quantity: 1,
      note: note || undefined,
      removedIngredientIds: removed,
      extraIngredientIds: extras,
      unitPriceCents,
      removedNames: customizing.ingredients.filter((l) => removed.includes(l.ingredientId)).map((l) => l.ingredient.name),
      extraNames: extraLinks.map((l) => l.ingredient.name),
    }]);
    setCustomizing(null);
  }

  async function sendOrder() {
    if (!token || cart.length === 0) return;
    setSending(true); setError("");
    try {
      const order = await ordersService.createTableOrder(token, cart.map(({ key, name, unitPriceCents, removedNames, extraNames, ...line }) => line), undefined, sessionCode || undefined);
      sessionStorage.setItem(`session-code-${token}`, sessionCode);
      setSentOrderId(order.id);
      setTracked((prev) => [order, ...prev]);
      setCart([]);
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setSending(false); }
  }

  if (state === "loading") {
    return <main className="flex min-h-screen items-center justify-center bg-stone-950"><Loader2 className="animate-spin text-amber-500" size={36} /></main>;
  }
  if (state === "error" || !table) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-stone-950 px-4">
        <div className="w-full max-w-sm rounded-3xl bg-white p-8 text-center">
          <h1 className="text-xl font-extrabold text-stone-900">{s.badCode}</h1>
          <p className="mt-2 text-stone-500">{s.badCodeHelp}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pb-40" dir={dir}>
      <header className="customer-hero relative rounded-b-[2.5rem] px-4 pb-8 pt-8 text-center text-stone-50 shadow-2xl"
        style={{ background: "radial-gradient(700px 380px at 50% -20%, rgba(245,158,11,0.35), transparent 60%), linear-gradient(180deg,#1c1917,#0c0a09)" }}>
        {brand.logoUrl && (
          <img src={brand.logoUrl} alt="لوجو المطعم" className="customer-logo mx-auto h-24 w-24 rounded-[1.75rem] object-cover shadow-2xl ring-2 ring-amber-400/50" />
        )}
        <div className="absolute left-4 top-4 z-40">
          <button onClick={() => setLangOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-extrabold text-stone-100 ring-1 ring-white/15 backdrop-blur transition hover:bg-white/20">
            {customerLanguages.find((l) => l.code === lang)?.label}
            <span className={`text-xs transition-transform ${langOpen ? "rotate-180" : ""}`}>▾</span>
          </button>
          {langOpen && (
            <div className="absolute left-0 top-full z-40 mt-2 w-44 overflow-hidden rounded-2xl bg-white text-stone-800 shadow-2xl ring-1 ring-stone-100">
              {customerLanguages.map((l) => (
                <button key={l.code} onClick={() => { changeLang(l.code); setLangOpen(false); }}
                  className={`block w-full px-4 py-2.5 text-start text-sm font-extrabold transition hover:bg-amber-50 ${lang === l.code ? "bg-amber-100 text-amber-900" : ""}`}>
                  {l.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <p className="mt-3 text-sm font-bold tracking-wide text-amber-400">{brand.name}</p>
        <h1 className="mt-1 text-3xl font-extrabold">{s.table} {table.number}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-stone-300">
          {table.sessionOpen ? s.choose : s.wait}
        </p>
      </header>

      <nav className="sticky top-0 z-30 mt-4 px-4">
        <div className="cat-slider mx-auto flex max-w-2xl gap-2 overflow-x-auto rounded-full bg-white/90 p-1.5 shadow-lg ring-1 ring-stone-100 backdrop-blur">
          {categories.map((cat) => (
            <a key={cat.id} href={`#cat-${cat.id}`}
              className="cat-chip shrink-0 rounded-full bg-stone-100 px-5 py-2.5 text-sm font-extrabold text-stone-700 hover:bg-gradient-to-l hover:from-amber-400 hover:to-amber-500 hover:text-stone-950 hover:shadow-lg hover:shadow-amber-500/30">
              {cat.name}
            </a>
          ))}
        </div>
      </nav>

      {sentOrderId && (
        <div className="mx-auto mt-4 flex max-w-2xl items-center gap-2 rounded-2xl bg-green-600 px-4 py-3 font-bold text-white">
          <CheckCircle2 size={20} /> {s.orderWord} {sentOrderId} {s.sent}
        </div>
      )}
      {tracked.map((order) => {
        const stepIndex = trackingSteps.findIndex((s) => s.status === order.status);
        return (
          <section key={order.id} className="mx-auto mt-4 max-w-2xl rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
            <h2 className="font-extrabold text-stone-900">{s.tracking} #{order.id}</h2>
            <ul className="mt-2 space-y-1 text-sm text-stone-600">
              {order.items.map((item) => (
                <li key={item.id}>
                  {item.nameSnapshot} × {item.quantity}
                  {item.modifiers.length > 0 && (
                    <span className="text-stone-500"> ({item.modifiers.map((m) => m.kind === "REMOVED" ? `من غير ${m.nameSnapshot}` : `+ ${m.nameSnapshot}`).join("، ")})</span>
                  )}
                </li>
              ))}
            </ul>
            {order.status === "CANCELLED" ? (
              <p className="mt-2 font-bold text-red-600">{s.cancelled}{order.cancelReason ? `: ${order.cancelReason}` : ""}</p>
            ) : order.status === "SERVED" || order.status === "COMPLETED" ? (
              <p className="mt-2 text-lg font-extrabold text-green-700">{s.enjoy}</p>
            ) : (
              <ol className="mt-4 flex items-center">
                {trackingSteps.map((step, i) => { const stepLabel = [s.stepNew, s.stepPrep, s.stepReady, s.stepServed][i]; return (
                  <li key={step.status} className="flex flex-1 items-center last:flex-none">
                    <span className="flex flex-col items-center gap-1">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold ${i <= stepIndex ? "bg-amber-500 text-stone-950" : "bg-stone-100 text-stone-400"}`}>{i + 1}</span>
                      <span className={`whitespace-nowrap text-[11px] font-bold ${i <= stepIndex ? "text-stone-900" : "text-stone-400"}`}>{stepLabel}</span>
                    </span>
                    {i < trackingSteps.length - 1 && <span className={`mx-1 mb-5 h-1 flex-1 rounded ${i < stepIndex ? "bg-amber-500" : "bg-stone-100"}`} />}
                  </li>
                ); })}
              </ol>
            )}
          </section>
        );
      })}
      {error && (
        <div className="mx-auto mt-4 max-w-2xl rounded-2xl bg-red-600 px-4 py-3 font-bold text-white">{error}</div>
      )}

      <div className="mx-auto max-w-2xl space-y-8 px-4 py-6">
        {categories.map((cat) => {
          const catItems = items.filter((i) => i.categoryId === cat.id);
          if (catItems.length === 0) return null;
          return (
            <section key={cat.id} id={`cat-${cat.id}`} className="scroll-mt-24">
              <h2 className="mb-3 flex items-center gap-2 text-2xl font-extrabold text-stone-900">
                <span className="h-6 w-1.5 rounded-full bg-amber-500" /> {cat.name}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {catItems.map((item) => (
                  <article key={item.id} className="customer-card overflow-hidden rounded-[1.75rem] bg-white shadow-md ring-1 ring-stone-100 transition hover:-translate-y-0.5 hover:shadow-xl">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} className="h-44 w-full object-cover" loading="lazy" />
                    ) : (
                      <div className="flex h-32 items-center justify-center" style={{ background: "radial-gradient(300px 160px at 50% 0%, rgba(245,158,11,0.35), transparent 65%), linear-gradient(135deg,#292524,#0c0a09)" }}>
                        <UtensilsCrossed size={38} className="text-amber-400" />
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-extrabold text-stone-900">{item.name}</h3>
                        <span className="price-shine shrink-0 rounded-full bg-gradient-to-l from-amber-400 to-amber-500 px-3 py-1 font-extrabold text-stone-950 shadow">{egp(item.priceCents)}</span>
                      </div>
                      {item.description && <p className="mt-1 text-sm text-stone-500">{item.description}</p>}
                      {(item.orderedThisMonth ?? 0) > 0 && (
                        <div className="mt-2 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Stars value={popularityStars(item.orderedToday ?? 0, item.orderedThisWeek ?? 0, item.orderedThisMonth ?? 0)} />
                            {item.isBestSeller && (
                              <span className="price-shine rounded-full bg-gradient-to-l from-amber-400 to-amber-600 px-3 py-1 text-xs font-extrabold text-stone-950 shadow">
                                ★ {s.bestSeller}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-stone-500">
                            {s.today} {item.orderedToday ?? 0}× · {s.week} {item.orderedThisWeek ?? 0}× · {s.month} {item.orderedThisMonth ?? 0}×
                          </p>
                        </div>
                      )}
                          {(item.orderedThisMonth ?? 0) > 0 && (
                            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">
                              {item.orderedThisMonth}× {s.orderedMonth}
                            </span>
                          )}
                        </div>
                      )}
                      <button onClick={() => openCustomize(item)} disabled={!table.sessionOpen}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-950 py-3 font-extrabold text-white shadow-lg transition enabled:hover:bg-stone-800 enabled:active:scale-[0.98] disabled:opacity-40">
                        <Plus size={18} /> {s.addCustomize}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {cart.length > 0 && (
        <div className="cart-bar fixed inset-x-0 bottom-0 bg-white/95 p-4 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] backdrop-blur">
          <div className="mx-auto max-w-2xl">
            <ul className="mb-3 max-h-40 space-y-2 overflow-y-auto">
              {cart.map((line) => (
                <li key={line.key} className="flex items-center gap-2 text-sm">
                  <span className="font-bold text-stone-900">{line.name}</span>
                  <span className="text-stone-500">
                    {line.removedNames.map((n) => `من غير ${n}`).join("، ")}
                    {line.extraNames.length > 0 && ` + ${line.extraNames.join("، ")}`}
                  </span>
                  <span className="ms-auto flex items-center gap-1">
                    <button aria-label="تقليل" onClick={() => setCart(cart.map((l) => l.key === line.key ? { ...l, quantity: Math.max(1, l.quantity - 1) } : l))}
                      className="rounded-full bg-stone-100 p-1"><Minus size={14} /></button>
                    <span className="w-6 text-center font-bold">{line.quantity}</span>
                    <button aria-label="زيادة" onClick={() => setCart(cart.map((l) => l.key === line.key ? { ...l, quantity: l.quantity + 1 } : l))}
                      className="rounded-full bg-stone-100 p-1"><Plus size={14} /></button>
                    <button aria-label="حذف" onClick={() => setCart(cart.filter((l) => l.key !== line.key))}
                      className="rounded-full bg-red-50 p-1 text-red-600"><Trash2 size={14} /></button>
                  </span>
                </li>
              ))}
            </ul>
            <label className="mb-3 block">
              <span className="mb-1 block text-sm font-bold text-stone-700">{s.sessionCode}</span>
              <input value={sessionCode} inputMode="numeric" maxLength={4} placeholder="4 أرقام"
                onChange={(e) => setSessionCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                className="w-full rounded-2xl border border-stone-200 px-4 py-3 text-center text-xl font-extrabold tracking-[0.4em] outline-none focus:border-amber-500" dir="ltr" />
            </label>
            <button onClick={sendOrder} disabled={sending || sessionCode.length !== 4}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 py-3.5 text-lg font-extrabold text-stone-950 transition hover:bg-amber-400 disabled:opacity-50">
              <ShoppingBasket size={20} />
              {sending ? s.sending : `${s.sendOrder} · ${egp(totalCents)}`}
            </button>
          </div>
        </div>
      )}

      {customizing && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-stone-900">{customizing.name}</h2>
              <button onClick={() => setCustomizing(null)} aria-label="إغلاق" className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100"><X size={18} /></button>
            </div>
            <p className="mb-4 font-bold text-amber-700">{egp(customizing.priceCents)}</p>

            {customizing.ingredients.some((l) => l.isDefault) && (
              <>
                <h3 className="mb-2 font-bold text-stone-800">{s.removeTitle}</h3>
                <div className="mb-4 flex flex-wrap gap-2">
                  {customizing.ingredients.filter((l) => l.isDefault).map((l) => {
                    const off = removed.includes(l.ingredientId);
                    return (
                      <button key={l.ingredientId}
                        onClick={() => setRemoved(off ? removed.filter((id) => id !== l.ingredientId) : [...removed, l.ingredientId])}
                        className={`rounded-full px-4 py-2 text-sm font-bold transition ${off ? "bg-red-100 text-red-700 line-through" : "bg-stone-100 text-stone-700"}`}>
                        {l.ingredient.name}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {customizing.ingredients.some((l) => !l.isDefault) && (
              <>
                <h3 className="mb-2 font-bold text-stone-800">{s.extrasTitle}</h3>
                <div className="mb-4 flex flex-wrap gap-2">
                  {customizing.ingredients.filter((l) => !l.isDefault).map((l) => {
                    const on = extras.includes(l.ingredientId);
                    return (
                      <button key={l.ingredientId}
                        onClick={() => setExtras(on ? extras.filter((id) => id !== l.ingredientId) : [...extras, l.ingredientId])}
                        className={`rounded-full px-4 py-2 text-sm font-bold transition ${on ? "bg-green-600 text-white" : "bg-green-50 text-green-700"}`}>
                        + {l.ingredient.name} · {egp(l.extraPriceCents)}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            <label htmlFor="item-note" className="mb-1.5 block text-sm font-semibold text-stone-700">{s.note}</label>
            <input id="item-note" value={note} onChange={(e) => setNote(e.target.value)}
              placeholder={s.notePlaceholder}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 outline-none focus:border-amber-500 focus:bg-white" />
            <button onClick={addToCart}
              className="mt-5 w-full rounded-2xl bg-amber-500 py-3 font-extrabold text-stone-950 transition hover:bg-amber-400">
              {s.addToCart}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
