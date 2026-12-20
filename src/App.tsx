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
import { PembelianBaruPage } from './pages/PembelianBaruPage';
import { RiwayatPembelianPage } from './pages/RiwayatPembelianPage';
import { DetailPembelianPage } from './pages/DetailPembelianPage';
import { PenjualanBaruPage } from './pages/PenjualanBaruPage';
import { RiwayatPenjualanPage } from './pages/RiwayatPenjualanPage';
import { DetailTransaksiPage } from './pages/DetailTransaksiPage';
import { PratinjauNotaPage } from './pages/PratinjauNotaPage';
import { KeuanganPage } from './pages/KeuanganPage';
import { LaporanPage } from './pages/LaporanPage';
import { PengaturanPage } from './pages/PengaturanPage';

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
              <Route path="/pembelian/baru" element={<PembelianBaruPage />} />
              <Route path="/pembelian" element={<RiwayatPembelianPage />} />
              <Route path="/pembelian/supplier" element={<SupplierPage />} />
              <Route path="/pembelian/:id" element={<DetailPembelianPage />} />

              {/* Penjualan */}
              <Route path="/penjualan/baru" element={<PenjualanBaruPage />} />
              <Route path="/penjualan" element={<RiwayatPenjualanPage />} />
              <Route path="/penjualan/:id" element={<DetailTransaksiPage />} />
              <Route path="/penjualan/:id/nota" element={<PratinjauNotaPage />} />

              {/* Pelanggan */}
              <Route path="/pelanggan" element={<PelangganPage />} />
              <Route path="/pelanggan/:id" element={<PelangganDetailPage />} />

              {/* Keuangan, Laporan, Pengaturan */}
              <Route path="/keuangan" element={<KeuanganPage />} />
              <Route path="/laporan" element={<LaporanPage />} />
              <Route path="/pengaturan" element={<PengaturanPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
