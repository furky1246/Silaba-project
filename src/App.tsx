import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './components/layout/MainLayout';
import { HalamanLogin } from './pages/HalamanLogin';
import { HalamanDashboard } from './pages/HalamanDashboard';
import { HalamanDataBarang } from './pages/HalamanDataBarang';
import { HalamanStokDanBatch } from './pages/HalamanStokDanBatch';
import { HalamanDataSupplier } from './pages/HalamanDataSupplier';
import { HalamanDataPelanggan } from './pages/HalamanDataPelanggan';
import { HalamanPembelianBaru } from './pages/HalamanPembelianBaru';
import { HalamanRiwayatPembelian } from './pages/HalamanRiwayatPembelian';
import { HalamanPenjualanBaru } from './pages/HalamanPenjualanBaru';
import { HalamanRiwayatPenjualan } from './pages/HalamanRiwayatPenjualan';
import { HalamanDetailTransaksi } from './pages/HalamanDetailTransaksi';
import { HalamanPratinjauNota } from './pages/HalamanPratinjauNota';
import { HalamanKeuangan } from './pages/HalamanKeuangan';
import { HalamanLaporan } from './pages/HalamanLaporan';
import { HalamanPengaturan } from './pages/HalamanPengaturan';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<HalamanLogin />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              {/* Dashboard */}
              <Route path="/" element={<HalamanDashboard />} />

              {/* Barang */}
              <Route path="/barang" element={<HalamanDataBarang />} />
              <Route path="/barang/stok" element={<HalamanStokDanBatch />} />

              {/* Pembelian */}
              <Route path="/pembelian/baru" element={<HalamanPembelianBaru />} />
              <Route path="/pembelian" element={<HalamanRiwayatPembelian />} />
              <Route path="/pembelian/supplier" element={<HalamanDataSupplier />} />
              <Route path="/pembelian/:id" element={<HalamanRiwayatPembelian />} />

              {/* Penjualan */}
              <Route path="/penjualan/baru" element={<HalamanPenjualanBaru />} />
              <Route path="/penjualan" element={<HalamanRiwayatPenjualan />} />
              <Route path="/penjualan/:id" element={<HalamanDetailTransaksi />} />
              <Route path="/penjualan/:id/nota" element={<HalamanPratinjauNota />} />

              {/* Pelanggan */}
              <Route path="/pelanggan" element={<HalamanDataPelanggan />} />
              <Route path="/pelanggan/:id" element={<HalamanDataPelanggan />} />

              {/* Keuangan, Laporan, Pengaturan */}
              <Route path="/keuangan" element={<HalamanKeuangan />} />
              <Route path="/laporan" element={<HalamanLaporan />} />
              <Route path="/pengaturan" element={<HalamanPengaturan />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
