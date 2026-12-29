import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, ProtectedRoute, PublicOnlyRoute } from '@/auth/AuthContext';
import { ToastProvider } from '@/components/ui/Toast';
import { AppShell } from '@/layout/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ProductsPage } from '@/features/products/ProductsPage';
import { BrandsPage } from '@/features/brands/BrandsPage';
import { ModelsPage } from '@/features/models/ModelsPage';
import { ColorsPage } from '@/features/colors/ColorsPage';
import { ImportsPage } from '@/features/imports/ImportsPage';
import { SalesPage } from '@/features/sales/SalesPage';
import { SaleDetailsPage } from '@/features/saleDetails/SaleDetailsPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { UsersPage } from '@/features/users/UsersPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { NotFoundPage } from '@/features/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="brands" element={<BrandsPage />} />
              <Route path="models" element={<ModelsPage />} />
              <Route path="colors" element={<ColorsPage />} />
              <Route
                path="imports"
                element={
                  <ProtectedRoute roles={['ADMIN', 'STAFF']}>
                    <ImportsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="sales" element={<SalesPage />} />
              <Route path="sale-details" element={<SaleDetailsPage />} />
              <Route
                path="reports"
                element={
                  <ProtectedRoute roles={['ADMIN', 'STAFF']}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="users"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <UsersPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
