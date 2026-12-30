import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Archive, Armchair, ChevronLeft, ChevronRight, Pencil, Plus, Printer, QrCode, RefreshCw, Users, X } from "lucide-react";
import QRCode from "qrcode";
import { apiErrorMessage } from "../../api/client";
import { EmptyState, PageSpinner, Toasts, type ToastData } from "../../components/ui/feedback";
import { tablesService } from "../../services/tables.service";
import { tableStatusLabels, type RestaurantTable, type TableStatus } from "../../types/table";

const inputClass = "w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20";
const statusStyles: Record<TableStatus, string> = {
  AVAILABLE: "bg-green-100 text-green-800",
  OCCUPIED: "bg-red-100 text-red-700",
  RESERVED: "bg-blue-100 text-blue-800",
  OUT_OF_SERVICE: "bg-stone-200 text-stone-600",
};
const statusDot: Record<TableStatus, string> = {
  AVAILABLE: "bg-green-500", OCCUPIED: "bg-red-500", RESERVED: "bg-blue-500", OUT_OF_SERVICE: "bg-stone-400",
};

export default function TablesPage() {
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTables, setTotalTables] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [bulkCount, setBulkCount] = useState("10");
  const [capacity, setCapacity] = useState("4");
  const [qrTable, setQrTable] = useState<RestaurantTable | null>(null);
  const [editing, setEditing] = useState<RestaurantTable | null>(null);
  const [editForm, setEditForm] = useState({ name: "", capacity: "4", status: "AVAILABLE" as TableStatus });
  const [qrImage, setQrImage] = useState("");

  const toast = useCallback((kind: ToastData["kind"], message: string) => {
    setToasts((prev) => [...prev.slice(-2), { id: Date.now() + Math.random(), kind, message }]);
  }, []);

  const load = useCallback(async () => {
    try {
      const paged = await tablesService.list(page);
      setTables(paged.tables);
      setTotalPages(paged.totalPages);
      setTotalTables(paged.total);
    }
    catch (err) { toast("error", apiErrorMessage(err)); }
    finally { setLoading(false); }
  }, [toast, page]);

  useEffect(() => { load(); }, [load]);

  async function act(fn: () => Promise<unknown>, success: string) {
    try { await fn(); toast("success", success); await load(); }
    catch (err) { toast("error", apiErrorMessage(err)); }
  }

  async function bulkCreate(e: FormEvent) {
    e.preventDefault();
    await act(() => tablesService.bulkCreate(Number(bulkCount), Number(capacity)), "الترابيزات اتضافت");
  }

  function openEdit(table: RestaurantTable) {
    setEditing(table);
    setEditForm({ name: table.name ?? "", capacity: String(table.capacity), status: table.status });
  }
  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await act(
      () => tablesService.update(editing.id, { name: editForm.name || null, capacity: Number(editForm.capacity), status: editForm.status }),
      "الترابيزة اتعدلت",
    );
    setEditing(null);
  }
  async function showQr(table: RestaurantTable) {
    setQrTable(table);
    const origin = import.meta.env.VITE_PUBLIC_ORIGIN ?? window.location.origin;
    const url = `${origin}/t/${table.qrToken}`;
    setQrImage(await QRCode.toDataURL(url, { width: 320, margin: 2 }));
  }

  if (loading) return <PageSpinner />;
  const free = tables.filter((t) => t.status === "AVAILABLE").length;
  const busy = tables.filter((t) => t.status === "OCCUPIED").length;

  return (
    <div className="space-y-8">
      <Toasts toasts={toasts} dismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl tracking-tight text-stone-900">الترابيزات</h1>
          <p className="mt-1 text-stone-500">{free} فاضية · {busy} مشغولة · {totalTables} إجمالي</p>
        </div>
        <form onSubmit={bulkCreate} className="flex items-end gap-2 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-100">
          <div>
            <label htmlFor="bulk-count" className="mb-1.5 block text-sm font-semibold text-stone-700">عدد الترابيزات</label>
            <input id="bulk-count" type="number" min="1" max="100" dir="ltr" value={bulkCount}
              onChange={(e) => setBulkCount(e.target.value)} className={`${inputClass} w-24 text-left`} />
          </div>
          <div>
            <label htmlFor="bulk-cap" className="mb-1.5 block text-sm font-semibold text-stone-700">كراسي كل ترابيزة</label>
            <input id="bulk-cap" type="number" min="1" max="50" dir="ltr" value={capacity}
              onChange={(e) => setCapacity(e.target.value)} className={`${inputClass} w-24 text-left`} />
          </div>
          <button className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 font-bold text-stone-950 transition hover:bg-amber-400 active:scale-95">
            <Plus size={18} /> إضافة
          </button>
        </form>
      </header>

      {tables.length === 0 ? (
        <EmptyState message="مفيش ترابيزات لسه، ضيف أول مجموعة من فوق." />
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {tables.map((table) => (
            <article key={table.id} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100 transition hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                    <Armchair size={24} />
                  </span>
                  <div>
                    <h2 className="text-lg font-extrabold text-stone-900">ترابيزة {table.number}</h2>
                    {table.name && <p className="text-sm text-stone-500">{table.name}</p>}
                  </div>
                </div>
                <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${statusStyles[table.status]}`}>
                  <span className={`h-2 w-2 rounded-full ${statusDot[table.status]}`} />
                  {tableStatusLabels[table.status]}
                </span>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-stone-500">
                <Users size={15} /> {table.capacity} كراسي
                {table.openSession && <span>· جلسة مفتوحة من {new Date(table.openSession.openedAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</span>}
                {table.openSession?.code && (
                  <span className="mt-2 block rounded-xl bg-amber-100 px-3 py-2 text-center text-lg font-extrabold tracking-[0.3em] text-amber-900">
                    كود الجلسة: {table.openSession.code}
                  </span>
                )}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
                {table.openSession ? (
                  <button onClick={() => act(() => tablesService.closeSession(table.id), "الجلسة اتقفلت")}
                    className="rounded-full bg-stone-950 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-stone-800 active:scale-95">
                    قفل الجلسة
                  </button>
                ) : (
                  <button onClick={() => act(() => tablesService.openSession(table.id), "الجلسة اتفتحت")}
                    disabled={table.status === "OUT_OF_SERVICE"}
                    className="rounded-full bg-green-600 px-3.5 py-1.5 text-xs font-bold text-white transition enabled:hover:bg-green-500 enabled:active:scale-95 disabled:opacity-40">
                    فتح جلسة
                  </button>
                )}
                <button onClick={() => openEdit(table)}
                  className="flex items-center gap-1 rounded-full bg-stone-100 px-3.5 py-1.5 text-xs font-bold text-stone-700 transition hover:bg-amber-100 hover:text-amber-900 active:scale-95">
                  <Pencil size={14} /> تعديل
                </button>
                <button onClick={() => showQr(table)}
                  className="flex items-center gap-1 rounded-full bg-stone-100 px-3.5 py-1.5 text-xs font-bold text-stone-700 transition hover:bg-amber-100 hover:text-amber-900 active:scale-95">
                  <QrCode size={14} /> QR
                </button>
                <button onClick={() => act(() => tablesService.update(table.id, { isArchived: true }), "الترابيزة اتأرشفت")}
                  aria-label={`أرشفة ترابيزة ${table.number}`}
                  className="ms-auto rounded-full p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-600">
                  <Archive size={16} />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {totalPages > 1 && (
        <nav className="flex items-center justify-center gap-2" aria-label="صفحات الترابيزات">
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

      {editing && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <form onSubmit={saveEdit} className="w-full max-w-md rounded-3xl bg-white p-6">
            <h2 className="mb-4 text-lg font-extrabold text-stone-900">تعديل ترابيزة {editing.number}</h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="edit-table-name" className="mb-1.5 block text-sm font-semibold text-stone-700">الاسم <span className="font-normal text-stone-400">(اختياري)</span></label>
                <input id="edit-table-name" value={editForm.name} placeholder="مثال: جنب الشباك"
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor="edit-table-cap" className="mb-1.5 block text-sm font-semibold text-stone-700">عدد الكراسي</label>
                <input id="edit-table-cap" type="number" min="1" max="50" dir="ltr" required value={editForm.capacity}
                  onChange={(e) => setEditForm({ ...editForm, capacity: e.target.value })} className={`${inputClass} text-left`} />
              </div>
              <div>
                <label htmlFor="edit-table-status" className="mb-1.5 block text-sm font-semibold text-stone-700">الحالة</label>
                <select id="edit-table-status" value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TableStatus })} className={inputClass}>
                  {(Object.keys(tableStatusLabels) as TableStatus[]).map((s) => (
                    <option key={s} value={s}>{tableStatusLabels[s]}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button className="flex-1 rounded-xl bg-amber-500 py-2.5 font-bold text-stone-950 transition hover:bg-amber-400">حفظ التعديل</button>
              <button type="button" onClick={() => setEditing(null)} className="flex-1 rounded-xl bg-stone-100 py-2.5 font-bold text-stone-700">إلغاء</button>
            </div>
          </form>
        </div>
      )}

      {qrTable && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-stone-900">ترابيزة {qrTable.number}</h2>
              <button onClick={() => setQrTable(null)} aria-label="إغلاق" className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100">
                <X size={18} />
              </button>
            </div>
            <p className="mb-4 text-sm text-stone-500">الزبون يمسح الكود ده عشان يفتح منيو ترابيزته.</p>
            {qrImage && <img src={qrImage} alt={`QR ترابيزة ${qrTable.number}`} className="mx-auto w-64 rounded-2xl ring-1 ring-stone-100" />}
            <div className="mt-5 flex gap-2">
              <button onClick={() => window.print()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-stone-950 py-2.5 font-bold text-white transition hover:bg-stone-800">
                <Printer size={16} /> طباعة
              </button>
              <button onClick={async () => { await act(() => tablesService.rotateQr(qrTable.id), "الـ QR اتجدد، القديم مات"); setQrTable(null); }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-stone-100 py-2.5 font-bold text-stone-700 transition hover:bg-amber-100">
                <RefreshCw size={16} /> تجديد QR
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
