import { useCallback, useEffect, useState } from "react";
import { Boxes, ChevronLeft, ChevronRight, History, Plus, Search, TriangleAlert } from "lucide-react";
import { api, apiErrorMessage } from "../../api/client";
import { EmptyState, PageSpinner, Toasts, type ToastData } from "../../components/ui/feedback";
import { egp, type Ingredient, type MenuItem } from "../../types/menu";

const unitLabels: Record<string, string> = { gram: "جرام", ml: "مللي", piece: "قطعة" };
const inputClass = "rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 outline-none transition focus:border-amber-500 focus:bg-white";

export default function InventoryPage() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [amounts, setAmounts] = useState<Record<number, string>>({});
  const [search, setSearch] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [newName, setNewName] = useState("");
  const [newUnit, setNewUnit] = useState("piece");
  const [newQty, setNewQty] = useState("");
  const [items, setItems] = useState<MenuItem[]>([]);
  const [openLinks, setOpenLinks] = useState<number | null>(null);
  const [linkQty, setLinkQty] = useState<Record<string, string>>({});
  const [movements, setMovements] = useState<{ id: number; ingredientId: number; deltaQty: number; reason: string; orderId: number | null; createdAt: string }[]>([]);
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const toast = useCallback((kind: ToastData["kind"], message: string) => {
    setToasts((prev) => [...prev.slice(-2), { id: Date.now() + Math.random(), kind, message }]);
  }, []);

  const load = useCallback(async () => {
    try {
      const [res, moves, menuItems] = await Promise.all([
        api.get("/inventory", { params: { page, search: search || undefined } }),
        api.get("/inventory/movements", { params: { page: 1, limit: 10 } }),
        api.get("/menu/items", { params: { page: 1, limit: 50 } }),
      ]);
      setIngredients(res.data.data);
      setTotalPages(res.data.pagination.totalPages);
      setMovements(moves.data.data);
      setItems(menuItems.data.data);
    } catch (err) { toast("error", apiErrorMessage(err)); }
    finally { setLoading(false); }
  }, [page, search, toast]);

  useEffect(() => { load(); }, [load]);

  async function adjust(ingredient: Ingredient, sign: 1 | -1, reason: "RECEIVE" | "WASTE") {
    const raw = Number(amounts[ingredient.id]) || 0;
    const qty = ingredient.unit === "piece" ? Math.round(raw) : Math.round(raw * 1000);
    if (qty <= 0) { toast("error", "اكتب الكمية الأول"); return; }
    if (qty > 1000000) { toast("error", "الكمية كبيرة أوي، أقصى حاجة مليون"); return; }
    try {
      await api.post(`/inventory/${ingredient.id}/adjust`, { deltaQty: sign * qty, reason });
      setAmounts({ ...amounts, [ingredient.id]: "" });
      toast("success", reason === "RECEIVE" ? "الكمية اتضافت للمخزون" : "الهالك اتسجل");
      await load();
    } catch (err) { toast("error", apiErrorMessage(err)); }
  }

  async function addIngredient() {
    if (newName.trim().length < 2) { toast("error", "اكتب اسم المكون"); return; }
    try {
      const created = (await api.post("/menu/ingredients", { name: newName.trim() })).data.data;
      await api.patch(`/inventory/${created.id}`, { unit: newUnit });
      const qty = newUnit === "piece" ? Math.round(Number(newQty) || 0) : Math.round((Number(newQty) || 0) * 1000);
      if (qty > 0) await api.post(`/inventory/${created.id}/adjust`, { deltaQty: qty, reason: "RECEIVE" });
      setNewName(""); setNewQty("");
      toast("success", "المكون اتضاف للمخزون");
      await load();
    } catch (err) { toast("error", apiErrorMessage(err)); }
  }

  async function toggleLink(ingredient: Ingredient, item: MenuItem, checked: boolean, qtyOverride?: number) {
    const qty = qtyOverride ?? Math.max(1, Math.round(Number(linkQty[`${ingredient.id}-${item.id}`]) || 1));
    const existing = item.ingredients.map((l) => ({
      ingredientId: l.ingredientId, isDefault: l.isDefault, isRemovable: l.isRemovable,
      extraPriceCents: l.extraPriceCents, recipeQty: l.recipeQty ?? 1,
    })).filter((l) => l.ingredientId !== ingredient.id);
    if (checked) existing.push({ ingredientId: ingredient.id, isDefault: true, isRemovable: true, extraPriceCents: 0, recipeQty: qty });
    try {
      await api.put(`/menu/items/${item.id}/ingredients`, { ingredients: existing });
      toast("success", checked ? `اتربط بـ${item.name}` : `اتفك من ${item.name}`);
      await load();
    } catch (err) { toast("error", apiErrorMessage(err)); }
  }

  async function saveSettings(ingredient: Ingredient, patch: Record<string, unknown>) {
    try {
      await api.patch(`/inventory/${ingredient.id}`, patch);
      toast("success", "اتحفظ");
      await load();
    } catch (err) { toast("error", apiErrorMessage(err)); }
  }

  if (loading) return <PageSpinner />;
  const low = ingredients.filter((i) => (i.stockQty ?? 0) <= (i.minQty ?? 0) && (i.minQty ?? 0) > 0);
  const visible = lowOnly ? ingredients.filter((i) => (i.stockQty ?? 0) <= Math.max(i.minQty ?? 0, 0)) : ingredients;
  const stockValue = ingredients.reduce((sum, i) => sum + (i.stockQty ?? 0) * (i.costCents ?? 0), 0);

  return (
    <div className="space-y-8">
      <Toasts toasts={toasts} dismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl tracking-tight text-stone-900">
          <Boxes className="text-amber-600" /> المخزون
        </h1>
        <p className="mt-1 text-stone-500">كميات المكونات، الاستلام، الهالك، وتنبيه قرب النفاد.</p>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-100">
          <p className="text-sm font-bold text-stone-500">مكونات في الصفحة</p>
          <p className="mt-1 text-xl font-extrabold text-stone-900">{ingredients.length}</p>
        </div>
        <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-100">
          <p className="text-sm font-bold text-stone-500">قرب يخلص</p>
          <p className="mt-1 text-xl font-extrabold text-red-600">{low.length}</p>
        </div>
        <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-100">
          <p className="text-sm font-bold text-stone-500">قيمة مخزون الصفحة</p>
          <p className="mt-1 text-xl font-extrabold text-stone-900">{egp(stockValue)}</p>
        </div>
        <label className="flex items-center gap-2 rounded-3xl bg-white px-4 shadow-sm ring-1 ring-stone-100">
          <Search size={18} className="shrink-0 text-amber-600" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="دور على مكون" className="w-full bg-transparent py-4 font-bold text-stone-900 outline-none" />
        </label>
      </section>
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
        <h2 className="font-extrabold text-stone-900">إضافة مكون للمخزون</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="اسم المكون، زي لحمة"
            className={`${inputClass} min-w-44 flex-1`} />
          <select value={newUnit} onChange={(e) => setNewUnit(e.target.value)} aria-label="الوحدة" className={inputClass}>
            <option value="gram">جرام</option>
            <option value="ml">مللي</option>
            <option value="piece">قطعة</option>
          </select>
          <input type="number" min="0" step="0.01" dir="ltr" value={newQty} onChange={(e) => setNewQty(e.target.value)}
            placeholder={newUnit === "gram" ? "الكمية بالكيلو" : newUnit === "ml" ? "الكمية باللتر" : "الكمية الأولية"} aria-label="الكمية الأولية" className={`${inputClass} w-36 text-left`} />
          <button onClick={addIngredient}
            className="flex items-center gap-1 rounded-xl bg-stone-950 px-5 py-2 font-bold text-white transition hover:bg-stone-800">
            <Plus size={17} /> ضيف
          </button>
        </div>
      </section>

      <button onClick={() => setLowOnly(!lowOnly)}
        className={`rounded-full px-4 py-2 text-sm font-bold transition ${lowOnly ? "bg-red-600 text-white" : "bg-white text-stone-700 shadow-sm ring-1 ring-stone-100"}`}>
        اللي قرب يخلص بس
      </button>
      {low.length > 0 && (
        <p className="flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 font-bold text-red-700">
          <TriangleAlert size={18} /> قرب يخلص: {low.map((i) => i.name).join("، ")}
        </p>
      )}

      {ingredients.length === 0 ? (
        <EmptyState message="مفيش مكونات لسه، ضيف أول مكون من الفورم اللي فوق." />
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {visible.map((ingredient) => {
            const isLow = (ingredient.minQty ?? 0) > 0 && (ingredient.stockQty ?? 0) <= (ingredient.minQty ?? 0);
            return (
              <article key={ingredient.id} className={`rounded-3xl bg-white p-5 shadow-sm ring-2 ${isLow ? "ring-red-300" : "ring-stone-100"}`}>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-stone-900">{ingredient.name}</h2>
                  <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${isLow ? "bg-red-100 text-red-700" : "bg-green-100 text-green-800"}`}>
                    {ingredient.unit === "gram"
                      ? `${((ingredient.stockQty ?? 0) / 1000).toFixed(2)} كيلو`
                      : ingredient.unit === "ml"
                        ? `${((ingredient.stockQty ?? 0) / 1000).toFixed(2)} لتر`
                        : `${ingredient.stockQty ?? 0} قطعة`}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 text-sm">
                  <label>
                    <span className="mb-1 block font-semibold text-stone-600">الوحدة</span>
                    <select value={ingredient.unit ?? "piece"} className={`${inputClass} w-full`}
                      onChange={(e) => saveSettings(ingredient, { unit: e.target.value })}>
                      <option value="gram">جرام</option>
                      <option value="ml">مللي</option>
                      <option value="piece">قطعة</option>
                    </select>
                  </label>
                  <label>
                    <span className="mb-1 block font-semibold text-stone-600">حد التنبيه</span>
                    <input type="number" min="0" dir="ltr" defaultValue={ingredient.minQty ?? 0} className={`${inputClass} w-full text-left`}
                      onBlur={(e) => saveSettings(ingredient, { minQty: Math.max(0, Math.round(Number(e.target.value) || 0)) })} />
                  </label>
                  <label>
                    <span className="mb-1 block font-semibold text-stone-600">تكلفة الوحدة ج.م</span>
                    <input type="number" min="0" step="0.01" dir="ltr" defaultValue={((ingredient.costCents ?? 0) / 100).toFixed(2)} className={`${inputClass} w-full text-left`}
                      onBlur={(e) => saveSettings(ingredient, { costCents: Math.round(Number(e.target.value) * 100) })} />
                  </label>
                </div>
                <p className="mt-2 text-sm text-stone-500">قيمة المخزون: {egp((ingredient.stockQty ?? 0) * (ingredient.costCents ?? 0))}</p>
                <div className="mt-4 flex gap-2">
                  <input type="number" min="0" step="0.01" dir="ltr"
                    placeholder={ingredient.unit === "gram" ? "بالكيلو" : ingredient.unit === "ml" ? "باللتر" : "الكمية"}
                    aria-label="الكمية"
                    value={amounts[ingredient.id] ?? ""}
                    onChange={(e) => setAmounts({ ...amounts, [ingredient.id]: e.target.value })}
                    className={`${inputClass} w-28 text-left`} />
                  <button onClick={() => adjust(ingredient, 1, "RECEIVE")}
                    className="flex-1 rounded-xl bg-amber-500 py-2 font-bold text-stone-950 transition hover:bg-amber-400">استلام</button>
                  <button onClick={() => adjust(ingredient, -1, "WASTE")}
                    className="flex-1 rounded-xl bg-red-50 py-2 font-bold text-red-600 transition hover:bg-red-100">هالك</button>
                </div>
                <button onClick={() => setOpenLinks(openLinks === ingredient.id ? null : ingredient.id)}
                  className="mt-3 w-full rounded-xl bg-stone-100 py-2 text-sm font-bold text-stone-700 transition hover:bg-amber-100">
                  مربوط بأنهي أصناف؟ ({items.filter((i) => i.ingredients.some((l) => l.ingredientId === ingredient.id)).length})
                </button>
                {openLinks === ingredient.id && (
                  <div className="mt-2 space-y-1.5">
                    {items.map((item) => {
                      const link = item.ingredients.find((l) => l.ingredientId === ingredient.id);
                      return (
                        <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2 text-sm">
                          <label className="flex items-center gap-2 font-bold text-stone-800">
                            <input type="checkbox" checked={Boolean(link)}
                              onChange={(e) => toggleLink(ingredient, item, e.target.checked)}
                              className="h-4 w-4 accent-amber-500" />
                            {item.name}
                          </label>
                          {link ? (
                            <span className="flex items-center gap-1 text-stone-500">
                              بيستهلك
                              <input type="number" min="0" dir="ltr" defaultValue={link.recipeQty ?? 1} aria-label="كمية الوصفة"
                                onBlur={(e) => {
                                  const qty = Math.max(0, Math.round(Number(e.target.value) || 0));
                                  if (qty !== (link.recipeQty ?? 1)) {
                                    toggleLink(ingredient, item, true, qty);
                                  }
                                }}
                                className="w-20 rounded-lg border border-stone-200 bg-white px-2 py-1 text-left font-bold text-stone-900" />
                              {unitLabels[ingredient.unit ?? "piece"]}
                            </span>
                          ) : (
                            <input type="number" min="1" dir="ltr" placeholder="الكمية" aria-label="كمية الوصفة"
                              value={linkQty[`${ingredient.id}-${item.id}`] ?? ""}
                              onChange={(e) => setLinkQty({ ...linkQty, [`${ingredient.id}-${item.id}`]: e.target.value })}
                              className="w-24 rounded-lg border border-stone-200 bg-white px-2 py-1 text-left" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {movements.length > 0 && (
        <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
          <h2 className="flex items-center gap-2 font-extrabold text-stone-900"><History size={18} className="text-amber-600" /> آخر حركات المخزون</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {movements.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 rounded-2xl bg-stone-50 px-3 py-2">
                <span className="font-bold text-stone-800">
                  {ingredients.find((i) => i.id === m.ingredientId)?.name ?? `مكون ${m.ingredientId}`}
                  <span className="ms-2 font-normal text-stone-500">
                    {m.reason === "ORDER" ? `أوردر #${m.orderId}` : m.reason === "RECEIVE" ? "استلام" : m.reason === "WASTE" ? "هالك" : m.reason === "CANCEL_RESTORE" ? "رجوع إلغاء" : "تعديل"}
                  </span>
                </span>
                <span className={`font-extrabold ${m.deltaQty > 0 ? "text-green-700" : "text-red-600"}`} dir="ltr">
                  {m.deltaQty > 0 ? `+${m.deltaQty}` : m.deltaQty}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {totalPages > 1 && (
        <nav className="flex items-center justify-center gap-2" aria-label="صفحات المخزون">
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
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
            className="flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold text-stone-700 shadow-sm ring-1 ring-stone-100 transition enabled:hover:bg-amber-50 disabled:opacity-40">
            التالي <ChevronLeft size={16} />
          </button>
        </nav>
      )}
    </div>
  );
}
