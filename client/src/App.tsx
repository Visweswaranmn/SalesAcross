import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AppLayout } from "./layouts/AppLayout";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { Dashboard } from "./pages/Dashboard";
import { Customers } from "./pages/Customers";
import { CustomerCreate } from "./pages/CustomerCreate";
import { CustomerDetail } from "./pages/CustomerDetail";
import { CustomerEdit } from "./pages/CustomerEdit";
import { Products } from "./pages/Products";
import { ProductCreate } from "./pages/ProductCreate";
import { ProductDetail } from "./pages/ProductDetail";
import { ProductEdit } from "./pages/ProductEdit";
import { CatalogSettings } from "./pages/CatalogSettings";
import { Orders } from "./pages/Orders";
import { OrderCreate } from "./pages/OrderCreate";
import { OrderDetail } from "./pages/OrderDetail";
import { OrderEditItems } from "./pages/OrderEditItems";
import { Returns } from "./pages/Returns";
import { Reports } from "./pages/Reports";
import { Notifications } from "./pages/Notifications";

const ProductPerformance = lazy(() => import("./pages/ProductPerformance").then((m) => ({ default: m.ProductPerformance })));
const Analytics = lazy(() => import("./pages/Analytics").then((m) => ({ default: m.Analytics })));
const SalesReport = lazy(() => import("./pages/reports/SalesReport").then((m) => ({ default: m.SalesReport })));
const RevenueReport = lazy(() => import("./pages/reports/RevenueReport").then((m) => ({ default: m.RevenueReport })));
const CustomerReport = lazy(() => import("./pages/reports/CustomerReport").then((m) => ({ default: m.CustomerReport })));
const ProductReport = lazy(() => import("./pages/reports/ProductReport").then((m) => ({ default: m.ProductReport })));
const KpiDashboard = lazy(() => import("./pages/KpiDashboard").then((m) => ({ default: m.KpiDashboard })));
const Forecasting = lazy(() => import("./pages/Forecasting").then((m) => ({ default: m.Forecasting })));

function RouteFallback() {
  return (
    <div className="flex h-64 items-center justify-center">
      <div className="size-8 animate-spin rounded-full border-2 border-border border-t-primary-600" />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<Dashboard />} />

                <Route path="/customers" element={<Customers />} />
                <Route path="/customers/new" element={<CustomerCreate />} />
                <Route path="/customers/:id" element={<CustomerDetail />} />

                <Route path="/products" element={<Products />} />
                <Route path="/products/performance" element={<ProductPerformance />} />
                <Route path="/products/:id" element={<ProductDetail />} />

                <Route path="/orders" element={<Orders />} />
                <Route path="/orders/new" element={<OrderCreate />} />
                <Route path="/orders/:id" element={<OrderDetail />} />
                <Route path="/orders/:id/edit" element={<OrderEditItems />} />

                <Route path="/returns" element={<Returns />} />
                <Route path="/analytics" element={<Analytics />} />

                <Route path="/reports" element={<Reports />} />
                <Route path="/reports/sales" element={<SalesReport />} />
                <Route path="/reports/revenue" element={<RevenueReport />} />
                <Route path="/reports/customers" element={<CustomerReport />} />
                <Route path="/reports/products" element={<ProductReport />} />

                <Route path="/kpis" element={<KpiDashboard />} />
                <Route path="/forecasting" element={<Forecasting />} />
                <Route path="/notifications" element={<Notifications />} />

                <Route element={<ProtectedRoute allowedRoles={["admin", "sales_manager"]} />}>
                  <Route path="/customers/:id/edit" element={<CustomerEdit />} />
                  <Route path="/products/new" element={<ProductCreate />} />
                  <Route path="/products/:id/edit" element={<ProductEdit />} />
                  <Route path="/products/catalog" element={<CatalogSettings />} />
                </Route>
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
