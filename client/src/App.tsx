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
import { ProductPerformance } from "./pages/ProductPerformance";
import { CatalogSettings } from "./pages/CatalogSettings";
import { Orders } from "./pages/Orders";
import { OrderCreate } from "./pages/OrderCreate";
import { OrderDetail } from "./pages/OrderDetail";
import { OrderEditItems } from "./pages/OrderEditItems";
import { Returns } from "./pages/Returns";
import { Analytics } from "./pages/Analytics";
import { Reports } from "./pages/Reports";
import { SalesReport } from "./pages/reports/SalesReport";
import { RevenueReport } from "./pages/reports/RevenueReport";
import { CustomerReport } from "./pages/reports/CustomerReport";
import { ProductReport } from "./pages/reports/ProductReport";
import { KpiDashboard } from "./pages/KpiDashboard";
import { Forecasting } from "./pages/Forecasting";
import { Notifications } from "./pages/Notifications";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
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
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
