import { useAuth } from "../../context/AuthContext";
import { roleLabels } from "../../types/auth";

export default function DashboardPage() {
  const { user } = useAuth();
  return (
    <div>
      <h1 className="text-2xl font-bold text-stone-900">أهلًا {user?.name} 👋</h1>
      <p className="mt-1 text-stone-500">
        داخل كـ{user ? roleLabels[user.role] : ""}. دي بداية الداش بورد — كل Sprint هيضيف قسمه هنا:
        المنيو، الترابيزات، الأوردرات، المطبخ، الدفع، المخزون، والتقارير.
      </p>
      {user?.mustChangePassword && (
        <p role="alert" className="mt-4 rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">
          كلمة المرور الحالية مؤقتة، غيّرها من أول فرصة.
        </p>
      )}
    </div>
  );
}
