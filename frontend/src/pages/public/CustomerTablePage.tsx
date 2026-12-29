import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Armchair, Loader2 } from "lucide-react";
import { tablesService } from "../../services/tables.service";

export default function CustomerTablePage() {
  const { token } = useParams();
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [table, setTable] = useState<{ number: number; name: string | null; sessionOpen: boolean } | null>(null);

  useEffect(() => {
    if (!token) { setState("error"); return; }
    tablesService.publicByToken(token)
      .then((data) => { setTable(data); setState("ok"); })
      .catch(() => setState("error"));
  }, [token]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-950 px-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-8 text-center shadow-xl">
        {state === "loading" && <Loader2 className="mx-auto animate-spin text-amber-500" size={36} />}
        {state === "error" && (
          <>
            <h1 className="text-xl font-extrabold text-stone-900">الكود ده مش شغال</h1>
            <p className="mt-2 text-stone-500">اطلب من الويتر يساعدك، أو امسح الكود اللي على الترابيزة تاني.</p>
          </>
        )}
        {state === "ok" && table && (
          <>
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-100 text-amber-700">
              <Armchair size={32} />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-stone-900">أهلًا بيك على ترابيزة {table.number}</h1>
            <p className="mt-2 text-stone-500">
              {table.sessionOpen
                ? "جلستك مفتوحة، المنيو والطلب هيوصلوا هنا قريب."
                : "استنى الويتر يفتح جلستك عشان تقدر تطلب."}
            </p>
          </>
        )}
      </div>
    </main>
  );
}
