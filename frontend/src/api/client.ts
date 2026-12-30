import axios from "axios";

export const api = axios.create({ baseURL: "/api", withCredentials: true });

let refreshing: Promise<boolean> | null = null;

// On 401, try the refresh cookie once, then replay the request.
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || original._retried || original.url?.includes("/auth/")) {
      throw error;
    }
    original._retried = true;
    refreshing ??= api.post("/auth/refresh").then(() => true).catch(() => false)
      .finally(() => { refreshing = null; });
    if (await refreshing) return api(original);
    throw error;
  },
);

const arabicMessages: Record<string, string> = {
  "Name already exists": "الاسم ده موجود قبل كده، اختار اسم تاني",
  "Archive or move the category items first": "أرشف أصناف التصنيف أو انقلها لتصنيف تاني الأول",
  "Archive the item first": "أرشف الصنف الأول قبل الحذف النهائي",
  "Invalid credentials": "اسم المستخدم أو كلمة المرور غلط",
  "Stock cannot go below zero": "الكمية أكبر من اللي في المخزون",
  "Table session is not open": "جلسة الترابيزة مش مفتوحة، كلم الويتر",
  "Session already closed or paid": "الجلسة اتقفلت أو اتدفعت خلاص من حد تاني",
  "Order already paid": "الأوردر ده اتدفع خلاص",
  "Order is cancelled": "الأوردر ده ملغي ومينفعش يتدفع",
  "Order already updated by someone else": "الأوردر اتحدث خلاص من حد تاني، حدّث الصفحة",
  "Orders still in kitchen, wait until served": "لسه فيه أوردرات في المطبخ، استنى لما تتقدم للزبون الأول",
  "Session code is required or wrong": "كود الجلسة غلط، اطلبه من الويتر اللي فتح الترابيزة",
  "No orders on this table yet": "الترابيزة دي لسه مفيش عليها أوردرات، استنى الزبون يطلب الأول",
  "Table has unpaid orders, pay from cashier first": "الترابيزة عليها أوردرات لسه ما اتدفعتش، ادفع من الكاشير الأول",
  "Too many orders, wait a minute": "أوردرات كتير ورا بعض، استنى دقيقة",
};

export function apiErrorMessage(err: unknown, fallback = "حصلت مشكلة، حاول تاني"): string {
  if (axios.isAxiosError(err)) {
    const message: string | undefined = err.response?.data?.message;
    if (!message) return fallback;
    if (message === "Validation error") {
      const fields = err.response?.data?.errors ?? {};
      if (fields.password) return "كلمة السر لازم تبقى 8 حروف أو أكتر";
      if (fields.username) return "اسم المستخدم لازم يبقى 3 حروف إنجليزي أو أرقام على الأقل";
      if (fields.pin) return "الرقم السري لازم يبقى 4 أرقام";
      if (fields.name) return "الاسم قصير أوي";
      if (fields.email) return "الإيميل مش مظبوط";
      return "فيه بيانات ناقصة أو مش مظبوطة، راجع الخانات";
    }
    if (message.startsWith("Out of stock:")) return `خلص من المخزون: ${message.slice("Out of stock:".length).trim()}`;
    return arabicMessages[message] ?? message;
  }
  return fallback;
}
