import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Boxes,
  Plus,
  ReceiptText,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import api from '../lib/api';
import type { ApiSuccessResponse } from '../types/auth';

interface DashboardRingkasan {
  omzet_hari_ini: number;
  laba_hari_ini: number;
  jumlah_penjualan_hari_ini: number;
  total_stok_saat_ini: number;
}

interface DashboardTransaksiItem {
  id_penjualan: number;
  no_nota: string;
  tanggal: string;
  jumlah: number;
  harga_jual_per_dus: number | string;
  metode_pembayaran: 'Cash' | 'Transfer';
  omzet: number | string;
  laba: number | string;
  pelanggan?: {
    id_pelanggan: number;
    nama_toko: string;
  };
  barang?: {
    id_barang: number;
    nama_barang: string;
  };
}

interface DashboardData {
  tanggal: string;
  ringkasan: DashboardRingkasan;
  transaksi_terbaru: DashboardTransaksiItem[];
}

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('id-ID');

function formatCurrency(value: number | string | undefined): string {
  return currencyFormatter.format(Number(value ?? 0));
}

function formatDate(dateString: string | undefined): string {
  if (!dateString) return '-';
  const parsed = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let isActive = true;

    api
      .get<ApiSuccessResponse<DashboardData>>('/dashboard')
      .then((response) => {
        if (!isActive) return;
        setData(response.data.data);
        setStatusMessage(response.data.message ?? null);
        setErrorMessage(null);
      })
      .catch(() => {
        if (!isActive) return;
        setErrorMessage(
          'Gagal memuat ringkasan dashboard. Pastikan server API sedang berjalan.',
        );
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [reloadNonce]);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const ringkasan = data?.ringkasan ?? {
    omzet_hari_ini: 0,
    laba_hari_ini: 0,
    jumlah_penjualan_hari_ini: 0,
    total_stok_saat_ini: 0,
  };
  const transaksiTerbaru = data?.transaksi_terbaru ?? [];
  const hasTodaySales = ringkasan.jumlah_penjualan_hari_ini > 0;

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      {/* Top Bar: Context & Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[13px] leading-[18px] text-text-secondary">
            Ringkasan operasional Toko Putra Sentosa
            {data?.tanggal ? ` · ${formatDate(data.tanggal)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/pembelian/baru"
            className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-text-primary hover:border-primary hover:text-primary transition-colors shadow-card"
          >
            <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Pembelian Baru</span>
          </Link>
          <Link
            to="/penjualan/baru"
            className="inline-flex items-center gap-1.5 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-white transition-colors shadow-card"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Penjualan Baru</span>
          </Link>
        </div>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger-border bg-danger-soft px-4 py-3 text-[13.5px] leading-[20px] text-danger"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 rounded-control border border-danger-border bg-surface px-3 py-1 text-[12.5px] font-semibold text-danger hover:bg-danger-soft transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat ulang</span>
          </button>
        </div>
      )}

      {/* KPI Summary Cards (UC-11) */}
      <section
        aria-label="Ringkasan usaha hari ini"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {/* Omzet Hari Ini */}
        <article className="bg-surface border border-border rounded-card shadow-card p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] leading-[16px] font-semibold text-text-secondary">
              Omzet Hari Ini
            </span>
            <span className="h-8 w-8 rounded-control bg-primary-soft text-primary flex items-center justify-center shrink-0">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {isLoading ? (
            <div className="h-7 w-32 rounded bg-surface-muted animate-pulse" />
          ) : (
            <p className="text-[22px] leading-[28px] font-bold tracking-[-0.02em] text-text-primary tabular-nums">
              {formatCurrency(ringkasan.omzet_hari_ini)}
            </p>
          )}
          <p className="text-[12px] leading-[16px] text-text-secondary">
            {hasTodaySales ? 'Total penjualan lunas hari ini' : 'Belum ada transaksi hari ini'}
          </p>
        </article>

        {/* Laba Hari Ini */}
        <article className="bg-surface border border-border rounded-card shadow-card p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] leading-[16px] font-semibold text-text-secondary">
              Laba Hari Ini
            </span>
            <span className="h-8 w-8 rounded-control bg-success-soft text-success flex items-center justify-center shrink-0">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {isLoading ? (
            <div className="h-7 w-28 rounded bg-surface-muted animate-pulse" />
          ) : (
            <p className="text-[22px] leading-[28px] font-bold tracking-[-0.02em] text-success tabular-nums">
              {formatCurrency(ringkasan.laba_hari_ini)}
            </p>
          )}
          <p className="text-[12px] leading-[16px] text-text-secondary">
            Omzet dikurangi total HPP FIFO
          </p>
        </article>

        {/* Penjualan Hari Ini */}
        <article className="bg-surface border border-border rounded-card shadow-card p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] leading-[16px] font-semibold text-text-secondary">
              Penjualan Hari Ini
            </span>
            <span className="h-8 w-8 rounded-control bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
              <ReceiptText className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {isLoading ? (
            <div className="h-7 w-20 rounded bg-surface-muted animate-pulse" />
          ) : (
            <p className="text-[22px] leading-[28px] font-bold tracking-[-0.02em] text-text-primary tabular-nums">
              {numberFormatter.format(ringkasan.jumlah_penjualan_hari_ini)}{' '}
              <span className="text-[13px] font-medium text-text-secondary">transaksi</span>
            </p>
          )}
          <p className="text-[12px] leading-[16px] text-text-secondary">
            Nota terbit pada hari berjalan
          </p>
        </article>

        {/* Total Stok Saat Ini */}
        <article className="bg-surface border border-border rounded-card shadow-card p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] leading-[16px] font-semibold text-text-secondary">
              Total Stok Saat Ini
            </span>
            <span className="h-8 w-8 rounded-control bg-primary-soft text-primary flex items-center justify-center shrink-0">
              <Boxes className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {isLoading ? (
            <div className="h-7 w-24 rounded bg-surface-muted animate-pulse" />
          ) : (
            <p className="text-[22px] leading-[28px] font-bold tracking-[-0.02em] text-text-primary tabular-nums">
              {numberFormatter.format(ringkasan.total_stok_saat_ini)}{' '}
              <span className="text-[13px] font-medium text-text-secondary">dus</span>
            </p>
          )}
          <Link
            to="/barang/stok"
            className="text-[12px] leading-[16px] font-semibold text-primary hover:underline"
          >
            Lihat rincian Stok &amp; Batch
          </Link>
        </article>
      </section>

      {/* Info Notice when no sales today */}
      {!isLoading && !errorMessage && !hasTodaySales && statusMessage && (
        <div className="rounded-control border border-border-subtle bg-surface px-4 py-2.5 text-[13px] leading-[18px] text-text-secondary">
          {statusMessage} Total stok yang tersedia tetap ditampilkan berdasarkan sisa seluruh batch.
        </div>
      )}

      {/* Transaksi Terbaru Table */}
      <section
        aria-labelledby="recent-transactions-heading"
        className="bg-surface border border-border rounded-card shadow-card overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-border-subtle flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="recent-transactions-heading"
              className="text-[16px] leading-[22px] font-bold text-text-primary"
            >
              Transaksi Terbaru
            </h2>
            <p className="text-[12.5px] leading-[17px] text-text-secondary">
              Maksimal 5 transaksi penjualan terakhir lintas tanggal
            </p>
          </div>
          <Link
            to="/penjualan"
            className="text-[13px] leading-[18px] font-semibold text-primary hover:underline"
          >
            Lihat Riwayat Penjualan
          </Link>
        </div>

        {isLoading ? (
          <div className="p-5 flex flex-col gap-3">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-10 w-full rounded-control bg-surface-muted animate-pulse"
              />
            ))}
          </div>
        ) : transaksiTerbaru.length === 0 ? (
          <div className="px-5 py-10 text-center flex flex-col items-center gap-2">
            <p className="text-[14px] leading-[20px] font-semibold text-text-primary">
              Belum ada transaksi penjualan
            </p>
            <p className="text-[13px] leading-[18px] text-text-secondary max-w-md">
              Catat transaksi melalui menu Penjualan Baru untuk mulai melihat ringkasan omzet dan laba di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[12px] leading-[16px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  <th className="px-5 py-3">No. Nota</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Pelanggan</th>
                  <th className="px-4 py-3">Barang</th>
                  <th className="px-4 py-3 text-right">Jumlah</th>
                  <th className="px-4 py-3">Metode</th>
                  <th className="px-4 py-3 text-right">Omzet</th>
                  <th className="px-5 py-3 text-right">Laba</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-[13.5px] leading-[20px]">
                {transaksiTerbaru.map((trx) => (
                  <tr
                    key={trx.id_penjualan}
                    className="hover:bg-canvas/60 transition-colors"
                  >
                    <td className="px-5 py-3 font-semibold text-primary whitespace-nowrap tabular-nums">
                      <Link
                        to={`/penjualan/${trx.id_penjualan}`}
                        className="hover:underline"
                      >
                        {trx.no_nota}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-text-secondary whitespace-nowrap tabular-nums">
                      {formatDate(trx.tanggal)}
                    </td>
                    <td className="px-4 py-3 font-medium text-text-primary">
                      {trx.pelanggan?.nama_toko ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      {trx.barang?.nama_barang ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-text-primary whitespace-nowrap tabular-nums">
                      {numberFormatter.format(trx.jumlah)} dus
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-badge text-[11.5px] leading-[16px] font-semibold ${
                          trx.metode_pembayaran === 'Transfer'
                            ? 'bg-primary-soft text-primary'
                            : 'bg-surface-muted text-text-secondary'
                        }`}
                      >
                        {trx.metode_pembayaran}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-text-primary whitespace-nowrap tabular-nums">
                      {formatCurrency(trx.omzet)}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-success whitespace-nowrap tabular-nums">
                      {formatCurrency(trx.laba)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
