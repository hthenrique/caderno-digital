import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminLayout } from './components/AdminLayout';
import { PublicLookupPage } from './pages/PublicLookupPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminSetupPage } from './pages/AdminSetupPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminCustomersPage } from './pages/AdminCustomersPage';
import { AdminProductsPage } from './pages/AdminProductsPage';
import { AdminOrdersPage } from './pages/AdminOrdersPage';
import { AdminNewOrderStep1Page } from './pages/AdminNewOrderStep1Page';
import { AdminNewOrderStep2Page } from './pages/AdminNewOrderStep2Page';
import { AdminSettingsPage } from './pages/AdminSettingsPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PublicLookupPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/setup" element={<AdminSetupPage />} />

          <Route path="/admin" element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="pedidos" element={<AdminOrdersPage />} />
              <Route path="pedidos/novo" element={<AdminNewOrderStep1Page />} />
              <Route path="pedidos/novo/clientes" element={<AdminNewOrderStep2Page />} />
              <Route path="produtos" element={<AdminProductsPage />} />
              <Route path="clientes" element={<AdminCustomersPage />} />
              <Route path="configuracoes" element={<AdminSettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
