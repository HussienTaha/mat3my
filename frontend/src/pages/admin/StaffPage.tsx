import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2, Plus, UserX, UserCheck } from "lucide-react";
import { api, apiErrorMessage } from "../../api/client";
import { roleLabels, type Role, type User } from "../../types/auth";

const roles = Object.keys(roleLabels) as Role[];

export default function StaffPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ username: "", name: "", password: "", pin: "", role: "WAITER" as Role });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/users");
      setUsers(res.data.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function createUser(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/users", { ...form, pin: form.pin || undefined });
      setForm({ username: "", name: "", password: "", pin: "", role: "WAITER" });
      setShowForm(false);
      await load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(user: User) {
    try {
      await api.patch(`/users/${user.id}`, { isActive: !user.isActive });
      await load();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  const inputClass = "w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 outline-none focus:border-amber-500";

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900">الموظفين</h1>
        <button onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 font-bold text-stone-950 hover:bg-amber-400">
          <Plus size={18} /> موظف جديد
        </button>
      </div>

      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {showForm && (
        <form onSubmit={createUser} className="mb-6 grid gap-3 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2">
          <input required placeholder="الاسم" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
          <input required placeholder="اسم المستخدم" dir="ltr" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className={`${inputClass} text-left`} />
          <input required type="password" placeholder="كلمة مرور مؤقتة (8+)" dir="ltr" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={`${inputClass} text-left`} />
          <input placeholder="PIN اختياري (4 أرقام)" dir="ltr" inputMode="numeric" value={form.pin}
            onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "").slice(0, 4) })} className={`${inputClass} text-left`} />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })} className={inputClass}>
            {roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
          </select>
          <button disabled={busy} className="flex items-center justify-center gap-2 rounded-xl bg-stone-950 py-2.5 font-bold text-white disabled:opacity-60">
            {busy && <Loader2 className="animate-spin" size={18} />} إنشاء الموظف
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-stone-400" size={32} /></div>
      ) : users.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-stone-500">مفيش موظفين لسه، ضيف أول موظف.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[560px] text-right text-sm">
            <thead className="border-b border-stone-200 text-stone-500">
              <tr>
                <th className="px-4 py-3 font-medium">الموظف</th>
                <th className="px-4 py-3 font-medium">الدور</th>
                <th className="px-4 py-3 font-medium">الحالة</th>
                <th className="px-4 py-3 font-medium">إجراء</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-900">{u.name}</p>
                    <p className="text-xs text-stone-400" dir="ltr">{u.username}</p>
                  </td>
                  <td className="px-4 py-3">{roleLabels[u.role]}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${u.isActive ? "bg-green-100 text-green-800" : "bg-stone-200 text-stone-600"}`}>
                      {u.isActive ? "نشط" : "معطل"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleActive(u)} title={u.isActive ? "تعطيل" : "تفعيل"}
                      className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900">
                      {u.isActive ? <UserX size={18} /> : <UserCheck size={18} />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
