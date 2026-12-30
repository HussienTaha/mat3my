import { useCallback, useEffect, useState } from "react";
import { Banknote, CreditCard, Printer, Wallet, X } from "lucide-react";
import { apiErrorMessage } from "../../api/client";
import { EmptyState, PageSpinner, Toasts, type ToastData } from "../../components/ui/feedback";
import { paymentsService, type Shift, type TableBill } from "../../services/payments.service";
import { tablesService } from "../../services/tables.service";
import { egp } from "../../types/menu";
import type { RestaurantTable } from "../../types/table";

const inputClass = "w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 outline-none transition focus:border-amber-500 focus:bg-white";

export default function CashierPage() {
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [shift, setShift] = useState<Shift | null>(null);
  const [bill, setBill] = useState<TableBill | null>(null);
  const [discount, setDiscount] = useState("0");
  const [discountReason, setDiscountReason] = useState("");
  const [receipt, setReceipt] = useState<null | {
    invoiceId: number; tableNumber: number; method: string; paidAt: string;
    lines: { name: string; qty: number; totalCents: number }[];
    subtotalCents: number; discountCents: number; taxCents: number; serviceCents: number; totalCents: number;
  }>(null);
  const [openingCash, setOpeningCash] = useState("500");
  const [countedCash, setCountedCash] = useState("");
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const toast = useCallback((kind: ToastData["kind"], message: string) => {
    setToasts((prev) => [...prev.slice(-2), { id: Date.now() + Math.random(), kind, message }]);
  }, []);

  const load = useCallback(async () => {
    try {
      const [paged, current] = await Promise.all([tablesService.list(1, 50), paymentsService.currentShift()]);
      setTables(paged.tables.filter((t) => t.openSession));
      setShift(current);
    } catch (err) { toast("error", apiErrorMessage(err)); }
    finally { setLoading(false); }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  async function openBill(table: RestaurantTable) {
    try { setBill(await paymentsService.bill(table.id)); setDiscount("0"); setDiscountReason(""); }
    catch (err) { toast("error", apiErrorMessage(err)); }
  }

  const discountPercent = Number(discount) || 0;
  const totals = bill ? (() => {
    const discountCents = Math.round((bill.subtotalCents * discountPercent) / 100);
    const after = bill.subtotalCents - discountCents;
    const taxCents = Math.round((after * bill.settings.taxPercent) / 100);
    const serviceCents = Math.round((after * bill.settings.servicePercent) / 100);
    return { subtotalCents: bill.subtotalCents, discountCents, taxCents, serviceCents, totalCents: after + taxCents + serviceCents };
  })() : null;

  async function pay(method: "CASH" | "CARD") {
    if (!bill || !totals) return;
    const pending = bill.orders.filter((o) => ["NEW", "PREPARING", "READY"].includes(o.status));
    if (pending.length > 0) {
      toast("error", "لسه فيه أوردرات في المطبخ، استنى لما تتقدم للزبون الأول");
      return;
    }
    if (bill.orders.length === 0 || totals.totalCents <= 0) {
      toast("error", "الترابيزة دي لسه مفيش عليها أوردرات، استنى الزبون يطلب الأول");
      return;
    }
    try {
      const invoice = await paymentsService.pay(bill.table.id, [{ method, amountCents: totals.totalCents }], discountPercent, discountReason || undefined);
      setReceipt({
        invoiceId: invoice.id, tableNumber: bill.table.number,
        method: method === "CASH" ? "كاش" : "كارت",
        paidAt: new Date().toLocaleString("ar-EG"),
        lines: bill.orders.flatMap((o) => o.items.map((i) => ({
          name: i.nameSnapshot, qty: i.quantity, totalCents: i.priceCents * i.quantity,
        }))),
        subtotalCents: totals.subtotalCents, discountCents: totals.discountCents,
        taxCents: totals.taxCents, serviceCents: totals.serviceCents, totalCents: totals.totalCents,
      });
      toast("success", `فاتورة ترابيزة ${bill.table.number} اتدفعت والجلسة اتقفلت`);
      setBill(null);
      await load();
    } catch (err) { toast("error", apiErrorMessage(err)); }
  }

  if (loading) return <PageSpinner />;

  return (
    <div className="space-y-8">
      <Toasts toasts={toasts} dismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl tracking-tight text-stone-900">
          <Wallet className="text-amber-600" /> الكاشير
        </h1>
        <p className="mt-1 text-stone-500">فواتير الترابيزات المشغولة وشيفت الدرج.</p>
      </header>

      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
        {shift ? (
          <div className="flex flex-wrap items-end gap-3">
            <p className="font-bold text-stone-900">
              شيفت مفتوح من {new Date(shift.openedAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}
              <span className="ms-2 text-stone-500">بداية الدرج {egp(shift.openingCashCents)}</span>
            </p>
            <label className="ms-auto">
              <span className="mb-1 block text-sm font-semibold text-stone-700">عديت كام في الدرج؟ (جنيه)</span>
              <input type="number" min="0" dir="ltr" value={countedCash} onChange={(e) => setCountedCash(e.target.value)} className={`${inputClass} w-40 text-left`} />
            </label>
            <button onClick={async () => {
              try {
                const closed = await paymentsService.closeShift(Math.round(Number(countedCash) * 100));
                toast("success", `الشيفت اتقفل، الفرق ${egp(closed.differenceCents ?? 0)}`);
                setShift(null); setCountedCash("");
              } catch (err) { toast("error", apiErrorMessage(err)); }
            }} className="rounded-xl bg-stone-950 px-5 py-2.5 font-bold text-white transition hover:bg-stone-800">
              قفل الشيفت
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <p className="font-bold text-stone-900">مفيش شيفت مفتوح</p>
            <label className="ms-auto">
              <span className="mb-1 block text-sm font-semibold text-stone-700">مبلغ بداية الدرج (جنيه)</span>
              <input type="number" min="0" dir="ltr" value={openingCash} onChange={(e) => setOpeningCash(e.target.value)} className={`${inputClass} w-40 text-left`} />
            </label>
            <button onClick={async () => {
              try { setShift(await paymentsService.openShift(Math.round(Number(openingCash) * 100))); toast("success", "الشيفت اتفتح"); }
              catch (err) { toast("error", apiErrorMessage(err)); }
            }} className="rounded-xl bg-amber-500 px-5 py-2.5 font-bold text-stone-950 transition hover:bg-amber-400">
              فتح شيفت
            </button>
          </div>
        )}
      </section>

      {tables.length === 0 ? (
        <EmptyState message="مفيش ترابيزات مشغولة دلوقتي." />
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((table) => (
            <button key={table.id} onClick={() => openBill(table)}
              className="rounded-3xl bg-white p-5 text-start shadow-sm ring-1 ring-stone-100 transition hover:ring-amber-300">
              <span className="text-xl font-extrabold text-stone-900">ترابيزة {table.number}</span>
              <span className="mt-1 block text-sm font-bold text-red-600">مشغولة · دوس عشان الفاتورة</span>
            </button>
          ))}
        </section>
      )}

      {bill && totals && (
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-100">
          <h2 className="text-xl font-extrabold text-stone-900">فاتورة ترابيزة {bill.table.number}</h2>
          <ul className="mt-4 space-y-2">
            {bill.orders.length === 0 && (
            <p className="rounded-2xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-100">
              لسه مفيش أوردرات على الترابيزة دي، أول ما الزبون يطلب هتظهر هنا.
            </p>
          )}
          {bill.orders.map((order) => (
              <li key={order.id} className="rounded-2xl bg-stone-50 p-3">
                <span className="font-bold text-stone-900">أوردر #{order.id}</span>
                <ul className="mt-1 text-sm text-stone-600">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-2">
                      <span>{item.nameSnapshot} × {item.quantity}</span>
                      <span>{egp(item.priceCents * item.quantity)}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label>
              <span className="mb-1 block text-sm font-semibold text-stone-700">خصم %</span>
              <input type="number" min="0" max="100" dir="ltr" value={discount} onChange={(e) => setDiscount(e.target.value)} className={`${inputClass} text-left`} />
            </label>
            <label>
              <span className="mb-1 block text-sm font-semibold text-stone-700">سبب الخصم</span>
              <input value={discountReason} onChange={(e) => setDiscountReason(e.target.value)} placeholder="مطلوب لو فيه خصم" className={inputClass} />
            </label>
          </div>
          <dl className="mt-4 space-y-1.5 border-t border-stone-100 pt-4 text-stone-700">
            <div className="flex justify-between"><dt>المجموع</dt><dd>{egp(bill.subtotalCents)}</dd></div>
            {totals.discountCents > 0 && <div className="flex justify-between text-green-700"><dt>خصم</dt><dd>- {egp(totals.discountCents)}</dd></div>}
            <div className="flex justify-between"><dt>ضريبة {bill.settings.taxPercent}%</dt><dd>{egp(totals.taxCents)}</dd></div>
            <div className="flex justify-between"><dt>خدمة {bill.settings.servicePercent}%</dt><dd>{egp(totals.serviceCents)}</dd></div>
            <div className="flex justify-between text-xl font-extrabold text-stone-900"><dt>الإجمالي</dt><dd>{egp(totals.totalCents)}</dd></div>
          </dl>
          <div className="mt-5 flex gap-2">
            <button onClick={() => pay("CASH")} className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-500 py-3 font-extrabold text-stone-950 transition hover:bg-amber-400">
              <Banknote size={19} /> دفع كاش وقفل
            </button>
            <button onClick={() => pay("CARD")} className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-stone-950 py-3 font-extrabold text-white transition hover:bg-stone-800">
              <CreditCard size={19} /> دفع كارت وقفل
            </button>
          </div>
        </section>
      )}

      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-label="ريسيت الفاتورة">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <div id="receipt-print">
              <div className="text-center">
                <p className="text-xl font-extrabold text-stone-900">مطعمي</p>
                <p className="text-sm text-stone-500">فاتورة #{receipt.invoiceId} · ترابيزة {receipt.tableNumber}</p>
                <p className="text-xs text-stone-400">{receipt.paidAt} · دفع {receipt.method}</p>
              </div>
              <div className="my-4 border-t border-dashed border-stone-300" />
              <ul className="space-y-1.5 text-sm">
                {receipt.lines.map((line, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span className="font-bold text-stone-800">{line.name} × {line.qty}</span>
                    <span>{egp(line.totalCents)}</span>
                  </li>
                ))}
              </ul>
              <div className="my-4 border-t border-dashed border-stone-300" />
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt className="text-stone-500">المجموع</dt><dd>{egp(receipt.subtotalCents)}</dd></div>
                {receipt.discountCents > 0 && (
                  <div className="flex justify-between"><dt className="text-stone-500">خصم</dt><dd>-{egp(receipt.discountCents)}</dd></div>
                )}
                <div className="flex justify-between"><dt className="text-stone-500">ضريبة</dt><dd>{egp(receipt.taxCents)}</dd></div>
                <div className="flex justify-between"><dt className="text-stone-500">خدمة</dt><dd>{egp(receipt.serviceCents)}</dd></div>
                <div className="flex justify-between text-lg font-extrabold text-stone-900"><dt>الإجمالي</dt><dd>{egp(receipt.totalCents)}</dd></div>
              </dl>
              <p className="mt-4 text-center text-sm font-bold text-stone-600">شكرًا لزيارتكم، بالهنا والشفا</p>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => window.print()}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-500 py-3 font-extrabold text-stone-950 transition hover:bg-amber-400">
                <Printer size={18} /> طباعة
              </button>
              <button onClick={() => setReceipt(null)}
                className="flex items-center justify-center gap-1 rounded-2xl bg-stone-100 px-5 py-3 font-bold text-stone-700 transition hover:bg-stone-200">
                <X size={18} /> قفل
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
