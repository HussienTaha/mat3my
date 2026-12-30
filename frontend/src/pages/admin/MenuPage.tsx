import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Archive, ArchiveRestore, ChevronLeft, ChevronRight, ImagePlus, Layers, Pencil, Plus, Salad, Trash2, UtensilsCrossed, X } from "lucide-react";
import { apiErrorMessage } from "../../api/client";
import { EmptyState, PageSpinner, Toasts, type ToastData } from "../../components/ui/feedback";
import { menuService } from "../../services/menu.service";
import { egp, type Category, type Ingredient, type MenuItem } from "../../types/menu";

const inputClass = "w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20";
const labelClass = "mb-1.5 block text-sm font-semibold text-stone-700";

export default function MenuPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const toast = useCallback((kind: ToastData["kind"], message: string) => {
    setToasts((prev) => [...prev.slice(-2), { id: Date.now() + Math.random(), kind, message }]);
  }, []);
  const setError = useCallback((message: string) => { if (message) toast("error", message); }, [toast]);
  const [catName, setCatName] = useState("");
  const [ingName, setIngName] = useState("");
  const [itemForm, setItemForm] = useState({ categoryId: 0, name: "", price: "", description: "" });
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editForm, setEditForm] = useState({ categoryId: 0, name: "", price: "", description: "", en: "", ru: "", de: "", it: "" });
  const [links, setLinks] = useState<Record<number, { isDefault: boolean; extraPrice: string; recipeQty: string }>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, paged, ings] = await Promise.all([
        menuService.listCategories(), menuService.listItems(true, page), menuService.listIngredients(),
      ]);
      setCategories(cats);
      setItems(paged.items);
      setTotalPages(paged.totalPages);
      setTotalItems(paged.total);
      setIngredients(ings);
      if (!itemForm.categoryId && cats[0]) {
        setItemForm((f) => ({ ...f, categoryId: cats[0].id }));
      }
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setLoading(false); }
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  async function addCategory(e: FormEvent) {
    e.preventDefault();
    try { await menuService.createCategory(catName); setCatName(""); toast("success", "التصنيف اتضاف"); await load(); }
    catch (err) { setError(apiErrorMessage(err)); }
  }
  async function addIngredient(e: FormEvent) {
    e.preventDefault();
    try { await menuService.createIngredient(ingName); setIngName(""); toast("success", "المكون اتضاف"); await load(); }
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
      toast("success", "الصنف اتضاف للمنيو");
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
  async function deleteItem(item: MenuItem) {
    if (!window.confirm(`حذف ${item.name} نهائيًا؟ مش هيقدر يرجع.`)) return;
    try { await menuService.deleteItem(item.id); await load(); }
    catch (err) { setError(apiErrorMessage(err)); }
  }
  async function restoreItem(item: MenuItem) {
    try { await menuService.restoreItem(item.id); await load(); }
    catch (err) { setError(apiErrorMessage(err)); }
  }
  function openEdit(item: MenuItem) {
    setEditingItem(item);
    setEditForm({ categoryId: item.categoryId, name: item.name, price: String(item.priceCents / 100), description: item.description ?? "", en: item.nameTranslations?.en ?? "", ru: item.nameTranslations?.ru ?? "", de: item.nameTranslations?.de ?? "", it: item.nameTranslations?.it ?? "" });
  }
  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingItem) return;
    try {
      await menuService.updateItem(editingItem.id, {
        categoryId: editForm.categoryId, name: editForm.name,
        description: editForm.description || undefined,
        priceCents: Math.round(parseFloat(editForm.price) * 100),
        nameTranslations: { en: editForm.en, ru: editForm.ru, de: editForm.de, it: editForm.it },
      });
      setEditingItem(null);
      toast("success", "التعديل اتحفظ");
      await load();
    } catch (err) { setError(apiErrorMessage(err)); }
  }
  async function archiveCategory(id: number) {
    try { await menuService.archiveCategory(id); await load(); }
    catch (err) { setError(apiErrorMessage(err)); }
  }
  async function archiveIngredient(id: number) {
    try { await menuService.archiveIngredient(id); await load(); }
    catch (err) { setError(apiErrorMessage(err)); }
  }
  function openIngredients(item: MenuItem) {
    setEditing(item);
    const initial: Record<number, { isDefault: boolean; extraPrice: string; recipeQty: string }> = {};
    for (const link of item.ingredients) {
      initial[link.ingredientId] = { isDefault: link.isDefault, extraPrice: String(link.extraPriceCents / 100), recipeQty: String(link.recipeQty ?? 1) };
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
          recipeQty: Math.max(0, Math.round(Number(v.recipeQty) || 0)),
        })));
      setEditing(null);
      toast("success", "المكونات اتحفظت");
      await load();
    } catch (err) { setError(apiErrorMessage(err)); }
  }

  if (loading) return <PageSpinner />;

  return (
    <div className="space-y-8">
      <Toasts toasts={toasts} dismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl tracking-tight text-stone-900">المنيو</h1>
          <p className="mt-1 max-w-2xl leading-7 text-stone-500">من هنا بتبني المنيو اللي الزبون بيشوفه: الأول اعمل تصنيف، وبعدين ضيف الأصناف جواه، واربط كل صنف بمكوناته.</p>
        </div>
        <dl className="flex gap-2">
          {[
            { label: "تصنيف", value: categories.length, Icon: Layers },
            { label: "صنف", value: totalItems, Icon: UtensilsCrossed },
            { label: "مكون", value: ingredients.length, Icon: Salad },
          ].map(({ label, value, Icon }) => (
            <div key={label} className="flex items-center gap-2.5 rounded-2xl bg-white px-4 py-2.5 shadow-sm ring-1 ring-stone-100">
              <Icon size={18} className="text-amber-600" />
              <div className="leading-tight">
                <dd className="font-extrabold text-stone-900">{value}</dd>
                <dt className="text-xs text-stone-500">{label}</dt>
              </div>
            </div>
          ))}
        </dl>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <form onSubmit={addCategory} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-100">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-stone-900"><Layers size={20} className="text-amber-600" /> ١. تصنيف جديد</h2>
          <p className="mb-4 mt-1 text-sm leading-6 text-stone-500">التصنيف هو قسم في المنيو بيجمع أصناف شبه بعض، زي «برجر» أو «بيتزا» أو «مشروبات».</p>
          <label htmlFor="cat-name" className={labelClass}>اسم التصنيف</label>
          <div className="flex gap-2">
            <input id="cat-name" required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="مثال: برجر" className={inputClass} />
            <button className="flex shrink-0 items-center gap-1 rounded-xl bg-amber-500 px-4 font-bold text-stone-950 transition hover:bg-amber-400 active:scale-95"><Plus size={18} /> ضيف</button>
          </div>
          <p className="mt-4 text-xs font-bold text-stone-400">التصنيفات الحالية، والعلامة × بتأرشف التصنيف:</p>
          {categories.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center gap-1.5 rounded-full bg-amber-100 py-1 pe-2 ps-3 text-sm font-medium text-amber-900">
                  {c.name}
                  <button type="button" onClick={() => archiveCategory(c.id)} aria-label={`أرشفة تصنيف ${c.name}`}
                    className="rounded-full p-0.5 text-amber-700 transition hover:bg-amber-200"><X size={13} /></button>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-stone-500">مفيش تصنيفات لسه</p>}
        </form>
        <form onSubmit={addIngredient} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-100">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-stone-900"><Salad size={20} className="text-amber-600" /> ٢. مكون جديد</h2>
          <p className="mb-4 mt-1 text-sm leading-6 text-stone-500">المكون حاجة بتتخصم من المخزن، والزبون يقدر يشيلها من الأكلة أو يزودها كإضافة، زي «بصل» و«جبنة إضافية».</p>
          <label htmlFor="ing-name" className={labelClass}>اسم المكون</label>
          <div className="flex gap-2">
            <input id="ing-name" required value={ingName} onChange={(e) => setIngName(e.target.value)} placeholder="مثال: جبنة إضافية" className={inputClass} />
            <button className="flex shrink-0 items-center gap-1 rounded-xl bg-amber-500 px-4 font-bold text-stone-950 transition hover:bg-amber-400 active:scale-95"><Plus size={18} /> ضيف</button>
          </div>
          <p className="mt-4 text-xs font-bold text-stone-400">المكونات الحالية، والعلامة × بتأرشف المكون:</p>
          {ingredients.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {ingredients.map((g) => (
                <li key={g.id} className="flex items-center gap-1.5 rounded-full bg-stone-100 py-1 pe-2 ps-3 text-sm font-medium text-stone-700">
                  {g.name}
                  <button type="button" onClick={() => archiveIngredient(g.id)} aria-label={`أرشفة مكون ${g.name}`}
                    className="rounded-full p-0.5 text-stone-500 transition hover:bg-stone-200"><X size={13} /></button>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-stone-500">مفيش مكونات لسه</p>}
        </form>
      </section>

      <form onSubmit={addItem} className="grid gap-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-100 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-stone-900"><UtensilsCrossed size={20} className="text-amber-600" /> ٣. صنف جديد</h2>
          <p className="mt-1 text-sm leading-6 text-stone-500">الصنف هو الأكلة نفسها بسعرها، وبيظهر للزبون جوه التصنيف اللي تختاره. بعد ما تضيفه اربطه بمكوناته من زرار «المكونات» في الكارت بتاعه.</p>
        </div>
        <div>
          <label htmlFor="item-name" className={labelClass}>اسم الصنف <span className="font-normal text-stone-400">— الاسم اللي الزبون هيشوفه</span></label>
          <input id="item-name" required placeholder="مثال: برجر كلاسيك" value={itemForm.name}
            onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} className={inputClass} />
        </div>
        <div>
          <label htmlFor="item-category" className={labelClass}>التصنيف <span className="font-normal text-stone-400">— القسم اللي الصنف هيظهر فيه</span></label>
          <select id="item-category" value={itemForm.categoryId}
            onChange={(e) => setItemForm({ ...itemForm, categoryId: Number(e.target.value) })} className={inputClass}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="item-price" className={labelClass}>السعر بالجنيه <span className="font-normal text-stone-400">— سعر البيع للزبون</span></label>
          <input id="item-price" required type="number" min="0" step="0.01" placeholder="100" dir="ltr"
            value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
            className={`${inputClass} text-left`} />
        </div>
        <div>
          <label htmlFor="item-desc" className={labelClass}>الوصف <span className="font-normal text-stone-400">(اختياري) — سطر صغير تحت اسم الصنف</span></label>
          <input id="item-desc" placeholder="وصف قصير يظهر للعميل" value={itemForm.description}
            onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} className={inputClass} />
        </div>
        <button className="rounded-xl bg-stone-950 py-3 font-bold text-white transition hover:bg-stone-800 active:scale-[0.99] sm:col-span-2">إضافة الصنف</button>
      </form>

      <section className="space-y-8">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">أصناف المنيو الحالية</h2>
          <p className="mt-1 text-sm leading-6 text-stone-500">كل كارت هو صنف. من تحت كل كارت تقدر تخليه متاح أو مش متاح، تعدل بياناته، ترفع صورته، تظبط مكوناته، أو تأرشفه.</p>
        </div>
        {categories.map((cat) => (
          <div key={cat.id}>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold text-stone-900">
              {cat.name}
              <span className="rounded-full bg-stone-200/70 px-2 py-0.5 text-xs font-bold text-stone-600">
                {items.filter((i) => i.categoryId === cat.id && !i.isArchived).length}
              </span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.filter((i) => i.categoryId === cat.id && !i.isArchived).map((item) => (
                <article key={item.id}
                  className={`group rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100 transition hover:shadow-md ${item.isAvailable ? "" : "opacity-60"}`}>
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="mb-4 aspect-[16/10] w-full rounded-2xl object-cover object-center" loading="lazy" />
                  ) : (
                    <div className="mb-4 flex h-24 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 via-orange-50 to-stone-100">
                      <UtensilsCrossed size={34} className="text-amber-500/70" />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-extrabold text-stone-900">{item.name}</h3>
                      {item.description && <p className="text-sm text-stone-500">{item.description}</p>}
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 font-extrabold text-amber-800">{egp(item.priceCents)}</span>
                  </div>
                  {item.ingredients.length > 0 && (
                    <>
                    <p className="mt-3 text-xs font-bold text-stone-400">مكونات الصنف، واللي بعلامة + إضافة مدفوعة:</p>
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {item.ingredients.map((l) => (
                        <li key={l.ingredientId}
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${l.isDefault ? "bg-stone-100 text-stone-600" : "bg-green-50 text-green-700"}`}>
                          {l.isDefault ? l.ingredient.name : `+ ${l.ingredient.name} · ${egp(l.extraPriceCents)}`}
                        </li>
                      ))}
                    </ul>
                    </>
                  )}
                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4">
                    <button onClick={() => toggleAvailable(item)}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${item.isAvailable ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"}`}>
                      <span className={`h-2 w-2 rounded-full ${item.isAvailable ? "bg-green-500" : "bg-red-500"}`} />
                      {item.isAvailable ? "متاح للطلب" : "مش متاح"}
                    </button>
                    <button onClick={() => openEdit(item)}
                      className="flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-700 transition hover:bg-amber-100 hover:text-amber-900 active:scale-95">
                      <Pencil size={13} /> تعديل
                    </button>
                    <label className="flex cursor-pointer items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-700 transition hover:bg-amber-100 hover:text-amber-900 active:scale-95">
                      <ImagePlus size={13} /> صورة الصنف
                      <input type="file" accept="image/*" className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try { await menuService.uploadItemImage(item.id, file); toast("success", "الصورة اترفعت"); await load(); }
                          catch (err) { setError(apiErrorMessage(err)); }
                        }} />
                    </label>
                    <button onClick={() => openIngredients(item)}
                      className="rounded-full bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-700 transition hover:bg-amber-100 hover:text-amber-900 active:scale-95">
                      مكونات الصنف
                    </button>
                    <button onClick={() => archiveItem(item)} title="أرشفة الصنف وإخفاؤه من المنيو"
                      className="ms-auto flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-500 transition hover:bg-red-50 hover:text-red-600 active:scale-95" aria-label="أرشفة الصنف">
                      <Archive size={14} /> أرشفة
                    </button>
                  </div>
                </article>
              ))}
              {items.filter((i) => i.categoryId === cat.id && !i.isArchived).length === 0 && (
                <p className="rounded-3xl border-2 border-dashed border-stone-200 p-6 text-center text-sm text-stone-400 sm:col-span-2 lg:col-span-3">مفيش أصناف في التصنيف ده لسه، ضيف أول صنف من فوق.</p>
              )}
            </div>
          </div>
        ))}
        {categories.length === 0 && (
          <EmptyState message="ابدأ بإضافة أول تصنيف، وبعدين الأصناف والمكونات." />
        )}
      </section>

      {(
        <nav className="flex flex-wrap items-center justify-center gap-2 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-100" aria-label="صفحات الأصناف">
          <span className="w-full text-center text-sm font-bold text-stone-500">{totalItems} صنف · صفحة {page} من {totalPages}</span>
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
            className="flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold text-stone-700 shadow-sm ring-1 ring-stone-100 transition enabled:hover:bg-amber-50 disabled:opacity-40">
            <ChevronRight size={16} /> السابق
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <button key={n} onClick={() => setPage(n)} aria-current={n === page ? "page" : undefined}
              className={`h-10 w-10 rounded-full text-sm font-extrabold shadow-sm ring-1 transition ${
                n === page ? "bg-amber-500 text-stone-950 ring-amber-500" : "bg-white text-stone-700 ring-stone-100 hover:bg-amber-50"}`}>
              {n}
            </button>
          ))}
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
            className="flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold text-stone-700 shadow-sm ring-1 ring-stone-100 transition enabled:hover:bg-amber-50 disabled:opacity-40">
            التالي <ChevronLeft size={16} />
          </button>
        </nav>
      )}

      {items.some((i) => i.isArchived) && (
        <section className="rounded-3xl bg-stone-100/70 p-5 ring-1 ring-stone-200/60">
          <h2 className="mb-3 flex items-center gap-2 font-extrabold text-stone-700">
            <Archive size={18} /> الأرشيف <span className="text-sm font-medium text-stone-500">— أصناف مخفية من المنيو، تقدر ترجعها أو تحذفها نهائيًا</span>
            <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-bold text-stone-600">
              {items.filter((i) => i.isArchived).length}
            </span>
          </h2>
          <ul className="space-y-2">
            {items.filter((i) => i.isArchived).map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm">
                <span className="font-bold text-stone-700">{item.name}</span>
                <span className="text-sm text-stone-500">{egp(item.priceCents)}</span>
                <button onClick={() => restoreItem(item)}
                  className="ms-auto flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1.5 text-xs font-bold text-green-800 transition hover:bg-green-200 active:scale-95">
                  <ArchiveRestore size={14} /> استرجاع
                </button>
                <button onClick={() => deleteItem(item)} aria-label={`حذف ${item.name} نهائيًا`}
                  className="flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-100 active:scale-95">
                  <Trash2 size={14} /> حذف نهائي
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {editingItem && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <form onSubmit={saveEdit} className="w-full max-w-lg rounded-3xl bg-white p-6">
            <h2 className="mb-4 text-lg font-extrabold text-stone-900">تعديل {editingItem.name}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-name" className={labelClass}>اسم الصنف</label>
                <input id="edit-name" required value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor="edit-category" className={labelClass}>التصنيف</label>
                <select id="edit-category" value={editForm.categoryId}
                  onChange={(e) => setEditForm({ ...editForm, categoryId: Number(e.target.value) })} className={inputClass}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="edit-price" className={labelClass}>السعر بالجنيه</label>
                <input id="edit-price" required type="number" min="0" step="0.01" dir="ltr" value={editForm.price}
                  onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} className={`${inputClass} text-left`} />
              </div>
              <div>
                <label htmlFor="edit-desc" className={labelClass}>الوصف</label>
                <input id="edit-desc" value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} className={inputClass} />
              </div>
            </div>
            <p className="mt-5 text-sm font-bold text-stone-700">اسم الصنف بلغات الزبون <span className="font-normal text-stone-400">— بتظهر في منيو الترابيزة لما الزبون يختار لغته، وسيبها فاضية لو مش محتاجها</span></p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {([["en", "الاسم بالإنجليزية"], ["ru", "الاسم بالروسية"], ["de", "الاسم بالألمانية"], ["it", "الاسم بالإيطالية"]] as const).map(([code, label]) => (
                <div key={code}>
                  <label htmlFor={`edit-${code}`} className={labelClass}>{label}</label>
                  <input id={`edit-${code}`} dir="ltr" value={editForm[code]}
                    onChange={(e) => setEditForm({ ...editForm, [code]: e.target.value })} className={inputClass} />
                </div>
              ))}
            </div>
            <div className="mt-5 flex gap-2">
              <button className="flex-1 rounded-xl bg-amber-500 py-2.5 font-bold text-stone-950 transition hover:bg-amber-400">حفظ التعديل</button>
              <button type="button" onClick={() => setEditingItem(null)} className="flex-1 rounded-xl bg-stone-100 py-2.5 font-bold text-stone-700">إلغاء</button>
            </div>
          </form>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6">
            <h2 className="mb-1 text-lg font-bold">مكونات {editing.name}</h2>
            <p className="mb-1 text-sm text-stone-500">علّم على المكون اللي الصنف ده بيحتويه أو يقدر الزبون يزوده، وبعدين حدد نوعه وسعره وكمية استهلاكه من المخزن.</p>
            <p className="mb-4 rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-800">مثال: «جبنة إضافية» نوعها إضافة مدفوعة، سعر الإضافة 20 ج.م، وبيستهلك 30 جرام من المخزن كل مرة الزبون يطلبها.</p>
            <div className="space-y-3">
              {ingredients.map((g) => {
                const link = links[g.id];
                return (
                  <div key={g.id} className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={!!link} className="h-5 w-5 accent-amber-500"
                        onChange={(e) => setLinks((prev) => {
                          const next = { ...prev };
                          if (e.target.checked) next[g.id] = { isDefault: true, extraPrice: "0", recipeQty: "1" };
                          else delete next[g.id];
                          return next;
                        })} />
                      <span className="text-xs font-bold text-stone-500">اسم المكون:</span>
                      <span className="font-bold text-stone-900">{g.name}</span>
                    </label>
                    {link && (
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <label className="block">
                          <span className="mb-1 block text-xs font-bold text-stone-600">نوع المكون</span>
                          <select value={link.isDefault ? "default" : "extra"}
                            onChange={(e) => setLinks({ ...links, [g.id]: { ...link, isDefault: e.target.value === "default" } })}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2 py-2 text-sm">
                            <option value="default">افتراضي، الزبون يقدر يشيله</option>
                            <option value="extra">إضافة مدفوعة، الزبون يقدر يزودها</option>
                          </select>
                          <span className="mt-1 block text-[11px] text-stone-400">الافتراضي داخل في سعر الصنف، والإضافة بسعر زيادة.</span>
                        </label>
                        <label className="block">
                          <span className="mb-1 block text-xs font-bold text-stone-600">سعر الإضافة (ج.م)</span>
                          <input type="number" min="0" step="0.01" dir="ltr" value={link.extraPrice} disabled={link.isDefault}
                            onChange={(e) => setLinks({ ...links, [g.id]: { ...link, extraPrice: e.target.value } })}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2 py-2 text-left text-sm disabled:bg-stone-100 disabled:text-stone-400" aria-label="سعر الإضافة بالجنيه" />
                          <span className="mt-1 block text-[11px] text-stone-400">{link.isDefault ? "مش مطلوب، المكون الافتراضي داخل في السعر." : "المبلغ اللي هيتزود على الفاتورة لما الزبون يطلب الإضافة."}</span>
                        </label>
                        <label className="block">
                          <span className="mb-1 block text-xs font-bold text-stone-600">بيستهلك من المخزن (جرام / مل)</span>
                          <input type="number" min="0" dir="ltr" value={link.recipeQty} aria-label="كمية الاستهلاك من المخزن بالجرام أو المل"
                            onChange={(e) => setLinks({ ...links, [g.id]: { ...link, recipeQty: e.target.value } })}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2 py-2 text-left text-sm" />
                          <span className="mt-1 block text-[11px] text-stone-400">الكمية اللي هتتخصم من المخزن في كل أوردر.</span>
                        </label>
                      </div>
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
