import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Archive, Plus } from "lucide-react";
import { apiErrorMessage } from "../../api/client";
import { EmptyState, ErrorAlert, PageSpinner } from "../../components/ui/feedback";
import { menuService } from "../../services/menu.service";
import { egp, type Category, type Ingredient, type MenuItem } from "../../types/menu";

const inputClass = "w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 outline-none focus:border-amber-500";

export default function MenuPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [catName, setCatName] = useState("");
  const [ingName, setIngName] = useState("");
  const [itemForm, setItemForm] = useState({ categoryId: 0, name: "", price: "", description: "" });
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [links, setLinks] = useState<Record<number, { isDefault: boolean; extraPrice: string }>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, menuItems, ings] = await Promise.all([
        menuService.listCategories(), menuService.listItems(), menuService.listIngredients(),
      ]);
      setCategories(cats);
      setItems(menuItems);
      setIngredients(ings);
      if (!itemForm.categoryId && cats[0]) {
        setItemForm((f) => ({ ...f, categoryId: cats[0].id }));
      }
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setLoading(false); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  async function addCategory(e: FormEvent) {
    e.preventDefault();
    try { await menuService.createCategory(catName); setCatName(""); await load(); }
    catch (err) { setError(apiErrorMessage(err)); }
  }
  async function addIngredient(e: FormEvent) {
    e.preventDefault();
    try { await menuService.createIngredient(ingName); setIngName(""); await load(); }
    catch (err) { setError(apiErrorMessage(err)); }
  }
  async function addItem(e: FormEvent) {
    e.preventDefault();
    try {
      await menuService.createItem({
        categoryId: itemForm.categoryId, name: itemForm.name,
        description: itemForm.description || undefined,
        priceCents: Math.round(parseFloat(itemForm.price) * 100),
      });
      setItemForm({ ...itemForm, name: "", price: "", description: "" });
      await load();
    } catch (err) { setError(apiErrorMessage(err)); }
  }
  async function toggleAvailable(item: MenuItem) {
    try { await menuService.setAvailable(item.id, !item.isAvailable); await load(); }
    catch (err) { setError(apiErrorMessage(err)); }
  }
  async function archiveItem(item: MenuItem) {
    try { await menuService.archiveItem(item.id); await load(); }
    catch (err) { setError(apiErrorMessage(err)); }
  }
  function openIngredients(item: MenuItem) {
    setEditing(item);
    const initial: Record<number, { isDefault: boolean; extraPrice: string }> = {};
    for (const link of item.ingredients) {
      initial[link.ingredientId] = { isDefault: link.isDefault, extraPrice: String(link.extraPriceCents / 100) };
    }
    setLinks(initial);
  }
  async function saveIngredients() {
    if (!editing) return;
    try {
      await menuService.setItemIngredients(editing.id,
        Object.entries(links).map(([ingredientId, v]) => ({
          ingredientId: Number(ingredientId), isDefault: v.isDefault, isRemovable: true,
          extraPriceCents: v.isDefault ? 0 : Math.round(parseFloat(v.extraPrice || "0") * 100),
        })));
      setEditing(null);
      await load();
    } catch (err) { setError(apiErrorMessage(err)); }
  }

  if (loading) return <PageSpinner />;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-stone-900">المنيو</h1>
      <ErrorAlert message={error} />

      <section className="grid gap-4 md:grid-cols-2">
        <form onSubmit={addCategory} className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-bold">تصنيف جديد</h2>
          <div className="flex gap-2">
            <input required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="مثال: برجر" className={inputClass} />
            <button className="shrink-0 rounded-xl bg-amber-500 px-4 font-bold text-stone-950"><Plus size={18} /></button>
          </div>
          {categories.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {categories.map((c) => (
                <li key={c.id} className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-900">{c.name}</li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-stone-500">مفيش تصنيفات لسه</p>}
        </form>
        <form onSubmit={addIngredient} className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-bold">مكون جديد</h2>
          <div className="flex gap-2">
            <input required value={ingName} onChange={(e) => setIngName(e.target.value)} placeholder="مثال: جبنة إضافية" className={inputClass} />
            <button className="shrink-0 rounded-xl bg-amber-500 px-4 font-bold text-stone-950"><Plus size={18} /></button>
          </div>
          {ingredients.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {ingredients.map((g) => (
                <li key={g.id} className="rounded-full bg-stone-100 px-3 py-1 text-sm font-medium text-stone-700">{g.name}</li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-stone-500">مفيش مكونات لسه</p>}
        </form>
      </section>

      <form onSubmit={addItem} className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">صنف جديد</h2>
        <input required placeholder="اسم الصنف" value={itemForm.name}
          onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} className={inputClass} />
        <select value={itemForm.categoryId}
          onChange={(e) => setItemForm({ ...itemForm, categoryId: Number(e.target.value) })} className={inputClass}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input required type="number" min="0" step="0.01" placeholder="السعر بالجنيه" dir="ltr"
          value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
          className={`${inputClass} text-left`} />
        <input placeholder="وصف اختياري" value={itemForm.description}
          onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} className={inputClass} />
        <button className="rounded-xl bg-stone-950 py-2.5 font-bold text-white sm:col-span-2">إضافة الصنف</button>
      </form>

      <section className="space-y-6">
        {categories.map((cat) => (
          <div key={cat.id}>
            <h2 className="mb-3 text-lg font-bold text-stone-900">{cat.name}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.filter((i) => i.categoryId === cat.id).map((item) => (
                <article key={item.id} className="rounded-2xl bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-stone-900">{item.name}</h3>
                      {item.description && <p className="text-sm text-stone-500">{item.description}</p>}
                    </div>
                    <span className="shrink-0 font-bold text-amber-600">{egp(item.priceCents)}</span>
                  </div>
                  {item.ingredients.length > 0 && (
                    <p className="mt-2 text-xs leading-5 text-stone-500">
                      {item.ingredients.map((l) => l.isDefault
                        ? l.ingredient.name
                        : `+ ${l.ingredient.name} (${egp(l.extraPriceCents)})`).join(" · ")}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button onClick={() => toggleAvailable(item)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold ${item.isAvailable ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"}`}>
                      {item.isAvailable ? "متاح" : "غير متاح"}
                    </button>
                    <button onClick={() => openIngredients(item)}
                      className="rounded-full bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-200">
                      المكونات
                    </button>
                    <button onClick={() => archiveItem(item)} title="أرشفة"
                      className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700">
                      <Archive size={16} />
                    </button>
                  </div>
                </article>
              ))}
              {items.filter((i) => i.categoryId === cat.id).length === 0 && (
                <p className="text-sm text-stone-400">مفيش أصناف في التصنيف ده لسه.</p>
              )}
            </div>
          </div>
        ))}
        {categories.length === 0 && (
          <EmptyState message="ابدأ بإضافة أول تصنيف، وبعدين الأصناف والمكونات." />
        )}
      </section>

      {editing && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6">
            <h2 className="mb-1 text-lg font-bold">مكونات {editing.name}</h2>
            <p className="mb-4 text-sm text-stone-500">علّم على المكون، وحدد: افتراضي يقدر العميل يشيله، ولا إضافة مدفوعة يقدر يزودها.</p>
            <div className="space-y-2">
              {ingredients.map((g) => {
                const link = links[g.id];
                return (
                  <div key={g.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-stone-50 p-3">
                    <label className="flex min-w-28 flex-1 items-center gap-2 font-medium">
                      <input type="checkbox" checked={!!link}
                        onChange={(e) => setLinks((prev) => {
                          const next = { ...prev };
                          if (e.target.checked) next[g.id] = { isDefault: true, extraPrice: "0" };
                          else delete next[g.id];
                          return next;
                        })} />
                      {g.name}
                    </label>
                    {link && (
                      <>
                        <select value={link.isDefault ? "default" : "extra"}
                          onChange={(e) => setLinks({ ...links, [g.id]: { ...link, isDefault: e.target.value === "default" } })}
                          className="rounded-lg border border-stone-300 px-2 py-1.5 text-sm">
                          <option value="default">افتراضي قابل للإزالة</option>
                          <option value="extra">إضافة مدفوعة</option>
                        </select>
                        {!link.isDefault && (
                          <input type="number" min="0" step="0.01" dir="ltr" value={link.extraPrice}
                            onChange={(e) => setLinks({ ...links, [g.id]: { ...link, extraPrice: e.target.value } })}
                            className="w-24 rounded-lg border border-stone-300 px-2 py-1.5 text-left text-sm" aria-label="سعر الإضافة" />
                        )}
                      </>
                    )}
                  </div>
                );
              })}
              {ingredients.length === 0 && <p className="text-sm text-stone-500">ضيف مكونات الأول من فوق.</p>}
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={saveIngredients} className="flex-1 rounded-xl bg-amber-500 py-2.5 font-bold text-stone-950">حفظ</button>
              <button onClick={() => setEditing(null)} className="flex-1 rounded-xl bg-stone-100 py-2.5 font-bold text-stone-700">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
