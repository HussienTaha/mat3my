import { useCallback, useEffect, useState } from "react";
import { Settings } from "lucide-react";
import { api, apiErrorMessage } from "../../api/client";
import { PageSpinner, Toasts, type ToastData } from "../../components/ui/feedback";

const inputClass = "w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 outline-none transition focus:border-amber-500 focus:bg-white";

export default function SettingsPage() {
  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [tax, setTax] = useState("14");
  const [service, setService] = useState("12");
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const toast = useCallback((kind: ToastData["kind"], message: string) => {
    setToasts((prev) => [...prev.slice(-2), { id: Date.now() + Math.random(), kind, message }]);
  }, []);

  useEffect(() => {
    api.get("/payments/settings")
      .then((res) => {
        setName(res.data.data.restaurantName ?? "مطعمي");
        setLogoUrl(res.data.data.logoUrl ?? null);
        setTax(String(res.data.data.taxPercent));
        setService(String(res.data.data.servicePercent));
      })
      .catch((err) => toast("error", apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  async function uploadLogo(file: File) {
    const form = new FormData();
    form.append("image", file);
    try {
      const res = await api.post("/payments/settings/logo", form);
      setLogoUrl(res.data.data.logoUrl);
      toast("success", "اللوجو اتغير");
    } catch (err) { toast("error", apiErrorMessage(err)); }
  }

  async function save() {
    try {
      await api.patch("/payments/settings", {
        restaurantName: name.trim(),
        taxPercent: Math.round(Number(tax) || 0),
        servicePercent: Math.round(Number(service) || 0),
      });
      toast("success", "الإعدادات اتحفظت");
    } catch (err) { toast("error", apiErrorMessage(err)); }
  }

  if (loading) return <PageSpinner />;

  return (
    <div className="space-y-8">
      <Toasts toasts={toasts} dismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
          <Settings className="text-amber-600" /> إعدادات المطعم
        </h1>
        <p className="mt-1 text-stone-500">اسم المطعم ونسب الضريبة والخدمة اللي بتتحسب على كل فاتورة.</p>
      </header>
      <section className="max-w-xl space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
        <div className="flex items-center gap-4">
          {logoUrl ? (
            <img src={logoUrl} alt="لوجو المطعم" className="h-20 w-20 rounded-3xl object-cover ring-1 ring-stone-200" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-100 font-extrabold text-amber-800">لوجو</div>
          )}
          <label className="cursor-pointer rounded-xl bg-stone-950 px-4 py-2.5 font-bold text-white transition hover:bg-stone-800">
            غير اللوجو
            <input type="file" accept="image/*" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(f); }} />
          </label>
        </div>
        <label className="block">
          <span className="mb-1 block font-bold text-stone-700">اسم المطعم</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block font-bold text-stone-700">الضريبة %</span>
            <input type="number" min="0" max="100" dir="ltr" value={tax} onChange={(e) => setTax(e.target.value)} className={`${inputClass} text-left`} />
          </label>
          <label className="block">
            <span className="mb-1 block font-bold text-stone-700">الخدمة %</span>
            <input type="number" min="0" max="100" dir="ltr" value={service} onChange={(e) => setService(e.target.value)} className={`${inputClass} text-left`} />
          </label>
        </div>
        <button onClick={save} className="w-full rounded-xl bg-amber-500 py-3 font-extrabold text-stone-950 transition hover:bg-amber-400">
          حفظ الإعدادات
        </button>
      </section>
    </div>
  );
}
