import { BrowserRouter, Route, Routes } from 'react-router-dom';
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
import { NotFoundPage } from '@/features/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="brands" element={<BrandsPage />} />
            <Route path="models" element={<ModelsPage />} />
            <Route path="colors" element={<ColorsPage />} />
            <Route path="imports" element={<ImportsPage />} />
            <Route path="sales" element={<SalesPage />} />
            <Route path="sale-details" element={<SaleDetailsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  );
}
