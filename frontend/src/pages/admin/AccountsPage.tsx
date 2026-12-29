import { useCallback, useEffect, useState } from "react";
import { Calculator, CalendarDays } from "lucide-react";
import { apiErrorMessage } from "../../api/client";
import { EmptyState, PageSpinner, Toasts, type ToastData } from "../../components/ui/feedback";
import { api } from "../../api/client";
import { egp } from "../../types/menu";

interface DailyAccounts {
  date: string;
  invoiceCount: number;
  cancelledCount: number;
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  serviceCents: number;
  totalCents: number;
  cashCents: number;
  cardCents: number;
  invoices: {
    id: number; tableId: number | null; totalCents: number; discountCents: number;
    status: string; createdAt: string;
    payments: { id: number; method: string; amountCents: number }[];
  }[];
}

export default function AccountsPage() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<DailyAccounts | null>(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const toast = useCallback((kind: ToastData["kind"], message: string) => {
    setToasts((prev) => [...prev.slice(-2), { id: Date.now() + Math.random(), kind, message }]);
  }, []);

  useEffect(() => {
    setLoading(true);
    api.get("/payments/accounts/daily", { params: { date } })
      .then((res) => setData(res.data.data))
      .catch((err) => toast("error", apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [date, toast]);

  const stats = data ? [
    { label: "إجمالي اليوم", value: egp(data.totalCents) },
    { label: "كاش", value: egp(data.cashCents) },
    { label: "كارت", value: egp(data.cardCents) },
    { label: "عدد الفواتير", value: String(data.invoiceCount) },
    { label: "قبل الضريبة والخدمة", value: egp(data.subtotalCents) },
    { label: "خصومات", value: egp(data.discountCents) },
    { label: "ضريبة", value: egp(data.taxCents) },
    { label: "خدمة", value: egp(data.serviceCents) },
  ] : [];

  return (
    <div className="space-y-8">
      <Toasts toasts={toasts} dismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl tracking-tight text-stone-900">
            <Calculator className="text-amber-600" /> الحسابات
          </h1>
          <p className="mt-1 text-stone-500">حساب كل يوم لوحده، اختار اليوم وشوف فواتيره وإجماليه.</p>
        </div>
        <label className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 shadow-sm ring-1 ring-stone-100">
          <CalendarDays size={18} className="text-amber-600" />
          <input type="date" dir="ltr" value={date} onChange={(e) => setDate(e.target.value)}
            className="bg-transparent font-bold text-stone-900 outline-none" aria-label="اختيار اليوم" />
        </label>
      </header>

      {loading ? <PageSpinner /> : !data || data.invoices.length === 0 ? (
        <EmptyState message="مفيش فواتير في اليوم ده." />
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-100">
                <p className="text-sm font-bold text-stone-500">{stat.label}</p>
                <p className="mt-1 text-xl font-extrabold text-stone-900">{stat.value}</p>
              </div>
            ))}
          </section>
          <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-stone-100">
            <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-start text-sm">
              <thead className="bg-stone-50 text-stone-500">
                <tr>
                  <th className="p-3 text-start">فاتورة</th>
                  <th className="p-3 text-start">ترابيزة</th>
                  <th className="p-3 text-start">الوقت</th>
                  <th className="p-3 text-start">الدفع</th>
                  <th className="p-3 text-start">الإجمالي</th>
                  <th className="p-3 text-start">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {data.invoices.map((invoice) => (
                  <tr key={invoice.id} className="border-t border-stone-100">
                    <td className="p-3 font-bold">#{invoice.id}</td>
                    <td className="p-3">{invoice.tableId ?? "-"}</td>
                    <td className="p-3">{new Date(invoice.createdAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="p-3">{invoice.payments.map((p) => p.method === "CASH" ? "كاش" : "كارت").join(" + ")}</td>
                    <td className="p-3 font-extrabold text-amber-700">{egp(invoice.totalCents)}</td>
                    <td className="p-3">{invoice.status === "PAID" ? "مدفوعة" : "ملغية"}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </section>
        </>
      )}
    </div>
  );
}
