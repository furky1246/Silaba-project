import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Eye, Plus, RefreshCw, Search } from 'lucide-react';
import api from '../lib/api';
import {
  extractApiError,
  formatNumber,
  formatRupiah,
  formatTanggal,
} from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import {
  extractBatchFromPembelian,
  type PembelianItem,
} from '../types/transaksi';

export function RiwayatPembelianPage() {
  const [pembelianList, setPembelianList] = useState<PembelianItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Filters (UC-09: tanggal, bulan, atau supplier + pencarian)
  const [searchQuery, setSearchQuery] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('Semua');
  const [monthFilter, setMonthFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    let isActive = true;

    api
      .get<ApiSuccessResponse<PembelianItem[]>>('/pembelian')
      .then((res) => {
        if (!isActive) return;
        setPembelianList(res.data.data ?? []);
        setPageError(null);
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(
          error,
          'Gagal memuat riwayat pembelian.',
        );
        setPageError(extracted.message);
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

  const refreshData = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const supplierOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of pembelianList) {
      if (item.supplier) {
        map.set(item.supplier.id_supplier, item.supplier.nama_supplier);
      }
    }
    return Array.from(map.entries()).sort((a, b) =>
      a[1].localeCompare(b[1], 'id'),
    );
  }, [pembelianList]);

  const filteredList = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return pembelianList.filter((item) => {
      if (
        supplierFilter !== 'Semua' &&
        String(item.id_supplier) !== supplierFilter
      ) {
        return false;
      }

      if (dateFilter && item.tanggal !== dateFilter) {
        return false;
      }

      if (!dateFilter && monthFilter && !item.tanggal.startsWith(monthFilter)) {
        return false;
      }

      if (query) {
        const batch = extractBatchFromPembelian(item);
        return (
          item.no_pembelian.toLowerCase().includes(query) ||
          (item.supplier?.nama_supplier ?? '').toLowerCase().includes(query) ||
          (item.barang?.nama_barang ?? '').toLowerCase().includes(query) ||
          (batch?.kode_batch ?? '').toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [pembelianList, searchQuery, supplierFilter, monthFilter, dateFilter]);

  const summary = useMemo(() => {
    let totalDus = 0;
    let totalModal = 0;
    for (const item of filteredList) {
      totalDus += Number(item.jumlah ?? 0);
      totalModal += Number(item.total_modal ?? 0);
    }
    return {
      count: filteredList.length,
      totalDus,
      totalModal,
    };
  }, [filteredList]);

  const hasActiveFilter =
    Boolean(searchQuery.trim()) ||
    supplierFilter !== 'Semua' ||
    Boolean(monthFilter) ||
    Boolean(dateFilter);

  const resetFilters = () => {
    setSearchQuery('');
    setSupplierFilter('Semua');
    setMonthFilter('');
    setDateFilter('');
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] leading-[18px] text-text-secondary">
          Daftar histori pembelian barang beserta batch stok yang terbentuk dan total modalnya.
        </p>

        <Link
          to="/pembelian/baru"
          className="inline-flex items-center gap-1.5 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-white transition-colors shadow-card"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Pembelian Baru</span>
        </Link>
      </div>

      {/* Error Banner */}
      {pageError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger-border bg-danger-soft px-4 py-3 text-[13.5px] leading-[20px] text-danger"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{pageError}</span>
          </div>
          <button
            type="button"
            onClick={refreshData}
            className="inline-flex items-center gap-1.5 rounded-control border border-danger-border bg-surface px-3 py-1 text-[12.5px] font-semibold text-danger hover:bg-danger-soft transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat ulang</span>
          </button>
        </div>
      )}

      {/* Summary Strip */}
      <section
        aria-label="Ringkasan riwayat pembelian"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3.5"
      >
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Jumlah Pembelian
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
            {isLoading ? '-' : `${formatNumber(summary.count)} transaksi`}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Volume Masuk
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
            {isLoading ? '-' : `${formatNumber(summary.totalDus)} dus`}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Modal Pembelian
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-primary tabular-nums">
            {isLoading ? '-' : formatRupiah(summary.totalModal)}
          </p>
        </div>
      </section>

      {/* Filter & Table Card */}
      <section className="bg-surface border border-border rounded-card shadow-card overflow-hidden">
        <div className="p-4 border-b border-border-subtle flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-placeholder"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Cari no pembelian, batch, supplier, atau barang..."
              aria-label="Cari riwayat pembelian"
              className="h-[38px] w-full rounded-control border border-border bg-surface pl-9 pr-3 text-[13.5px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <select
            value={supplierFilter}
            onChange={(event) => setSupplierFilter(event.target.value)}
            aria-label="Filter supplier"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          >
            <option value="Semua">Semua Supplier</option>
            {supplierOptions.map(([id, nama]) => (
              <option key={id} value={String(id)}>
                {nama}
              </option>
            ))}
          </select>

          <input
            type="month"
            value={monthFilter}
            onChange={(event) => {
              setMonthFilter(event.target.value);
              if (event.target.value) setDateFilter('');
            }}
            aria-label="Filter bulan pembelian"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          />

          <input
            type="date"
            value={dateFilter}
            onChange={(event) => {
              setDateFilter(event.target.value);
              if (event.target.value) setMonthFilter('');
            }}
            aria-label="Filter tanggal pembelian"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          />

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-[38px] px-3 rounded-control border border-border bg-canvas text-[12.5px] font-semibold text-text-secondary hover:text-text-primary transition-colors"
            >
              Reset
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="p-5 flex flex-col gap-3">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-10 w-full rounded-control bg-surface-muted animate-pulse"
              />
            ))}
          </div>
        ) : filteredList.length === 0 ? (
          <div className="px-5 py-12 text-center flex flex-col items-center gap-2">
            <p className="text-[14px] leading-[20px] font-semibold text-text-primary">
              Data tidak ditemukan
            </p>
            <p className="text-[13px] leading-[18px] text-text-secondary max-w-md">
              {pembelianList.length === 0
                ? 'Belum ada riwayat pembelian tercatat. Gunakan tombol Pembelian Baru untuk menambah stok.'
                : 'Tidak ada transaksi pembelian yang cocok dengan filter yang dipilih.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full text-left border-collapse"
              data-testid="riwayat-pembelian-table"
            >
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[11.5px] leading-[16px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">No. Pembelian</th>
                  <th className="px-4 py-3">Batch</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Barang</th>
                  <th className="px-4 py-3 text-right">Jumlah</th>
                  <th className="px-4 py-3 text-right">Harga Beli</th>
                  <th className="px-4 py-3 text-right">Total Modal</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-[13.5px] leading-[20px]">
                {filteredList.map((item) => {
                  const batch = extractBatchFromPembelian(item);
                  return (
                    <tr
                      key={item.id_pembelian}
                      data-testid={`pembelian-row-${item.id_pembelian}`}
                      className="hover:bg-canvas/60 transition-colors"
                    >
                      <td className="px-4 py-3 text-text-secondary whitespace-nowrap tabular-nums">
                        {formatTanggal(item.tanggal)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap tabular-nums">
                        <Link
                          to={`/pembelian/${item.id_pembelian}`}
                          className="hover:underline"
                        >
                          {item.no_pembelian}
                        </Link>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {batch ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-badge bg-primary-soft text-primary text-[11.5px] font-semibold tabular-nums">
                            {batch.kode_batch}
                          </span>
                        ) : (
                          <span className="text-text-secondary">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-text-primary">
                        {item.supplier?.nama_supplier ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-text-secondary">
                        {item.barang?.nama_barang ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-text-primary whitespace-nowrap tabular-nums">
                        {formatNumber(item.jumlah)} dus
                      </td>
                      <td className="px-4 py-3 text-right text-text-secondary whitespace-nowrap tabular-nums">
                        {formatRupiah(item.harga_beli_per_dus)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-text-primary whitespace-nowrap tabular-nums">
                        {formatRupiah(item.total_modal)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <Link
                          to={`/pembelian/${item.id_pembelian}`}
                          className="inline-flex items-center gap-1 rounded-control border border-border bg-surface px-2.5 py-1 text-[12px] font-semibold text-text-secondary hover:border-primary hover:text-primary transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Detail</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
