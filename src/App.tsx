import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './components/layout/MainLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { BarangPage } from './pages/BarangPage';
import { StokBatchPage } from './pages/StokBatchPage';
import { SupplierPage } from './pages/SupplierPage';
import { PelangganPage } from './pages/PelangganPage';
import { PelangganDetailPage } from './pages/PelangganDetailPage';
import { PlaceholderPage } from './pages/PlaceholderPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              {/* Dashboard */}
              <Route path="/" element={<DashboardPage />} />

              {/* Barang */}
              <Route path="/barang" element={<BarangPage />} />
              <Route path="/barang/stok" element={<StokBatchPage />} />

              {/* Pembelian */}
              <Route path="/pembelian/baru" element={<PlaceholderPage />} />
              <Route path="/pembelian" element={<PlaceholderPage />} />
              <Route path="/pembelian/supplier" element={<SupplierPage />} />
              <Route path="/pembelian/:id" element={<PlaceholderPage />} />

              {/* Penjualan */}
              <Route path="/penjualan/baru" element={<PlaceholderPage />} />
              <Route path="/penjualan" element={<PlaceholderPage />} />
              <Route path="/penjualan/:id" element={<PlaceholderPage />} />
              <Route path="/penjualan/:id/nota" element={<PlaceholderPage />} />

              {/* Pelanggan */}
              <Route path="/pelanggan" element={<PelangganPage />} />
              <Route path="/pelanggan/:id" element={<PelangganDetailPage />} />

              {/* Keuangan, Laporan, Pengaturan */}
              <Route path="/keuangan" element={<PlaceholderPage />} />
              <Route path="/laporan" element={<PlaceholderPage />} />
              <Route path="/pengaturan" element={<PlaceholderPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
