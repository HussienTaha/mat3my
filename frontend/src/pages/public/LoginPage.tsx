import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { ChefHat, KeyRound, Loader2 } from "lucide-react";
import { api } from "../../api/client";
import { apiErrorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

export default function LoginPage() {
  const [brand, setBrand] = useState<{ name: string; logoUrl: string | null }>({ name: "مطعمي", logoUrl: null });
  useEffect(() => {
    api.get("/public/branding").then((res) => {
      setBrand({ name: res.data.data.restaurantName ?? "مطعمي", logoUrl: res.data.data.logoUrl ?? null });
    }).catch(() => {});
  }, []);
  const { login, pinLogin } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"password" | "pin">("password");
  const [username, setUsername] = useState("");
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "password") await login(username, secret);
      else await pinLogin(username, secret);
      navigate("/", { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err, "بيانات الدخول مش صح"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(800px_500px_at_50%_-10%,rgba(245,158,11,0.22),transparent_60%),#0c0a09] px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl bg-amber-500 text-stone-950 shadow-2xl shadow-amber-500/20 ring-1 ring-amber-400/40">
            {brand.logoUrl ? <img src={brand.logoUrl} alt="لوجو المطعم" className="h-full w-full rounded-2xl object-cover" /> : <ChefHat size={34} />}
          </div>
          <h1 className="text-3xl font-bold text-stone-50">{brand.name}</h1>
          <p className="mt-1 text-sm text-stone-400">دخول الموظفين</p>
        </div>

        <div className="rounded-2xl bg-stone-900 p-6 shadow-xl ring-1 ring-stone-800">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-stone-800 p-1">
            <button type="button" onClick={() => setMode("password")}
              className={`rounded-lg py-2 text-sm font-medium ${mode === "password" ? "bg-amber-500 text-stone-950" : "text-stone-300"}`}>
              كلمة المرور
            </button>
            <button type="button" onClick={() => setMode("pin")}
              className={`rounded-lg py-2 text-sm font-medium ${mode === "pin" ? "bg-amber-500 text-stone-950" : "text-stone-300"}`}>
              PIN سريع
            </button>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="mb-1 block text-sm text-stone-300">اسم المستخدم</label>
              <input id="username" value={username} onChange={(e) => setUsername(e.target.value)}
                required autoComplete="username" dir="ltr"
                className="w-full rounded-xl border border-stone-700 bg-stone-800 px-4 py-3 text-left text-stone-50 outline-none focus:border-amber-500" />
            </div>
            <div>
              <label htmlFor="secret" className="mb-1 block text-sm text-stone-300">
                {mode === "password" ? "كلمة المرور" : "PIN (4 أرقام)"}
              </label>
              <input id="secret" type="password" value={secret}
                onChange={(e) => setSecret(mode === "pin" ? e.target.value.replace(/\D/g, "").slice(0, 4) : e.target.value)}
                required inputMode={mode === "pin" ? "numeric" : undefined}
                autoComplete={mode === "password" ? "current-password" : "off"} dir="ltr"
                className="w-full rounded-xl border border-stone-700 bg-stone-800 px-4 py-3 text-left text-stone-50 outline-none focus:border-amber-500" />
            </div>
            {error && <p role="alert" className="rounded-xl bg-red-950 px-4 py-3 text-sm text-red-300">{error}</p>}
            <button disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 font-bold text-stone-950 transition hover:bg-amber-400 disabled:opacity-60">
              {busy ? <Loader2 className="animate-spin" size={20} /> : <KeyRound size={20} />}
              دخول
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
