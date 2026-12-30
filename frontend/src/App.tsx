import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import DashboardLayout from "./components/layout/DashboardLayout";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { canSee, type Role } from "./types/auth";

// Route-level code splitting: each admin page loads only when opened.
const LoginPage = lazy(() => import("./pages/public/LoginPage"));
const DashboardPage = lazy(() => import("./pages/admin/DashboardPage"));
const StaffPage = lazy(() => import("./pages/admin/StaffPage"));
const MenuPage = lazy(() => import("./pages/admin/MenuPage"));
const TablesPage = lazy(() => import("./pages/admin/TablesPage"));
const OrdersPage = lazy(() => import("./pages/admin/OrdersPage"));
const KitchenPage = lazy(() => import("./pages/admin/KitchenPage"));
const CashierPage = lazy(() => import("./pages/admin/CashierPage"));
const DeliveryPage = lazy(() => import("./pages/admin/DeliveryPage"));
const AccountsPage = lazy(() => import("./pages/admin/AccountsPage"));
const InventoryPage = lazy(() => import("./pages/admin/InventoryPage"));
const ReportsPage = lazy(() => import("./pages/admin/ReportsPage"));
const SettingsPage = lazy(() => import("./pages/admin/SettingsPage"));
const CustomerTablePage = lazy(() => import("./pages/public/CustomerTablePage"));

function FullSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-950" role="status" aria-label="جاري التحميل">
      <Loader2 className="animate-spin text-amber-500" size={36} />
    </div>
  );
}

function Protected({ children, roles, permission }: { children: ReactNode; roles?: Role[]; permission?: string }) {
  const { user, loading } = useAuth();
  if (loading) return <FullSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  const roleAllowed = !roles || roles.includes(user.role);
  if (permission ? !canSee(user, permission, roleAllowed) : !roleAllowed) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<FullSpinner />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/t/:token" element={<CustomerTablePage />} />
              <Route element={<Protected><DashboardLayout /></Protected>}>
                <Route index element={<DashboardPage />} />
                <Route path="staff" element={<Protected permission="staff" roles={["ADMIN", "MANAGER"]}><StaffPage /></Protected>} />
                <Route path="menu" element={<Protected permission="menu" roles={["ADMIN", "MANAGER"]}><MenuPage /></Protected>} />
                <Route path="tables" element={<Protected permission="tables" roles={["ADMIN", "MANAGER", "CASHIER", "WAITER"]}><TablesPage /></Protected>} />
                <Route path="orders" element={<Protected permission="orders" roles={["ADMIN", "MANAGER", "CASHIER", "WAITER", "KITCHEN"]}><OrdersPage /></Protected>} />
                <Route path="kitchen" element={<Protected permission="kitchen" roles={["ADMIN", "MANAGER", "KITCHEN"]}><KitchenPage /></Protected>} />
                <Route path="delivery" element={<Protected permission="delivery" roles={["ADMIN", "MANAGER", "CASHIER", "WAITER"]}><DeliveryPage /></Protected>} />
                <Route path="cashier" element={<Protected permission="cashier" roles={["ADMIN", "MANAGER", "CASHIER"]}><CashierPage /></Protected>} />
                <Route path="accounts" element={<Protected permission="accounts" roles={["ADMIN", "MANAGER"]}><AccountsPage /></Protected>} />
                <Route path="inventory" element={<Protected permission="inventory" roles={["ADMIN", "MANAGER"]}><InventoryPage /></Protected>} />
                <Route path="reports" element={<Protected permission="reports" roles={["ADMIN", "MANAGER"]}><ReportsPage /></Protected>} />
                <Route path="settings" element={<Protected permission="settings" roles={["ADMIN", "MANAGER"]}><SettingsPage /></Protected>} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
