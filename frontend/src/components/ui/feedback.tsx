import { useEffect } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

export function PageSpinner() {
  return (
    <div className="flex justify-center py-16" role="status" aria-label="جاري التحميل">
      <Loader2 className="animate-spin text-stone-400" size={32} />
    </div>
  );
}

export function ErrorAlert({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
      {message}
    </p>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <p className="rounded-2xl bg-white p-8 text-center text-stone-500">{message}</p>;
}

export interface ToastData { id: number; kind: "success" | "error"; message: string }

export function Toasts({ toasts, dismiss }: { toasts: ToastData[]; dismiss: (id: number) => void }) {
  return (
    <div className="pointer-events-none fixed bottom-5 start-5 z-50 flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} dismiss={dismiss} />
      ))}
    </div>
  );
}

function ToastItem({ toast, dismiss }: { toast: ToastData; dismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => dismiss(toast.id), 4000);
    return () => clearTimeout(timer);
  }, [toast.id, dismiss]);
  const success = toast.kind === "success";
  return (
    <div role="status"
      className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold shadow-lg ring-1 ${
        success ? "bg-green-600 text-white ring-green-700" : "bg-red-600 text-white ring-red-700"}`}>
      {success ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <XCircle size={18} className="mt-0.5 shrink-0" />}
      <span>{toast.message}</span>
    </div>
  );
}
