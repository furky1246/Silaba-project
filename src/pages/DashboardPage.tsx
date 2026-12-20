import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Boxes,
  Plus,
  Printer,
  ReceiptText,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import api from '../lib/api';
import {
  extractApiError,
  formatNumber,
  formatRupiah,
  formatTanggal,
} from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import type { Barang, BatchStokItem, LaporanStokData } from '../types/master';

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
  total_hpp?: number | string;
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

interface StockPerBarangRow {
  id_barang: number;
  nama_barang: string;
  totalSisa: number;
  nilaiStok: number;
  activeBatchCount: number;
}

const LOW_STOCK_THRESHOLD = 10;

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [batchList, setBatchList] = useState<BatchStokItem[]>([]);
  const [barangList, setBarangList] = useState<Barang[]>([]);
  const [nilaiStokTotal, setNilaiStokTotal] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let isActive = true;

    Promise.all([
      api.get<ApiSuccessResponse<DashboardData>>('/dashboard'),
      api.get<ApiSuccessResponse<LaporanStokData>>('/laporan', {
        params: { jenis: 'stok' },
      }),
      api.get<ApiSuccessResponse<Barang[]>>('/barang'),
    ])
      .then(([dashboardRes, stokRes, barangRes]) => {
        if (!isActive) return;
        setData(dashboardRes.data.data);
        setStatusMessage(dashboardRes.data.message ?? null);
        setBatchList(stokRes.data.data?.detail ?? []);
        setNilaiStokTotal(Number(stokRes.data.data?.ringkasan?.nilai_stok ?? 0));
        setBarangList(barangRes.data.data ?? []);
        setErrorMessage(null);
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(
          error,
          'Gagal memuat ringkasan dashboard. Pastikan server API sedang berjalan.',
        );
        setErrorMessage(extracted.message);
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
  const transaksiTerbaru = useMemo(
    () => data?.transaksi_terbaru ?? [],
    [data],
  );
  const hasTodaySales = ringkasan.jumlah_penjualan_hari_ini > 0;

  // Ringkasan stok per barang (aktif) untuk visualisasi bar stok & deteksi stok menipis.
  const stockPerBarang = useMemo<StockPerBarangRow[]>(() => {
    const map = new Map<number, StockPerBarangRow>();

    for (const item of barangList) {
      if (item.status !== 'Aktif') continue;
      map.set(item.id_barang, {
        id_barang: item.id_barang,
        nama_barang: item.nama_barang,
        totalSisa: 0,
        nilaiStok: 0,
        activeBatchCount: 0,
      });
    }

    for (const batch of batchList) {
      const idBarang = batch.barang?.id_barang ?? batch.id_barang;
      if (!idBarang) continue;
      const sisa = Number(batch.sisa ?? 0);
      const hpp = Number(batch.hpp_per_dus ?? 0);

      const entry = map.get(idBarang) ?? {
        id_barang: idBarang,
        nama_barang: batch.barang?.nama_barang ?? `Barang #${idBarang}`,
        totalSisa: 0,
        nilaiStok: 0,
        activeBatchCount: 0,
      };

      entry.totalSisa += sisa;
      if (sisa > 0) {
        entry.activeBatchCount += 1;
        entry.nilaiStok += sisa * hpp;
      }
      map.set(idBarang, entry);
    }

    return Array.from(map.values()).sort((a, b) => a.totalSisa - b.totalSisa);
  }, [barangList, batchList]);

  const maxStockQty = useMemo(() => {
    const max = Math.max(...stockPerBarang.map((s) => s.totalSisa), 1);
    return max;
  }, [stockPerBarang]);

  // Grafik SVG Omzet & Laba dari transaksi terbaru (urutan kronologis kiri ke kanan).
  const chartItems = useMemo(() => {
    return [...transaksiTerbaru].reverse().map((trx) => ({
      id: trx.id_penjualan,
      label: trx.no_nota.slice(-4),
      noNota: trx.no_nota,
      omzet: Number(trx.omzet ?? 0),
      laba: Number(trx.laba ?? 0),
    }));
  }, [transaksiTerbaru]);

  const maxChartValue = useMemo(() => {
    const values = chartItems.map((c) => Math.max(c.omzet, c.laba));
    return Math.max(...values, 1);
  }, [chartItems]);

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      {/* Top Bar: Context & Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] leading-[18px] text-text-secondary">
          Ringkasan operasional Toko Putra Sentosa
          {data?.tanggal ? ` · ${formatTanggal(data.tanggal)}` : ''}
        </p>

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
              {formatRupiah(ringkasan.omzet_hari_ini)}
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
              {formatRupiah(ringkasan.laba_hari_ini)}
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
              {formatNumber(ringkasan.jumlah_penjualan_hari_ini)}{' '}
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
              {formatNumber(ringkasan.total_stok_saat_ini)}{' '}
              <span className="text-[13px] font-medium text-text-secondary">dus</span>
            </p>
          )}
          <div className="flex items-center justify-between gap-2 text-[12px] leading-[16px]">
            <span className="text-text-secondary tabular-nums">
              Nilai: {formatRupiah(nilaiStokTotal)}
            </span>
            <Link
              to="/barang/stok"
              className="font-semibold text-primary hover:underline"
            >
              Stok &amp; Batch
            </Link>
          </div>
        </article>
      </section>

      {/* Info Notice when no sales today */}
      {!isLoading && !errorMessage && !hasTodaySales && statusMessage && (
        <div className="rounded-control border border-border-subtle bg-surface px-4 py-2.5 text-[13px] leading-[18px] text-text-secondary">
          {statusMessage} Total stok yang tersedia tetap ditampilkan berdasarkan sisa seluruh batch.
        </div>
      )}

      {/* Visualisasi Data Asli: Grafik Omzet & Laba + Ringkasan Stok Barang */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* SVG Bar Chart: Omzet vs Laba Transaksi Terbaru */}
        <section
          aria-labelledby="chart-omzet-laba-heading"
          className="lg:col-span-7 bg-surface border border-border rounded-card shadow-card p-5 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="chart-omzet-laba-heading"
                className="text-[15.5px] leading-[22px] font-bold text-text-primary"
              >
                Perbandingan Omzet &amp; Laba (Transaksi Terbaru)
              </h2>
              <p className="text-[12px] text-text-secondary">
                Data aktual hingga 5 nota penjualan terakhir
              </p>
            </div>
            <div className="flex items-center gap-3 text-[12px] text-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-primary" aria-hidden="true" />
                Omzet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-success" aria-hidden="true" />
                Laba
              </span>
            </div>
          </div>

          {isLoading ? (
            <div className="h-48 w-full rounded-control bg-surface-muted animate-pulse" />
          ) : chartItems.length === 0 ? (
            <div className="h-48 rounded-control bg-canvas border border-border-subtle flex items-center justify-center text-center px-4">
              <p className="text-[13px] text-text-secondary">
                Grafik perbandingan akan tampil otomatis setelah ada transaksi penjualan tercatat.
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 520 190"
                className="w-full h-[190px] min-w-[320px]"
                role="img"
                aria-label="Grafik batang perbandingan omzet dan laba transaksi terbaru"
              >
                {/* Gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                  const y = 152 - step * 124;
                  return (
                    <line
                      key={step}
                      x1="12"
                      y1={y}
                      x2="508"
                      y2={y}
                      stroke="var(--color-border-subtle)"
                      strokeDasharray={step === 0 ? undefined : '3 3'}
                      strokeWidth="1"
                    />
                  );
                })}

                {chartItems.map((item, idx) => {
                  const slotWidth = 496 / chartItems.length;
                  const centerX = 12 + slotWidth * idx + slotWidth / 2;
                  const barW = Math.min(28, Math.max(14, slotWidth * 0.24));
                  const omzetH = Math.max(4, (item.omzet / maxChartValue) * 120);
                  const labaH = Math.max(4, (item.laba / maxChartValue) * 120);

                  return (
                    <g key={item.id}>
                      <rect
                        x={centerX - barW - 2}
                        y={152 - omzetH}
                        width={barW}
                        height={omzetH}
                        rx="4"
                        fill="var(--color-primary)"
                      >
                        <title>{`${item.noNota} — Omzet: ${formatRupiah(item.omzet)}`}</title>
                      </rect>
                      <rect
                        x={centerX + 2}
                        y={152 - labaH}
                        width={barW}
                        height={labaH}
                        rx="4"
                        fill="var(--color-success)"
                      >
                        <title>{`${item.noNota} — Laba: ${formatRupiah(item.laba)}`}</title>
                      </rect>
                      <text
                        x={centerX}
                        y="174"
                        textAnchor="middle"
                        fontSize="11"
                        fill="var(--color-text-secondary)"
                      >
                        #{item.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </section>

        {/* Stock Overview & Low-Stock Monitor */}
        <section
          aria-labelledby="stock-overview-heading"
          className="lg:col-span-5 bg-surface border border-border rounded-card shadow-card p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2
                id="stock-overview-heading"
                className="text-[15.5px] leading-[22px] font-bold text-text-primary"
              >
                Posisi Stok per Barang
              </h2>
              <p className="text-[12px] text-text-secondary">
                Pemantauan stok aktif &amp; peringatan stok menipis (&le; {LOW_STOCK_THRESHOLD} dus)
              </p>
            </div>
            <Link
              to="/barang/stok"
              className="text-[12.5px] font-semibold text-primary hover:underline shrink-0"
            >
              Rincian
            </Link>
          </div>

          {isLoading ? (
            <div className="flex flex-col gap-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-control bg-surface-muted animate-pulse" />
              ))}
            </div>
          ) : stockPerBarang.length === 0 ? (
            <div className="flex-1 rounded-control bg-canvas border border-border-subtle flex items-center justify-center text-center p-4">
              <p className="text-[13px] text-text-secondary">
                Stok masih kosong. Tambahkan barang dan catat pembelian pertama.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {stockPerBarang.slice(0, 5).map((item) => {
                const ratio = Math.min(100, Math.round((item.totalSisa / maxStockQty) * 100));
                const isEmpty = item.totalSisa === 0;
                const isLow = item.totalSisa > 0 && item.totalSisa <= LOW_STOCK_THRESHOLD;

                return (
                  <li key={item.id_barang} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-semibold text-text-primary truncate">
                        {item.nama_barang}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-text-primary tabular-nums">
                          {formatNumber(item.totalSisa)} dus
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-badge text-[10.5px] font-semibold ${
                            isEmpty
                              ? 'bg-danger-soft text-danger'
                              : isLow
                                ? 'bg-warning-soft text-warning'
                                : 'bg-success-soft text-success'
                          }`}
                        >
                          {isEmpty ? 'Kosong' : isLow ? 'Menipis' : 'Aman'}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-surface-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isEmpty
                            ? 'bg-danger'
                            : isLow
                              ? 'bg-warning'
                              : 'bg-primary'
                        }`}
                        style={{ width: `${isEmpty ? 0 : Math.max(8, ratio)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11.5px] text-text-secondary tabular-nums">
                      <span>{formatNumber(item.activeBatchCount)} batch aktif</span>
                      <span>Nilai: {formatRupiah(item.nilaiStok)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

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
                <tr className="border-b border-border-subtle bg-canvas text-[11.5px] leading-[16px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  <th className="px-4 py-3">No. Nota</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Pelanggan</th>
                  <th className="px-4 py-3">Barang</th>
                  <th className="px-4 py-3 text-right">Jumlah</th>
                  <th className="px-4 py-3">Metode</th>
                  <th className="px-4 py-3 text-right">Omzet</th>
                  <th className="px-4 py-3 text-right">Laba</th>
                  <th className="px-4 py-3 text-right">Nota</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-[13.5px] leading-[20px]">
                {transaksiTerbaru.map((trx) => (
                  <tr
                    key={trx.id_penjualan}
                    className="hover:bg-canvas/60 transition-colors"
                  >
                    <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap tabular-nums">
                      <Link
                        to={`/penjualan/${trx.id_penjualan}`}
                        className="hover:underline"
                      >
                        {trx.no_nota}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-text-secondary whitespace-nowrap tabular-nums">
                      {formatTanggal(trx.tanggal)}
                    </td>
                    <td className="px-4 py-3 font-medium text-text-primary">
                      {trx.pelanggan?.nama_toko ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      {trx.barang?.nama_barang ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-text-primary whitespace-nowrap tabular-nums">
                      {formatNumber(trx.jumlah)} dus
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
                      {formatRupiah(trx.omzet)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-success whitespace-nowrap tabular-nums">
                      {formatRupiah(trx.laba)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <Link
                        to={`/penjualan/${trx.id_penjualan}/nota`}
                        title={`Pratinjau Nota ${trx.no_nota}`}
                        aria-label={`Pratinjau Nota ${trx.no_nota}`}
                        className="inline-flex items-center gap-1 rounded-control border border-primary/30 bg-primary-soft/60 px-2 py-1 text-[12px] font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Nota</span>
                      </Link>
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
