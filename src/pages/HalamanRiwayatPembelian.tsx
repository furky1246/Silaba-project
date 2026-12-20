import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Boxes,
  CheckCircle2,
  Eye,
  Plus,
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
import type { BatchStokItem } from '../types/master';
import {
  extractBatchFromPembelian,
  type PembelianItem,
} from '../types/transaksi';

interface DetailPembelianLocationState {
  justCreated?: boolean;
  message?: string;
  kodeBatch?: string;
}

interface PembelianFilterCriteria {
  searchQuery?: string;
  supplierFilter?: string;
  monthFilter?: string;
  dateFilter?: string;
}

export function HalamanRiwayatPembelian() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const isDetailRoute = Boolean(id);
  const pembelianId = id ? Number(id) : NaN;
  const invalidDetailId =
    isDetailRoute && (!Number.isInteger(pembelianId) || pembelianId < 1);
  const navState = location.state as DetailPembelianLocationState | null;

  const [pembelianList, setPembelianList] = useState<PembelianItem[]>([]);
  const [supplierOptions, setSupplierOptions] = useState<[number, string][]>([]);
  const [detailPembelian, setDetailPembelian] = useState<PembelianItem | null>(null);
  const [detailBatch, setDetailBatch] = useState<BatchStokItem | null>(null);
  const [detailNotFound, setDetailNotFound] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('Semua');
  const [monthFilter, setMonthFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const tampilRiwayatPembelian = useCallback(
    (daftarPembelian: PembelianItem[], daftarSupplier: [number, string][]): void => {
      setPembelianList(daftarPembelian);
      setSupplierOptions(daftarSupplier);
      setPageError(null);
    },
    [],
  );

  const tampilDetailPembelian = useCallback(
    (nextDetail: PembelianItem, dataBatch: BatchStokItem | null): void => {
      setDetailPembelian(nextDetail);
      setDetailBatch(dataBatch);
      setDetailNotFound(false);
      setPageError(null);
    },
    [],
  );

  const tampilPesan = useCallback((pesan: string): void => {
    setPageError(pesan);
  }, []);

  const pilihFilter = (kriteriaFilter: PembelianFilterCriteria): void => {
    if (kriteriaFilter.searchQuery !== undefined) {
      setSearchQuery(kriteriaFilter.searchQuery);
    }
    if (kriteriaFilter.supplierFilter !== undefined) {
      setSupplierFilter(kriteriaFilter.supplierFilter);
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

  const pilihDetailPembelian = (idPembelian: number): void => {
    navigate(`/pembelian/${idPembelian}`);
  };

  useEffect(() => {
    if (invalidDetailId) {
      return;
    }

    let isActive = true;

    if (isDetailRoute) {
      api
        .get<ApiSuccessResponse<PembelianItem>>(`/pembelian/${pembelianId}`)
        .then((res) => {
          if (!isActive) return;
          const item = res.data.data;
          tampilDetailPembelian(item, extractBatchFromPembelian(item));
        })
        .catch((error) => {
          if (!isActive) return;
          const extracted = extractApiError(
            error,
            'Gagal memuat detail pembelian.',
          );
          if (extracted.status === 404) {
            setDetailNotFound(true);
          } else {
            tampilPesan(extracted.message);
          }
        })
        .finally(() => {
          if (isActive) {
            setIsLoading(false);
          }
        });
    } else {
      api
        .get<ApiSuccessResponse<PembelianItem[]>>('/pembelian')
        .then((res) => {
          if (!isActive) return;
          const list = res.data.data ?? [];
          const supMap = new Map<number, string>();
          for (const item of list) {
            if (item.supplier) {
              supMap.set(item.supplier.id_supplier, item.supplier.nama_supplier);
            }
          }
          const sortedSuppliers = Array.from(supMap.entries()).sort((a, b) =>
            a[1].localeCompare(b[1], 'id'),
          );
          tampilRiwayatPembelian(list, sortedSuppliers);
        })
        .catch((error) => {
          if (!isActive) return;
          const extracted = extractApiError(
            error,
            'Gagal memuat riwayat pembelian.',
          );
          tampilPesan(extracted.message);
        })
        .finally(() => {
          if (isActive) {
            setIsLoading(false);
          }
        });
    }

    return () => {
      isActive = false;
    };
  }, [
    isDetailRoute,
    invalidDetailId,
    pembelianId,
    reloadNonce,
    tampilRiwayatPembelian,
    tampilDetailPembelian,
    tampilPesan,
  ]);

  const refreshData = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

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
    pilihFilter({
      searchQuery: '',
      supplierFilter: 'Semua',
      monthFilter: '',
      dateFilter: '',
    });
  };

  // Mode Detail Pembelian (/pembelian/:id)
  if (isDetailRoute) {
    if (invalidDetailId || (!isLoading && detailNotFound)) {
      return (
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
          <Link
            to="/pembelian"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline w-fit"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Riwayat Pembelian</span>
          </Link>
          <div className="bg-surface border border-border rounded-card shadow-card p-8 text-center">
            <p className="text-[16px] font-bold text-text-primary">
              Data pembelian tidak ditemukan
            </p>
          </div>
        </div>
      );
    }

    const subtotalBarang = detailPembelian
      ? Number(detailPembelian.jumlah) * Number(detailPembelian.harga_beli_per_dus)
      : 0;

    return (
      <div className="max-w-5xl mx-auto flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/pembelian"
            className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Riwayat Pembelian</span>
          </Link>

          <Link
            to="/barang/stok"
            className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-text-primary hover:border-primary hover:text-primary transition-colors shadow-card"
          >
            <Boxes className="h-4 w-4" aria-hidden="true" />
            <span>Lihat Stok &amp; Batch</span>
          </Link>
        </div>

        {navState?.justCreated && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-control border border-success-border bg-success-soft px-4 py-2.5 text-[13px] leading-[18px] text-success"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {navState.message ||
                'Pembelian berhasil disimpan dan batch stok berhasil dibuat.'}
              {navState.kodeBatch ? ` (Kode Batch: ${navState.kodeBatch})` : ''}
            </span>
          </div>
        )}

        {pageError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger-border bg-danger-soft px-4 py-3 text-[13.5px] text-danger"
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

        {isLoading ? (
          <div className="bg-surface border border-border rounded-card p-6 flex flex-col gap-4">
            <div className="h-7 w-64 rounded bg-surface-muted animate-pulse" />
            <div className="h-24 w-full rounded bg-surface-muted animate-pulse" />
          </div>
        ) : detailPembelian ? (
          <>
            <section className="bg-surface border border-border rounded-card shadow-card p-5 sm:p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border-subtle">
                <div>
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-text-secondary">
                    Nomor Pembelian
                  </p>
                  <h2 className="mt-0.5 text-[22px] leading-[28px] font-bold text-primary tabular-nums">
                    {detailPembelian.no_pembelian}
                  </h2>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-text-secondary">
                    Tanggal Transaksi
                  </p>
                  <p className="mt-0.5 text-[15px] font-semibold text-text-primary tabular-nums">
                    {formatTanggal(detailPembelian.tanggal)}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[13.5px]">
                <div>
                  <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                    Supplier
                  </dt>
                  <dd className="mt-1 font-semibold text-text-primary">
                    {detailPembelian.supplier?.nama_supplier ?? '-'}
                  </dd>
                  {detailPembelian.supplier?.no_hp && (
                    <p className="text-[12px] text-text-secondary tabular-nums">
                      {detailPembelian.supplier.no_hp}
                    </p>
                  )}
                </div>

                <div>
                  <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                    Barang
                  </dt>
                  <dd className="mt-1 font-semibold text-text-primary">
                    {detailPembelian.barang?.nama_barang ?? '-'}
                  </dd>
                  {detailPembelian.barang?.isi_per_dus && (
                    <p className="text-[12px] text-text-secondary tabular-nums">
                      1 {detailPembelian.barang.satuan ?? 'dus'} ={' '}
                      {formatNumber(detailPembelian.barang.isi_per_dus)} pcs
                    </p>
                  )}
                </div>

                <div>
                  <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                    Jumlah Dibeli
                  </dt>
                  <dd className="mt-1 text-[16px] font-bold text-text-primary tabular-nums">
                    {formatNumber(detailPembelian.jumlah)} dus
                  </dd>
                </div>

                <div>
                  <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                    HPP per Dus
                  </dt>
                  <dd className="mt-1 text-[16px] font-bold text-primary tabular-nums">
                    {formatRupiah(detailPembelian.hpp_per_dus)}
                  </dd>
                </div>
              </dl>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <section className="bg-surface border border-border rounded-card shadow-card p-5 flex flex-col gap-3.5">
                <h3 className="text-[15px] font-bold text-text-primary pb-2.5 border-b border-border-subtle">
                  Rincian Modal Pembelian
                </h3>

                <dl className="flex flex-col gap-2.5 text-[13.5px]">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-text-secondary">Harga Beli per Dus</dt>
                    <dd className="font-medium text-text-primary tabular-nums">
                      {formatRupiah(detailPembelian.harga_beli_per_dus)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-text-secondary">
                      Subtotal ({formatNumber(detailPembelian.jumlah)} dus)
                    </dt>
                    <dd className="font-medium text-text-primary tabular-nums">
                      {formatRupiah(subtotalBarang)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-text-secondary">Biaya Bongkar</dt>
                    <dd className="font-medium text-text-primary tabular-nums">
                      {formatRupiah(detailPembelian.biaya_bongkar)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-text-secondary">Biaya Bahan Bakar</dt>
                    <dd className="font-medium text-text-primary tabular-nums">
                      {formatRupiah(detailPembelian.biaya_bahan_bakar)}
                    </dd>
                  </div>
                  <div className="pt-3 mt-1 border-t border-border-subtle flex items-center justify-between gap-2">
                    <dt className="font-bold text-text-primary">Total Modal</dt>
                    <dd className="text-[18px] font-bold text-text-primary tabular-nums">
                      {formatRupiah(detailPembelian.total_modal)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-semibold text-primary">HPP per Dus</dt>
                    <dd className="text-[15px] font-bold text-primary tabular-nums">
                      {formatRupiah(detailPembelian.hpp_per_dus)}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="bg-surface border border-border rounded-card shadow-card p-5 flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-subtle">
                  <h3 className="text-[15px] font-bold text-text-primary">
                    Batch Stok yang Terbentuk
                  </h3>
                  {detailBatch && (
                    <span className="px-2.5 py-0.5 rounded-badge bg-primary text-white text-[12px] font-semibold tabular-nums">
                      {detailBatch.kode_batch}
                    </span>
                  )}
                </div>

                {detailBatch ? (
                  <dl className="flex flex-col gap-2.5 text-[13.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-text-secondary">Kode Batch</dt>
                      <dd className="font-bold text-primary tabular-nums">
                        {detailBatch.kode_batch}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-text-secondary">Tanggal Masuk Batch</dt>
                      <dd className="font-medium text-text-primary tabular-nums">
                        {formatTanggal(detailBatch.tanggal)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-text-secondary">Qty Awal</dt>
                      <dd className="font-medium text-text-primary tabular-nums">
                        {formatNumber(detailBatch.qty_awal)} dus
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-text-secondary">Sisa Stok Batch</dt>
                      <dd className="font-bold text-success tabular-nums">
                        {formatNumber(detailBatch.sisa)} dus
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-text-secondary">HPP Batch per Dus</dt>
                      <dd className="font-semibold text-text-primary tabular-nums">
                        {formatRupiah(detailBatch.hpp_per_dus)}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-[13px] text-text-secondary">
                    Informasi batch tidak tersedia pada respons transaksi ini.
                  </p>
                )}
              </section>
            </div>
          </>
        ) : null}
      </div>
    );
  }

  // Mode Daftar Riwayat Pembelian (/pembelian)
  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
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
              placeholder="Cari no pembelian, batch, supplier, atau barang..."
              aria-label="Cari riwayat pembelian"
              className="h-[38px] w-full rounded-control border border-border bg-surface pl-9 pr-3 text-[13.5px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <select
            value={supplierFilter}
            onChange={(event) =>
              pilihFilter({ supplierFilter: event.target.value })
            }
            aria-label="Filter supplier"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          >
            <option value="Semua">Semua Supplier</option>
            {supplierOptions.map(([supId, nama]) => (
              <option key={supId} value={String(supId)}>
                {nama}
              </option>
            ))}
          </select>

          <input
            type="month"
            value={monthFilter}
            onChange={(event) =>
              pilihFilter({ monthFilter: event.target.value })
            }
            aria-label="Filter bulan pembelian"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          />

          <input
            type="date"
            value={dateFilter}
            onChange={(event) =>
              pilihFilter({ dateFilter: event.target.value })
            }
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
                        <button
                          type="button"
                          onClick={() => pilihDetailPembelian(item.id_pembelian)}
                          className="inline-flex items-center gap-1 rounded-control border border-border bg-surface px-2.5 py-1 text-[12px] font-semibold text-text-secondary hover:border-primary hover:text-primary transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Detail</span>
                        </button>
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
