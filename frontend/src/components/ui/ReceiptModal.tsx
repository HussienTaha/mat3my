import { useEffect, useState } from "react";
import { Printer, X } from "lucide-react";
import { api } from "../../api/client";
import { egp } from "../../types/menu";
import type { OrderItem } from "../../types/order";

export interface ReceiptData {
  invoiceId: number;
  typeLabel: string;
  method: string;
  paidAt: string;
  customerName?: string | null;
  customerPhone?: string | null;
  customerAddress?: string | null;
  items: OrderItem[];
  subtotalCents: number;
  discountCents?: number;
  taxCents?: number;
  serviceCents?: number;
  deliveryFeeCents?: number;
  totalCents: number;
}

export default function ReceiptModal({ receipt, onClose }: { receipt: ReceiptData; onClose: () => void }) {
  const [brand, setBrand] = useState<{ name: string; logoUrl: string | null }>({ name: "مطعمي", logoUrl: null });
  useEffect(() => {
    api.get("/public/branding").then((res) => {
      setBrand({ name: res.data.data.restaurantName ?? "مطعمي", logoUrl: res.data.data.logoUrl ?? null });
    }).catch(() => {});
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-label="ريسيت الفاتورة">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
        <div id="receipt-print" className="text-stone-900">
          <div className="text-center">
            {brand.logoUrl && <img src={brand.logoUrl} alt="لوجو المطعم" className="mx-auto mb-2 h-16 w-16 rounded-2xl object-cover" />}
            <p className="text-2xl font-extrabold">{brand.name}</p>
            <p className="mt-1 inline-block rounded-full bg-amber-100 px-3 py-0.5 text-sm font-extrabold text-amber-900">{receipt.typeLabel}</p>
            <p className="mt-2 text-sm text-stone-500">فاتورة #{receipt.invoiceId}</p>
            <p className="text-xs text-stone-400">{receipt.paidAt} · دفع {receipt.method}</p>
          </div>
          {(receipt.customerName || receipt.customerPhone || receipt.customerAddress) && (
            <div className="mt-3 rounded-2xl bg-stone-50 p-3 text-sm">
              {receipt.customerName && <p><span className="font-bold">الزبون:</span> {receipt.customerName}</p>}
              {receipt.customerPhone && <p><span className="font-bold">الموبايل:</span> <span dir="ltr">{receipt.customerPhone}</span></p>}
              {receipt.customerAddress && <p><span className="font-bold">العنوان:</span> {receipt.customerAddress}</p>}
            </div>
          )}
          <div className="my-4 border-t border-dashed border-stone-300" />
          <ul className="space-y-2.5 text-sm">
            {receipt.items.map((item) => (
              <li key={item.id}>
                <div className="flex justify-between gap-2">
                  <span className="font-bold">{item.nameSnapshot} × {item.quantity}</span>
                  <span className="font-bold">{egp(item.priceCents * item.quantity)}</span>
                </div>
                {item.modifiers.map((m) => (
                  <div key={m.id} className={`flex justify-between ps-3 text-xs ${m.kind === "REMOVED" ? "text-red-600" : "text-green-700"}`}>
                    <span>{m.kind === "REMOVED" ? "من غير" : "إضافة"} {m.nameSnapshot}</span>
                    {m.kind === "EXTRA" && m.priceCents > 0 && <span>+{egp(m.priceCents * item.quantity)}</span>}
                  </div>
                ))}
                {item.note && <p className="ps-3 text-xs text-stone-500">ملحوظة: {item.note}</p>}
              </li>
            ))}
          </ul>
          <div className="my-4 border-t border-dashed border-stone-300" />
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-stone-500">المجموع</dt><dd>{egp(receipt.subtotalCents)}</dd></div>
            {!!receipt.discountCents && receipt.discountCents > 0 && (
              <div className="flex justify-between text-green-700"><dt>خصم</dt><dd>-{egp(receipt.discountCents)}</dd></div>
            )}
            {!!receipt.taxCents && <div className="flex justify-between"><dt className="text-stone-500">ضريبة</dt><dd>{egp(receipt.taxCents)}</dd></div>}
            {!!receipt.serviceCents && <div className="flex justify-between"><dt className="text-stone-500">خدمة</dt><dd>{egp(receipt.serviceCents)}</dd></div>}
            {!!receipt.deliveryFeeCents && receipt.deliveryFeeCents > 0 && (
              <div className="flex justify-between"><dt className="text-stone-500">رسوم التوصيل</dt><dd>{egp(receipt.deliveryFeeCents)}</dd></div>
            )}
            <div className="flex justify-between border-t border-stone-200 pt-2 text-lg font-extrabold"><dt>الإجمالي</dt><dd>{egp(receipt.totalCents)}</dd></div>
            <div className="flex justify-between"><dt className="text-stone-500">طريقة الدفع</dt><dd className="font-bold">{receipt.method}</dd></div>
          </dl>
          <p className="mt-4 text-center text-sm font-bold text-stone-600">شكرًا لزيارتكم، بالهنا والشفا</p>
        </div>
        <div className="mt-5 flex gap-2">
          <button onClick={() => window.print()} className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-500 py-3 font-extrabold text-stone-950 transition hover:bg-amber-400">
            <Printer size={18} /> طباعة
          </button>
          <button onClick={onClose} className="flex items-center justify-center gap-1 rounded-2xl bg-stone-100 px-5 py-3 font-bold text-stone-700 transition hover:bg-stone-200">
            <X size={18} /> قفل
          </button>
        </div>
      </div>
    </div>
  );
}
