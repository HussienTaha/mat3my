import { useCallback, useEffect, useState } from "react";
import { Boxes, ChevronLeft, ChevronRight, TriangleAlert } from "lucide-react";
import { api, apiErrorMessage } from "../../api/client";
import { EmptyState, PageSpinner, Toasts, type ToastData } from "../../components/ui/feedback";
import { egp, type Ingredient } from "../../types/menu";

const unitLabels: Record<string, string> = { gram: "جرام", ml: "مللي", piece: "قطعة" };
const inputClass = "rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 outline-none transition focus:border-amber-500 focus:bg-white";

export default function InventoryPage() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [amounts, setAmounts] = useState<Record<number, string>>({});
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const toast = useCallback((kind: ToastData["kind"], message: string) => {
    setToasts((prev) => [...prev.slice(-2), { id: Date.now() + Math.random(), kind, message }]);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/inventory", { params: { page } });
      setIngredients(res.data.data);
      setTotalPages(res.data.pagination.totalPages);
    } catch (err) { toast("error", apiErrorMessage(err)); }
    finally { setLoading(false); }
  }, [page, toast]);

  useEffect(() => { load(); }, [load]);

  async function adjust(ingredient: Ingredient, sign: 1 | -1, reason: "RECEIVE" | "WASTE") {
    const qty = Math.round(Number(amounts[ingredient.id]) || 0);
    if (qty <= 0) { toast("error", "اكتب الكمية الأول"); return; }
    try {
      await api.post(`/inventory/${ingredient.id}/adjust`, { deltaQty: sign * qty, reason });
      toast("success", reason === "RECEIVE" ? "الكمية اتضافت للمخزون" : "الهالك اتسجل");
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

  return (
    <div className="space-y-8">
      <Toasts toasts={toasts} dismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
      <header>
        <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight text-stone-900">
          <Boxes className="text-amber-600" /> المخزون
        </h1>
        <p className="mt-1 text-stone-500">كميات المكونات، الاستلام، الهالك، وتنبيه قرب النفاد.</p>
      </header>

      {low.length > 0 && (
        <p className="flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 font-bold text-red-700">
          <TriangleAlert size={18} /> قرب يخلص: {low.map((i) => i.name).join("، ")}
        </p>
      )}

      {ingredients.length === 0 ? (
        <EmptyState message="مفيش مكونات لسه، ضيفها من صفحة المنيو." />
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {ingredients.map((ingredient) => {
            const isLow = (ingredient.minQty ?? 0) > 0 && (ingredient.stockQty ?? 0) <= (ingredient.minQty ?? 0);
            return (
              <article key={ingredient.id} className={`rounded-3xl bg-white p-5 shadow-sm ring-2 ${isLow ? "ring-red-300" : "ring-stone-100"}`}>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-stone-900">{ingredient.name}</h2>
                  <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${isLow ? "bg-red-100 text-red-700" : "bg-green-100 text-green-800"}`}>
                    {ingredient.stockQty ?? 0} {unitLabels[ingredient.unit ?? "piece"]}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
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
                  <input type="number" min="1" dir="ltr" placeholder="الكمية" aria-label="الكمية"
                    value={amounts[ingredient.id] ?? ""}
                    onChange={(e) => setAmounts({ ...amounts, [ingredient.id]: e.target.value })}
                    className={`${inputClass} w-28 text-left`} />
                  <button onClick={() => adjust(ingredient, 1, "RECEIVE")}
                    className="flex-1 rounded-xl bg-amber-500 py-2 font-bold text-stone-950 transition hover:bg-amber-400">استلام</button>
                  <button onClick={() => adjust(ingredient, -1, "WASTE")}
                    className="flex-1 rounded-xl bg-red-50 py-2 font-bold text-red-600 transition hover:bg-red-100">هالك</button>
                </div>
              </article>
            );
          })}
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
