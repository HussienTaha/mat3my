import { Loader2 } from "lucide-react";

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
