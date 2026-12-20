import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Boxes, Plus, RefreshCw, Search } from 'lucide-react';
import api from '../lib/api';
import {
  extractApiError,
  formatNumber,
  formatRupiah,
  formatTanggal,
} from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import type { Barang, BatchStokItem, LaporanStokData } from '../types/master';

export function HalamanStokDanBatch() {
  const [stokData, setStokData] = useState<LaporanStokData | null>(null);
  const [barangList, setBarangList] = useState<Barang[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [selectedBarangId, setSelectedBarangId] = useState<string>('Semua');
  const [batchStatusFilter, setBatchStatusFilter] = useState<
    'Semua' | 'Tersedia' | 'Habis'
  >('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const tampilStokDanBatch = useCallback(
    (stokDanBatch: LaporanStokData | null, daftarBarang: Barang[]): void => {
      setStokData(stokDanBatch);
      setBarangList(daftarBarang);
      setPageError(null);
    },
    [],
  );

  const tampilPesan = useCallback((pesan: string): void => {
    setPageError(pesan);
  }, []);

  const pilihFilterBarang = (idBarang: number | 'Semua'): void => {
    setSelectedBarangId(idBarang === 'Semua' ? 'Semua' : String(idBarang));
  };

  useEffect(() => {
    let isActive = true;

    Promise.all([
      api.get<ApiSuccessResponse<LaporanStokData>>('/laporan', {
        params: { jenis: 'stok' },
      }),
      api.get<ApiSuccessResponse<Barang[]>>('/barang'),
    ])
      .then(([stokRes, barangRes]) => {
        if (!isActive) return;
        tampilStokDanBatch(
          stokRes.data.data ?? null,
          barangRes.data.data ?? [],
        );
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(error, 'Gagal memuat data stok dan batch.');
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
  }, [reloadNonce, tampilStokDanBatch, tampilPesan]);

  const refreshData = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const orderedBatches = useMemo<BatchStokItem[]>(() => {
    const raw = stokData?.detail ?? [];
    return [...raw].sort((a, b) => {
      const dateCompare = a.tanggal.localeCompare(b.tanggal);
      if (dateCompare !== 0) return dateCompare;
      return a.id_batch - b.id_batch;
    });
  }, [stokData]);

  const fifoRankByBatchId = useMemo(() => {
    const rankMap = new Map<number, number>();
    const counterByBarang = new Map<number, number>();

    for (const batch of orderedBatches) {
      if (Number(batch.sisa ?? 0) <= 0) continue;
      const idBarang = batch.barang?.id_barang ?? batch.id_barang;
      if (!idBarang) continue;
      const nextRank = (counterByBarang.get(idBarang) ?? 0) + 1;
      counterByBarang.set(idBarang, nextRank);
      rankMap.set(batch.id_batch, nextRank);
    }

    return rankMap;
  }, [orderedBatches]);

  const perBarangSummary = useMemo(() => {
    const map = new Map<
      number,
      {
        id_barang: number;
        nama_barang: string;
        totalSisa: number;
        activeBatches: number;
        nilaiPersediaan: number;
      }
    >();

    for (const batch of orderedBatches) {
      const idBarang = batch.barang?.id_barang ?? batch.id_barang;
      if (!idBarang) continue;
      const sisa = Number(batch.sisa ?? 0);
      const hpp = Number(batch.hpp_per_dus ?? 0);

      const entry = map.get(idBarang) ?? {
        id_barang: idBarang,
        nama_barang: batch.barang?.nama_barang ?? `Barang #${idBarang}`,
        totalSisa: 0,
        activeBatches: 0,
        nilaiPersediaan: 0,
      };

      entry.totalSisa += sisa;
      if (sisa > 0) {
        entry.activeBatches += 1;
        entry.nilaiPersediaan += sisa * hpp;
      }

      map.set(idBarang, entry);
    }

    return Array.from(map.values()).sort((a, b) =>
      a.nama_barang.localeCompare(b.nama_barang, 'id'),
    );
  }, [orderedBatches]);

  const filteredBatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return orderedBatches.filter((batch) => {
      const idBarang = batch.barang?.id_barang ?? batch.id_barang;
      if (
        selectedBarangId !== 'Semua' &&
        String(idBarang) !== selectedBarangId
      ) {
        return false;
      }

      const sisa = Number(batch.sisa ?? 0);
      if (batchStatusFilter === 'Tersedia' && sisa <= 0) return false;
      if (batchStatusFilter === 'Habis' && sisa > 0) return false;

      if (query) {
        const matchesKode = batch.kode_batch.toLowerCase().includes(query);
        const matchesBarang = (batch.barang?.nama_barang ?? '')
          .toLowerCase()
          .includes(query);
        const matchesSupplier = (batch.supplier?.nama_supplier ?? '')
          .toLowerCase()
          .includes(query);
        return matchesKode || matchesBarang || matchesSupplier;
      }

      return true;
    });
  }, [orderedBatches, selectedBarangId, batchStatusFilter, searchQuery]);

  const isFiltered =
    selectedBarangId !== 'Semua' ||
    batchStatusFilter !== 'Semua' ||
    Boolean(searchQuery.trim());

  const selectedBarangLabel = useMemo(() => {
    if (selectedBarangId === 'Semua') return null;
    return (
      barangList.find((b) => String(b.id_barang) === selectedBarangId)
        ?.nama_barang ?? null
    );
  }, [barangList, selectedBarangId]);

  const displayedMetrics = useMemo(() => {
    if (!isFiltered && stokData) {
      return {
        totalStokDus: Number(stokData.ringkasan.total_stok_dus ?? 0),
        totalNilaiStok: Number(stokData.ringkasan.nilai_stok ?? 0),
        activeBatchCount: orderedBatches.filter((b) => Number(b.sisa ?? 0) > 0)
          .length,
        totalBatchCount: orderedBatches.length,
      };
    }

    let totalStokDus = 0;
    let totalNilaiStok = 0;
    let activeBatchCount = 0;

    for (const batch of filteredBatches) {
      const sisa = Number(batch.sisa ?? 0);
      const hpp = Number(batch.hpp_per_dus ?? 0);
      totalStokDus += sisa;
      if (sisa > 0) {
        activeBatchCount += 1;
        totalNilaiStok += sisa * hpp;
      }
    }

    return {
      totalStokDus,
      totalNilaiStok,
      activeBatchCount,
      totalBatchCount: filteredBatches.length,
    };
  }, [isFiltered, stokData, orderedBatches, filteredBatches]);

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] leading-[18px] text-text-secondary">
          Pemantauan stok per barang dan rincian batch FIFO dengan HPP terpisah per batch.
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
        aria-label="Ringkasan stok dan batch"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            {selectedBarangLabel ? `Total Stok (${selectedBarangLabel})` : 'Total Stok Saat Ini'}
          </p>
          <p
            data-testid="stok-kpi-total-dus"
            className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums"
          >
            {isLoading ? '-' : `${formatNumber(displayedMetrics.totalStokDus)} dus`}
          </p>
        </div>

        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            {selectedBarangLabel ? `Nilai Persediaan (${selectedBarangLabel})` : 'Total Nilai Persediaan'}
          </p>
          <p
            data-testid="stok-kpi-nilai"
            className="mt-1 text-[20px] leading-[26px] font-bold text-primary tabular-nums"
          >
            {isLoading ? '-' : formatRupiah(displayedMetrics.totalNilaiStok)}
          </p>
        </div>

        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Batch Aktif (Sisa &gt; 0)
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-success tabular-nums">
            {isLoading ? '-' : `${formatNumber(displayedMetrics.activeBatchCount)} batch`}
          </p>
        </div>

        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Riwayat Batch
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
            {isLoading ? '-' : `${formatNumber(displayedMetrics.totalBatchCount)} batch`}
          </p>
        </div>
      </section>

      {!isLoading && perBarangSummary.length > 0 && (
        <section aria-label="Ringkasan stok per barang" className="flex flex-col gap-2.5">
          <h2 className="text-[12px] leading-[16px] font-semibold uppercase tracking-[0.05em] text-text-secondary">
            Stok per Barang (Klik untuk filter)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {perBarangSummary.map((item) => {
              const isSelected = selectedBarangId === String(item.id_barang);
              return (
                <button
                  key={item.id_barang}
                  type="button"
                  onClick={() =>
                    pilihFilterBarang(isSelected ? 'Semua' : item.id_barang)
                  }
                  className={`text-left rounded-card border p-3.5 transition-colors shadow-card ${
                    isSelected
                      ? 'border-primary bg-primary-soft/60'
                      : 'border-border bg-surface hover:border-primary/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] leading-[20px] font-semibold text-text-primary truncate">
                      {item.nama_barang}
                    </span>
                    <span className="text-[11.5px] font-semibold text-primary whitespace-nowrap tabular-nums">
                      {formatNumber(item.activeBatches)} batch aktif
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="text-[18px] leading-[24px] font-bold text-text-primary tabular-nums">
                      {formatNumber(item.totalSisa)} dus
                    </span>
                    <span className="text-[12.5px] font-medium text-text-secondary tabular-nums">
                      {formatRupiah(item.nilaiPersediaan)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="bg-surface border border-border rounded-card shadow-card overflow-hidden">
        <div className="p-4 border-b border-border-subtle flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-placeholder"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Cari kode batch, barang, atau supplier..."
              aria-label="Cari batch stok"
              className="h-[38px] w-full rounded-control border border-border bg-surface pl-9 pr-3 text-[13.5px] leading-[20px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <select
            value={selectedBarangId}
            onChange={(event) =>
              pilihFilterBarang(
                event.target.value === 'Semua'
                  ? 'Semua'
                  : Number(event.target.value),
              )
            }
            aria-label="Filter berdasarkan barang"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          >
            <option value="Semua">Semua Barang</option>
            {barangList.map((barang) => (
              <option key={barang.id_barang} value={String(barang.id_barang)}>
                {barang.nama_barang}
              </option>
            ))}
          </select>

          <select
            value={batchStatusFilter}
            onChange={(event) =>
              setBatchStatusFilter(
                event.target.value as 'Semua' | 'Tersedia' | 'Habis',
              )
            }
            aria-label="Filter status batch"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          >
            <option value="Semua">Semua Batch</option>
            <option value="Tersedia">Tersedia (Sisa &gt; 0)</option>
            <option value="Habis">Habis (Sisa = 0)</option>
          </select>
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
        ) : filteredBatches.length === 0 ? (
          <div className="px-5 py-12 text-center flex flex-col items-center gap-2">
            <span className="h-10 w-10 rounded-card bg-surface-muted text-text-secondary flex items-center justify-center mb-1">
              <Boxes className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="text-[14px] leading-[20px] font-semibold text-text-primary">
              {orderedBatches.length === 0
                ? 'Stok masih kosong'
                : 'Batch stok tidak ditemukan'}
            </p>
            <p className="text-[13px] leading-[18px] text-text-secondary max-w-md">
              {orderedBatches.length === 0
                ? 'Belum ada batch persediaan tercatat. Catat transaksi pada menu Pembelian Baru untuk membentuk batch stok pertama.'
                : 'Sesuaikan filter barang atau status batch untuk melihat daftar batch lainnya.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" data-testid="stok-batch-table">
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[11.5px] leading-[16px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  <th className="px-4 py-3">Urutan FIFO</th>
                  <th className="px-4 py-3">Kode Batch</th>
                  <th className="px-4 py-3">Tanggal Masuk</th>
                  <th className="px-4 py-3">Barang</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3 text-right">Qty Awal</th>
                  <th className="px-4 py-3 text-right">HPP / Dus</th>
                  <th className="px-4 py-3 text-right">Sisa</th>
                  <th className="px-4 py-3 text-right">Nilai Persediaan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-[13.5px] leading-[20px]">
                {filteredBatches.map((batch) => {
                  const sisa = Number(batch.sisa ?? 0);
                  const hpp = Number(batch.hpp_per_dus ?? 0);
                  const nilaiPersediaan = sisa * hpp;
                  const fifoRank = fifoRankByBatchId.get(batch.id_batch);

                  return (
                    <tr
                      key={batch.id_batch}
                      data-testid={`batch-row-${batch.id_batch}`}
                      className={`hover:bg-canvas/60 transition-colors ${
                        sisa === 0 ? 'opacity-65' : ''
                      }`}
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        {fifoRank === 1 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-badge bg-primary text-white text-[11px] leading-[15px] font-semibold">
                            Prioritas #1
                          </span>
                        ) : fifoRank ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-badge bg-primary-soft text-primary text-[11px] leading-[15px] font-semibold tabular-nums">
                            Urutan #{fifoRank}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-badge bg-surface-muted text-text-secondary text-[11px] leading-[15px] font-semibold">
                            Habis
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap tabular-nums">
                        {batch.kode_batch}
                      </td>
                      <td className="px-4 py-3 text-text-secondary whitespace-nowrap tabular-nums">
                        {formatTanggal(batch.tanggal)}
                      </td>
                      <td className="px-4 py-3 font-medium text-text-primary">
                        {batch.barang?.nama_barang ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-text-secondary">
                        {batch.supplier?.nama_supplier ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-right text-text-secondary whitespace-nowrap tabular-nums">
                        {formatNumber(batch.qty_awal)} dus
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-text-primary whitespace-nowrap tabular-nums">
                        {formatRupiah(hpp)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-text-primary whitespace-nowrap tabular-nums">
                        {formatNumber(sisa)} dus
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-text-primary whitespace-nowrap tabular-nums">
                        {formatRupiah(nilaiPersediaan)}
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
