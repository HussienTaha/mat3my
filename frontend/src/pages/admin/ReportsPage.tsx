import { useCallback, useEffect, useState } from "react";
import { BarChart3, Download } from "lucide-react";
import { api, apiErrorMessage } from "../../api/client";
import { EmptyState, PageSpinner, Toasts, type ToastData } from "../../components/ui/feedback";
import { egp } from "../../types/menu";

interface Report {
  invoiceCount: number; totalCents: number; averageCents: number;
  discountCents: number; taxCents: number; serviceCents: number;
  cashCents: number; cardCents: number;
  channels?: { hall: { invoiceCount: number; totalCents: number }; delivery: { invoiceCount: number; totalCents: number } };
  byDay: { day: string; totalCents: number }[];
  byHour: { hour: number; totalCents: number }[];
  topItems: { name: string; qty: number; revenueCents: number }[];
  costs: { id: number; name: string; priceCents: number; costCents: number }[];
  invoices: { id: number; tableId: number; totalCents: number; createdAt: string; methods: string[] }[];
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

export default function ReportsPage() {
  const [from, setFrom] = useState(iso(new Date()));
  const [to, setTo] = useState(iso(new Date()));
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const toast = useCallback((kind: ToastData["kind"], message: string) => {
    setToasts((prev) => [...prev.slice(-2), { id: Date.now() + Math.random(), kind, message }]);
  }, []);

  useEffect(() => {
    setLoading(true);
    api.get("/reports/summary", { params: { from, to } })
      .then((res) => setReport(res.data.data))
      .catch((err) => toast("error", apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [from, to, toast]);

  function preset(days: number) {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - (days - 1));
    setFrom(iso(start));
    setTo(iso(end));
  }

  function exportCsv() {
    if (!report) return;
    const rows = [
      ["invoice", "table", "total_egp", "methods", "created_at"],
      ...report.invoices.map((i) => [i.id, i.tableId, (i.totalCents / 100).toFixed(2), i.methods.join("+"), i.createdAt]),
    ];
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report-${from}-to-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const maxDay = Math.max(1, ...(report?.byDay.map((d) => d.totalCents) ?? [1]));
  const maxHour = Math.max(1, ...(report?.byHour.map((h) => h.totalCents) ?? [1]));

  return (
    <div className="space-y-8">
      <Toasts toasts={toasts} dismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
          <BarChart3 className="text-amber-600" /> التقارير
        </h1>
        <p className="mt-1 text-stone-500">مبيعات الفترة، أكتر أصناف، وقت الذروة، وتكلفة الأصناف.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <input type="date" dir="ltr" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="من يوم"
            className="rounded-2xl bg-white px-4 py-2.5 font-bold shadow-sm ring-1 ring-stone-100 outline-none" />
          <input type="date" dir="ltr" value={to} onChange={(e) => setTo(e.target.value)} aria-label="ليوم"
            className="rounded-2xl bg-white px-4 py-2.5 font-bold shadow-sm ring-1 ring-stone-100 outline-none" />
          {[{ label: "النهاردة", days: 1 }, { label: "أسبوع", days: 7 }, { label: "شهر", days: 30 }].map((p) => (
            <button key={p.label} onClick={() => preset(p.days)}
              className="rounded-full bg-white px-4 py-2.5 text-sm font-bold text-stone-700 shadow-sm ring-1 ring-stone-100 transition hover:bg-amber-50">
              {p.label}
            </button>
          ))}
          <button onClick={exportCsv}
            className="flex items-center gap-1 rounded-full bg-stone-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-stone-800">
            <Download size={16} /> CSV
          </button>
        </div>
      </header>

      {loading || !report ? <PageSpinner /> : (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "إجمالي المبيعات", value: egp(report.totalCents) },
              { label: "عدد الفواتير", value: String(report.invoiceCount) },
              { label: "متوسط الفاتورة", value: egp(report.averageCents) },
              { label: "خزنة الصالة", value: egp(report.channels?.hall.totalCents ?? 0) },
              { label: "خزنة الدليفري والتيك أواي", value: egp(report.channels?.delivery.totalCents ?? 0) },
              { label: "كاش / كارت", value: `${egp(report.cashCents)} / ${egp(report.cardCents)}` },
              { label: "خصومات", value: egp(report.discountCents) },
              { label: "ضريبة", value: egp(report.taxCents) },
              { label: "خدمة", value: egp(report.serviceCents) },
            ].map((card) => (
              <div key={card.label} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-100">
                <p className="text-sm font-bold text-stone-500">{card.label}</p>
                <p className="mt-1 text-xl font-extrabold text-stone-900">{card.value}</p>
              </div>
            ))}
          </section>

          <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
            <h2 className="font-extrabold text-stone-900">المبيعات باليوم</h2>
            {report.byDay.length === 0 ? <EmptyState message="مفيش مبيعات في الفترة دي." /> : (
              <div className="mt-4 flex items-end gap-2 overflow-x-auto pb-1">
                {report.byDay.map((d) => (
                  <div key={d.day} className="flex min-w-14 flex-1 flex-col items-center gap-1">
                    <span className="text-xs font-bold text-stone-600">{egp(d.totalCents)}</span>
                    <div className="w-full rounded-t-xl bg-amber-500" style={{ height: `${Math.max(6, (d.totalCents / maxDay) * 120)}px` }} />
                    <span className="text-xs text-stone-500" dir="ltr">{d.day.slice(5)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
            <h2 className="font-extrabold text-stone-900">المبيعات بالساعة — وقت الذروة</h2>
            <div className="mt-4 flex items-end gap-1 overflow-x-auto pb-1">
              {report.byHour.map((h) => (
                <div key={h.hour} className="flex min-w-8 flex-1 flex-col items-center gap-1" title={egp(h.totalCents)}>
                  <div className={`w-full rounded-t-lg ${h.totalCents === maxHour && h.totalCents > 0 ? "bg-red-500" : "bg-stone-800"}`}
                    style={{ height: `${Math.max(4, (h.totalCents / maxHour) * 100)}px` }} />
                  <span className="text-[10px] text-stone-500">{h.hour}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
              <h2 className="font-extrabold text-stone-900">أكتر أصناف بتتباع</h2>
              {report.topItems.length === 0 ? <EmptyState message="مفيش أوردرات في الفترة دي." /> : (
                <ul className="mt-3 space-y-2">
                  {report.topItems.map((item, idx) => (
                    <li key={item.name} className="flex items-center justify-between gap-2 rounded-2xl bg-stone-50 px-3 py-2">
                      <span className="font-bold text-stone-800">{idx + 1}. {item.name}</span>
                      <span className="text-sm text-stone-500">{item.qty} مرة · {egp(item.revenueCents)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
              <h2 className="font-extrabold text-stone-900">تكلفة الصنف مقابل سعر البيع</h2>
              <ul className="mt-3 space-y-2">
                {report.costs.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 rounded-2xl bg-stone-50 px-3 py-2">
                    <span className="font-bold text-stone-800">{item.name}</span>
                    <span className="text-sm text-stone-500">
                      تكلفة {egp(item.costCents)} · بيع {egp(item.priceCents)} ·
                      <span className="font-extrabold text-green-700"> هامش {egp(item.priceCents - item.costCents)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
