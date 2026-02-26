import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import AuthLayout from "../layouts/AuthLayout";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import CashierLayout from "../layouts/CashierLayout";
import AdminLayout from "../layouts/AdminLayout";
import AdminDashboard from "../pages/admin/AdminDashboard";
import PrivateRoute from "./PrivateRoute";
import CashierDashboard from "../pages/cashier/CashierDashboard";
import Users from "../pages/admin/Users";
import Products from "../pages/admin/Products";
import Categories from "../pages/admin/Categories";
import Sales from "../pages/admin/Sales";
import Reports from "../pages/admin/Reports";
import Sizes from "../pages/admin/Size";
import Product from "../pages/cashier/Product";
import SalesHistory from "../pages/cashier/SalesHistory";
import DailyReport from "../pages/cashier/DailyReport";

export default function AppRoutes() {
  return (
      <Routes>
        {/* Auth routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* Cashier routes protected by role */}
        <Route element={<PrivateRoute allowedRoles={["cashier"]} />}>
          <Route element={<CashierLayout />}>
            {/* <Route path="/cashier" element={<CashierDashboard/>} /> */}
            <Route path="/cashier/products" element={<Product/>} />
            <Route path="/cashier/orders" element={<SalesHistory/>} />
            <Route path="/cashier/dailyReport" element={<DailyReport/>} />
          </Route>
        </Route>

        {/* Admin routes protected by role */}
        <Route element={<PrivateRoute allowedRoles={["admin"]} />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<Users/>} />
            <Route path="/admin/categories" element={<Categories/>} />
            <Route path="/admin/sizes" element={<Sizes/>} />
            <Route path="/admin/products" element={<Products/>} />
            <Route path="/admin/sales" element={<Sales/>} />
            <Route path="/admin/reports" element={<Reports/>} />
          </Route>
        </Route>

        {/* Redirect unknown routes to login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
  );
}
