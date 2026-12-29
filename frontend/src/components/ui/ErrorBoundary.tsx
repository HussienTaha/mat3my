import { Component, type ReactNode } from "react";

interface State { hasError: boolean }

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="flex min-h-screen items-center justify-center bg-stone-950 px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-stone-50">حصلت مشكلة غير متوقعة</h1>
          <p className="mt-2 text-stone-400">حدّث الصفحة، ولو المشكلة فضلت موجودة كلم الأدمن.</p>
          <button onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-amber-500 px-6 py-3 font-bold text-stone-950">
            تحديث الصفحة
          </button>
        </div>
      </main>
    );
  }
}
