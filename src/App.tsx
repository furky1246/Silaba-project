import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './components/layout/MainLayout';
import { LoginPage } from './pages/LoginPage';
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
              <Route path="/" element={<PlaceholderPage />} />

              {/* Barang */}
              <Route path="/barang" element={<PlaceholderPage />} />
              <Route path="/barang/stok" element={<PlaceholderPage />} />

              {/* Pembelian */}
              <Route path="/pembelian/baru" element={<PlaceholderPage />} />
              <Route path="/pembelian" element={<PlaceholderPage />} />
              <Route path="/pembelian/supplier" element={<PlaceholderPage />} />
              <Route path="/pembelian/:id" element={<PlaceholderPage />} />

              {/* Penjualan */}
              <Route path="/penjualan/baru" element={<PlaceholderPage />} />
              <Route path="/penjualan" element={<PlaceholderPage />} />
              <Route path="/penjualan/:id" element={<PlaceholderPage />} />
              <Route path="/penjualan/:id/nota" element={<PlaceholderPage />} />

              {/* Pelanggan */}
              <Route path="/pelanggan" element={<PlaceholderPage />} />
              <Route path="/pelanggan/:id" element={<PlaceholderPage />} />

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
