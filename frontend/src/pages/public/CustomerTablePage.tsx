import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, Loader2, Minus, Plus, ShoppingBasket, Trash2, UtensilsCrossed, X } from "lucide-react";
import { apiErrorMessage } from "../../api/client";
import { ordersService, type CartLineInput } from "../../services/orders.service";
import { egp, type Category, type MenuItem } from "../../types/menu";

interface CartLine extends CartLineInput {
  key: string;
  name: string;
  unitPriceCents: number;
  removedNames: string[];
  extraNames: string[];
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
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) { setState("error"); return; }
    ordersService.publicMenu(token)
      .then((data) => {
        setTable(data.table); setCategories(data.categories); setItems(data.items); setState("ok");
      })
      .catch(() => setState("error"));
  }, [token]);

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
      const order = await ordersService.createTableOrder(token, cart.map(({ key, name, unitPriceCents, removedNames, extraNames, ...line }) => line));
      setSentOrderId(order.id);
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
          <h1 className="text-xl font-extrabold text-stone-900">الكود ده مش شغال</h1>
          <p className="mt-2 text-stone-500">اطلب من الويتر يساعدك، أو امسح الكود اللي على الترابيزة تاني.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-stone-100 pb-36">
      <header className="bg-stone-950 px-4 py-6 text-center text-stone-50">
        <p className="text-sm text-amber-400">مطعمي</p>
        <h1 className="mt-1 text-2xl font-extrabold">ترابيزة {table.number}</h1>
        <p className="mt-1 text-sm text-stone-400">
          {table.sessionOpen ? "اختار أكلك وعدّل المكونات براحتك" : "استنى الويتر يفتح جلستك عشان تقدر تطلب"}
        </p>
      </header>

      {sentOrderId && (
        <div className="mx-auto mt-4 flex max-w-2xl items-center gap-2 rounded-2xl bg-green-600 px-4 py-3 font-bold text-white">
          <CheckCircle2 size={20} /> الأوردر رقم {sentOrderId} وصل المطبخ، بالهنا والشفا
        </div>
      )}
      {error && (
        <div className="mx-auto mt-4 max-w-2xl rounded-2xl bg-red-600 px-4 py-3 font-bold text-white">{error}</div>
      )}

      <div className="mx-auto max-w-2xl space-y-8 px-4 py-6">
        {categories.map((cat) => {
          const catItems = items.filter((i) => i.categoryId === cat.id);
          if (catItems.length === 0) return null;
          return (
            <section key={cat.id}>
              <h2 className="mb-3 text-xl font-extrabold text-stone-900">{cat.name}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {catItems.map((item) => (
                  <article key={item.id} className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-stone-100">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} className="h-36 w-full object-cover" loading="lazy" />
                    ) : (
                      <div className="flex h-24 items-center justify-center bg-gradient-to-br from-amber-100 via-orange-50 to-stone-100">
                        <UtensilsCrossed size={30} className="text-amber-500/70" />
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-extrabold text-stone-900">{item.name}</h3>
                        <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 font-extrabold text-amber-800">{egp(item.priceCents)}</span>
                      </div>
                      {item.description && <p className="mt-1 text-sm text-stone-500">{item.description}</p>}
                      <button onClick={() => openCustomize(item)} disabled={!table.sessionOpen}
                        className="mt-4 w-full rounded-xl bg-stone-950 py-2.5 font-bold text-white transition enabled:hover:bg-stone-800 enabled:active:scale-[0.99] disabled:opacity-40">
                        ضيف وعدّل المكونات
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
        <div className="fixed inset-x-0 bottom-0 bg-white/95 p-4 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] backdrop-blur">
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
            <button onClick={sendOrder} disabled={sending}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 py-3.5 text-lg font-extrabold text-stone-950 transition hover:bg-amber-400 disabled:opacity-50">
              <ShoppingBasket size={20} />
              {sending ? "بيتبعت للمطبخ..." : `ابعت الأوردر · ${egp(totalCents)}`}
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
                <h3 className="mb-2 font-bold text-stone-800">شيل اللي مش عاوزه</h3>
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
                <h3 className="mb-2 font-bold text-stone-800">زوّد إضافات</h3>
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
            <label htmlFor="item-note" className="mb-1.5 block text-sm font-semibold text-stone-700">ملحوظة للمطبخ</label>
            <input id="item-note" value={note} onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: مستوي كويس، من غير شطة"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 outline-none focus:border-amber-500 focus:bg-white" />
            <button onClick={addToCart}
              className="mt-5 w-full rounded-2xl bg-amber-500 py-3 font-extrabold text-stone-950 transition hover:bg-amber-400">
              ضيف للسلة
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
