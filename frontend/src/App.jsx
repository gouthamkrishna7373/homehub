import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import AuthPage from "./pages/Auth";
import RoleSelect from "./pages/RoleSelect";
import CompanyDashboard from "./pages/CompanyDashboard";
import ProductForm from "./pages/ProductForm";
import Search from "./pages/Search";
import Compare from "./pages/Compare";
import OwnerDashboard from "./pages/OwnerDashboard";
import ProductDetails from "./pages/ProductDetails";
import AdminDashboard from "./pages/AdminDashboard";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/role" element={<ProtectedRoute><RoleSelect /></ProtectedRoute>} />
        <Route path="/company" element={<ProtectedRoute roles={["company_owner", "admin"]}><CompanyDashboard /></ProtectedRoute>} />
        <Route path="/company/product/new" element={<ProtectedRoute roles={["company_owner", "admin"]}><ProductForm /></ProtectedRoute>} />
        <Route path="/search" element={<ProtectedRoute roles={["home_owner", "admin"]}><Search /></ProtectedRoute>} />
        <Route path="/compare" element={<ProtectedRoute roles={["home_owner", "admin"]}><Compare /></ProtectedRoute>} />
        <Route path="/owner" element={<ProtectedRoute roles={["home_owner", "admin"]}><OwnerDashboard /></ProtectedRoute>} />
        <Route path="/product/:id" element={<ProtectedRoute roles={["home_owner", "admin"]}><ProductDetails /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
