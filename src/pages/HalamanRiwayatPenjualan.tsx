import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  Plus,
  Printer,
  RefreshCw,
  Search,
} from 'lucide-react';
import api from '../lib/api';
import {
  extractApiError,
  formatNumber,
  formatRupiah,
  formatTanggal,
} from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import type { MetodePembayaran } from '../types/master';
import type { PenjualanDetailItem } from '../types/transaksi';

interface PenjualanFilterCriteria {
  searchQuery?: string;
  pelangganFilter?: string;
  metodeFilter?: 'Semua' | MetodePembayaran;
  monthFilter?: string;
  dateFilter?: string;
}

export function HalamanRiwayatPenjualan() {
  const navigate = useNavigate();

  const [penjualanList, setPenjualanList] = useState<PenjualanDetailItem[]>([]);
  const [pelangganOptions, setPelangganOptions] = useState<[number, string][]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [pelangganFilter, setPelangganFilter] = useState('Semua');
  const [metodeFilter, setMetodeFilter] = useState<'Semua' | MetodePembayaran>(
    'Semua',
  );
  const [monthFilter, setMonthFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const tampilRiwayatPenjualan = useCallback(
    (
      daftarPenjualan: PenjualanDetailItem[],
      daftarPelanggan: [number, string][],
    ): void => {
      setPenjualanList(daftarPenjualan);
      setPelangganOptions(daftarPelanggan);
      setPageError(null);
    },
    [],
  );

  const tampilPesan = useCallback((pesan: string): void => {
    setPageError(pesan);
  }, []);

  const pilihFilter = (kriteriaFilter: PenjualanFilterCriteria): void => {
    if (kriteriaFilter.searchQuery !== undefined) {
      setSearchQuery(kriteriaFilter.searchQuery);
    }
    if (kriteriaFilter.pelangganFilter !== undefined) {
      setPelangganFilter(kriteriaFilter.pelangganFilter);
    }
    if (kriteriaFilter.metodeFilter !== undefined) {
      setMetodeFilter(kriteriaFilter.metodeFilter);
    }
    if (kriteriaFilter.monthFilter !== undefined) {
      setMonthFilter(kriteriaFilter.monthFilter);
      if (kriteriaFilter.monthFilter) setDateFilter('');
    }
    if (kriteriaFilter.dateFilter !== undefined) {
      setDateFilter(kriteriaFilter.dateFilter);
      if (kriteriaFilter.dateFilter) setMonthFilter('');
    }
  };

  const pilihTransaksi = (idPenjualan: number): void => {
    navigate(`/penjualan/${idPenjualan}`);
  };

  useEffect(() => {
    let isActive = true;

    api
      .get<ApiSuccessResponse<PenjualanDetailItem[]>>('/penjualan')
      .then((res) => {
        if (!isActive) return;
        const list = res.data.data ?? [];
        const pelMap = new Map<number, string>();
        for (const item of list) {
          if (item.pelanggan) {
            pelMap.set(item.pelanggan.id_pelanggan, item.pelanggan.nama_toko);
          }
        }
        const sortedPelanggan = Array.from(pelMap.entries()).sort((a, b) =>
          a[1].localeCompare(b[1], 'id'),
        );
        tampilRiwayatPenjualan(list, sortedPelanggan);
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(
          error,
          'Gagal memuat riwayat penjualan.',
        );
        tampilPesan(extracted.message);
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [reloadNonce, tampilRiwayatPenjualan, tampilPesan]);

  const refreshData = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const filteredList = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return penjualanList.filter((item) => {
      if (
        pelangganFilter !== 'Semua' &&
        String(item.id_pelanggan) !== pelangganFilter
      ) {
        return false;
      }

      if (metodeFilter !== 'Semua' && item.metode_pembayaran !== metodeFilter) {
        return false;
      }

      if (dateFilter && item.tanggal !== dateFilter) {
        return false;
      }

      if (!dateFilter && monthFilter && !item.tanggal.startsWith(monthFilter)) {
        return false;
      }

      if (query) {
        return (
          item.no_nota.toLowerCase().includes(query) ||
          (item.pelanggan?.nama_toko ?? '').toLowerCase().includes(query) ||
          (item.barang?.nama_barang ?? '').toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [
    penjualanList,
    searchQuery,
    pelangganFilter,
    metodeFilter,
    monthFilter,
    dateFilter,
  ]);

  const summary = useMemo(() => {
    let totalDus = 0;
    let totalOmzet = 0;
    let totalLaba = 0;

    for (const item of filteredList) {
      totalDus += Number(item.jumlah ?? 0);
      totalOmzet += Number(item.omzet ?? 0);
      totalLaba += Number(item.laba ?? 0);
    }

    return {
      count: filteredList.length,
      totalDus,
      totalOmzet,
      totalLaba,
    };
  }, [filteredList]);

  const hasActiveFilter =
    Boolean(searchQuery.trim()) ||
    pelangganFilter !== 'Semua' ||
    metodeFilter !== 'Semua' ||
    Boolean(monthFilter) ||
    Boolean(dateFilter);

  const resetFilters = () => {
    pilihFilter({
      searchQuery: '',
      pelangganFilter: 'Semua',
      metodeFilter: 'Semua',
      monthFilter: '',
      dateFilter: '',
    });
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] leading-[18px] text-text-secondary">
          Daftar riwayat transaksi penjualan, detail alokasi FIFO, serta akses Pratinjau Nota.
        </p>

        <Link
          to="/penjualan/baru"
          className="inline-flex items-center gap-1.5 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-white transition-colors shadow-card"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Penjualan Baru</span>
        </Link>
      </div>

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
            className="inline-flex items-center gap-1.5 rounded-control border border-danger-border bg-surface px-3 py-1 text-[12.5px] font-semibold text-danger"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat ulang</span>
          </button>
        </div>
      )}

      <section
        aria-label="Ringkasan riwayat penjualan"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Jumlah Transaksi
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
            {isLoading ? '-' : `${formatNumber(summary.count)} nota`}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Volume Terjual
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
            {isLoading ? '-' : `${formatNumber(summary.totalDus)} dus`}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Omzet
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-primary tabular-nums">
            {isLoading ? '-' : formatRupiah(summary.totalOmzet)}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Laba
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-success tabular-nums">
            {isLoading ? '-' : formatRupiah(summary.totalLaba)}
          </p>
        </div>
      </section>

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
              onChange={(event) =>
                pilihFilter({ searchQuery: event.target.value })
              }
              placeholder="Cari no nota, pelanggan, atau barang..."
              aria-label="Cari riwayat penjualan"
              className="h-[38px] w-full rounded-control border border-border bg-surface pl-9 pr-3 text-[13.5px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <select
            value={pelangganFilter}
            onChange={(event) =>
              pilihFilter({ pelangganFilter: event.target.value })
            }
            aria-label="Filter pelanggan"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          >
            <option value="Semua">Semua Pelanggan</option>
            {pelangganOptions.map(([id, nama]) => (
              <option key={id} value={String(id)}>
                {nama}
              </option>
            ))}
          </select>

          <select
            value={metodeFilter}
            onChange={(event) =>
              pilihFilter({
                metodeFilter: event.target.value as 'Semua' | MetodePembayaran,
              })
            }
            aria-label="Filter metode pembayaran"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          >
            <option value="Semua">Semua Metode</option>
            <option value="Cash">Cash</option>
            <option value="Transfer">Transfer</option>
          </select>

          <input
            type="month"
            value={monthFilter}
            onChange={(event) =>
              pilihFilter({ monthFilter: event.target.value })
            }
            aria-label="Filter bulan penjualan"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          />

          <input
            type="date"
            value={dateFilter}
            onChange={(event) =>
              pilihFilter({ dateFilter: event.target.value })
            }
            aria-label="Filter tanggal penjualan"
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
              {penjualanList.length === 0
                ? 'Belum ada riwayat penjualan tercatat. Catat transaksi baru di menu Penjualan Baru.'
                : 'Tidak ada transaksi penjualan yang cocok dengan filter yang dipilih.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full text-left border-collapse"
              data-testid="riwayat-penjualan-table"
            >
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[11.5px] leading-[16px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">No. Nota</th>
                  <th className="px-4 py-3">Pelanggan</th>
                  <th className="px-4 py-3">Barang</th>
                  <th className="px-4 py-3 text-right">Jumlah</th>
                  <th className="px-4 py-3">Metode</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Laba</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-[13.5px] leading-[20px]">
                {filteredList.map((item) => (
                  <tr
                    key={item.id_penjualan}
                    data-testid={`penjualan-row-${item.id_penjualan}`}
                    className="hover:bg-canvas/60 transition-colors"
                  >
                    <td className="px-4 py-3 text-text-secondary whitespace-nowrap tabular-nums">
                      {formatTanggal(item.tanggal)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap tabular-nums">
                      <Link
                        to={`/penjualan/${item.id_penjualan}`}
                        className="hover:underline"
                      >
                        {item.no_nota}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-medium text-text-primary">
                      {item.pelanggan?.nama_toko ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      {item.barang?.nama_barang ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-text-primary whitespace-nowrap tabular-nums">
                      {formatNumber(item.jumlah)} dus
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-badge text-[11.5px] leading-[16px] font-semibold ${
                          item.metode_pembayaran === 'Transfer'
                            ? 'bg-primary-soft text-primary'
                            : 'bg-surface-muted text-text-secondary'
                        }`}
                      >
                        {item.metode_pembayaran}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-text-primary whitespace-nowrap tabular-nums">
                      {formatRupiah(item.omzet)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-success whitespace-nowrap tabular-nums">
                      {formatRupiah(item.laba)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => pilihTransaksi(item.id_penjualan)}
                          className="inline-flex items-center gap-1 rounded-control border border-border bg-surface px-2.5 py-1 text-[12px] font-semibold text-text-secondary hover:border-primary hover:text-primary transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Detail</span>
                        </button>
                        <Link
                          to={`/penjualan/${item.id_penjualan}/nota`}
                          className="inline-flex items-center gap-1 rounded-control border border-primary/30 bg-primary-soft/60 px-2.5 py-1 text-[12px] font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
                        >
                          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Nota</span>
                        </Link>
                      </div>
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
