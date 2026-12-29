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

export function apiErrorMessage(err: unknown, fallback = "حصلت مشكلة، حاول تاني"): string {
  if (axios.isAxiosError(err)) return err.response?.data?.message ?? fallback;
  return fallback;
}
