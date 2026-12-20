import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import api from '../lib/api';
import { extractApiError, formatNumber, formatRupiah } from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import type {
  Barang,
  BarangPayload,
  BatchStokItem,
  LaporanStokData,
  MasterStatus,
} from '../types/master';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ConfirmActionModal } from '../components/ui/ConfirmActionModal';

interface BarangStockSummary {
  totalStok: number;
  nilaiPersediaan: number;
  hppFifoAktif: number | null;
  activeBatchCount: number;
}

interface BarangFormState {
  nama_barang: string;
  satuan: string;
  isi_per_dus: string;
  status: MasterStatus;
}

const INITIAL_FORM_STATE: BarangFormState = {
  nama_barang: '',
  satuan: 'dus',
  isi_per_dus: '12',
  status: 'Aktif',
};

export function HalamanDataBarang() {
  const [barangList, setBarangList] = useState<Barang[]>([]);
  const [batchList, setBatchList] = useState<BatchStokItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | MasterStatus>('Semua');
  const [stockFilter, setStockFilter] = useState<'Semua' | 'Tersedia' | 'Kosong'>('Semua');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBarang, setEditingBarang] = useState<Barang | null>(null);
  const [formState, setFormState] = useState<BarangFormState>(INITIAL_FORM_STATE);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState<{
    mode: 'delete' | 'toggle-status';
    barang: Barang;
  } | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isConfirmProcessing, setIsConfirmProcessing] = useState(false);

  const tampilDaftarBarang = useCallback(
    (daftarBarang: Barang[], daftarBatch: BatchStokItem[]): void => {
      setBarangList(daftarBarang);
      setBatchList(daftarBatch);
      setPageError(null);
    },
    [],
  );

  const tampilNotifikasi = (
    pesan: string,
    type: 'success' | 'error' = 'success',
  ): void => {
    setFeedback({ type, message: pesan });
  };

  useEffect(() => {
    let isActive = true;

    Promise.all([
      api.get<ApiSuccessResponse<Barang[]>>('/barang'),
      api.get<ApiSuccessResponse<LaporanStokData>>('/laporan', {
        params: { jenis: 'stok' },
      }),
    ])
      .then(([barangRes, stokRes]) => {
        if (!isActive) return;
        tampilDaftarBarang(
          barangRes.data.data ?? [],
          stokRes.data.data?.detail ?? [],
        );
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(error, 'Gagal memuat data barang.');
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
  }, [reloadNonce, tampilDaftarBarang]);

  const refreshData = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const stockSummaryByBarang = useMemo(() => {
    const map = new Map<number, BarangStockSummary>();

    for (const batch of batchList) {
      const idBarang = batch.barang?.id_barang ?? batch.id_barang;
      if (!idBarang) continue;

      const sisa = Number(batch.sisa ?? 0);
      const hpp = Number(batch.hpp_per_dus ?? 0);
      const current = map.get(idBarang) ?? {
        totalStok: 0,
        nilaiPersediaan: 0,
        hppFifoAktif: null,
        activeBatchCount: 0,
      };

      current.totalStok += sisa;
      if (sisa > 0) {
        current.nilaiPersediaan += sisa * hpp;
        current.activeBatchCount += 1;
        if (current.hppFifoAktif === null) {
          current.hppFifoAktif = hpp;
        }
      }

      map.set(idBarang, current);
    }

    return map;
  }, [batchList]);

  const metrics = useMemo(() => {
    let aktifCount = 0;
    let totalStok = 0;
    let totalNilai = 0;

    for (const item of barangList) {
      if (item.status === 'Aktif') aktifCount += 1;
      const summary = stockSummaryByBarang.get(item.id_barang);
      if (summary) {
        totalStok += summary.totalStok;
        totalNilai += summary.nilaiPersediaan;
      }
    }

    return {
      totalJenis: barangList.length,
      aktifCount,
      totalStok,
      totalNilai,
    };
  }, [barangList, stockSummaryByBarang]);

  const filteredBarang = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return barangList.filter((item) => {
      if (statusFilter !== 'Semua' && item.status !== statusFilter) {
        return false;
      }

      const stok = stockSummaryByBarang.get(item.id_barang)?.totalStok ?? 0;
      if (stockFilter === 'Tersedia' && stok <= 0) {
        return false;
      }
      if (stockFilter === 'Kosong' && stok > 0) {
        return false;
      }

      if (query) {
        const matchesName = item.nama_barang.toLowerCase().includes(query);
        const matchesUnit = item.satuan.toLowerCase().includes(query);
        return matchesName || matchesUnit;
      }

      return true;
    });
  }, [barangList, searchQuery, statusFilter, stockFilter, stockSummaryByBarang]);

  const tampilFormBarang = (dataBarang?: Barang): void => {
    if (dataBarang) {
      setEditingBarang(dataBarang);
      setFormState({
        nama_barang: dataBarang.nama_barang,
        satuan: dataBarang.satuan,
        isi_per_dus: String(dataBarang.isi_per_dus),
        status: dataBarang.status,
      });
    } else {
      setEditingBarang(null);
      setFormState(INITIAL_FORM_STATE);
    }
    setFieldErrors({});
    setFormError(null);
    setIsFormOpen(true);
  };

  const inputDataBarang = (
    namaBarang: string,
    satuan: string,
    isiPerDus: string,
    status: MasterStatus,
  ): void => {
    setFormState({
      nama_barang: namaBarang,
      satuan,
      isi_per_dus: isiPerDus,
      status,
    });
    if (namaBarang !== formState.nama_barang && fieldErrors.nama_barang) {
      setFieldErrors((prev) => ({ ...prev, nama_barang: '' }));
    }
    if (satuan !== formState.satuan && fieldErrors.satuan) {
      setFieldErrors((prev) => ({ ...prev, satuan: '' }));
    }
    if (isiPerDus !== formState.isi_per_dus && fieldErrors.isi_per_dus) {
      setFieldErrors((prev) => ({ ...prev, isi_per_dus: '' }));
    }
  };

  const klikSimpan = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    const trimmedName = formState.nama_barang.trim();
    const trimmedSatuan = formState.satuan.trim();
    const parsedIsi = Number(formState.isi_per_dus);

    if (!trimmedName) {
      nextErrors.nama_barang = 'Field wajib diisi';
    }
    if (!trimmedSatuan) {
      nextErrors.satuan = 'Field wajib diisi';
    }
    if (!formState.isi_per_dus.trim()) {
      nextErrors.isi_per_dus = 'Field wajib diisi';
    } else if (!Number.isInteger(parsedIsi) || parsedIsi < 1) {
      nextErrors.isi_per_dus = 'Isi per dus harus bilangan bulat minimal 1';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    const payload: BarangPayload = {
      nama_barang: trimmedName,
      satuan: trimmedSatuan,
      isi_per_dus: parsedIsi,
      status: formState.status,
    };

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      if (editingBarang) {
        const res = await api.put<ApiSuccessResponse<Barang>>(
          `/barang/${editingBarang.id_barang}`,
          payload,
        );
        tampilNotifikasi(res.data.message || 'Barang berhasil diperbarui.', 'success');
      } else {
        const res = await api.post<ApiSuccessResponse<Barang>>('/barang', payload);
        tampilNotifikasi(res.data.message || 'Barang berhasil ditambahkan.', 'success');
      }

      setIsFormOpen(false);
      refreshData();
    } catch (error) {
      const extracted = extractApiError(
        error,
        editingBarang ? 'Gagal memperbarui barang.' : 'Gagal menambahkan barang.',
      );
      if (extracted.status === 422 && Object.keys(extracted.fieldErrors).length > 0) {
        setFieldErrors(extracted.fieldErrors);
      } else {
        setFormError(extracted.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const klikHapus = (idBarang: number): void => {
    const target = barangList.find((item) => item.id_barang === idBarang);
    if (!target) return;
    setConfirmTarget({ mode: 'delete', barang: target });
    setConfirmError(null);
  };

  const openToggleStatusModal = (barang: Barang): void => {
    setConfirmTarget({ mode: 'toggle-status', barang });
    setConfirmError(null);
  };

  const handleConfirmAction = async () => {
    if (!confirmTarget) return;
    setIsConfirmProcessing(true);
    setConfirmError(null);

    try {
      if (confirmTarget.mode === 'delete') {
        const res = await api.delete<ApiSuccessResponse<unknown>>(
          `/barang/${confirmTarget.barang.id_barang}`,
        );
        tampilNotifikasi(res.data.message || 'Barang berhasil dihapus.', 'success');
      } else {
        const nextStatus: MasterStatus =
          confirmTarget.barang.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
        const res = await api.put<ApiSuccessResponse<Barang>>(
          `/barang/${confirmTarget.barang.id_barang}`,
          { status: nextStatus },
        );
        tampilNotifikasi(
          res.data.message ||
            `Status barang berhasil diubah menjadi ${nextStatus}.`,
          'success',
        );
      }

      setConfirmTarget(null);
      refreshData();
    } catch (error) {
      const extracted = extractApiError(error, 'Gagal memproses aksi barang.');
      if (confirmTarget.mode === 'delete' && extracted.status === 409) {
        if (confirmTarget.barang.status === 'Nonaktif') {
          tampilNotifikasi(
            `Barang "${confirmTarget.barang.nama_barang}" sudah pernah dipakai transaksi dan saat ini sudah berstatus Nonaktif.`,
            'error',
          );
          setConfirmTarget(null);
          return;
        }

        try {
          await api.put<ApiSuccessResponse<Barang>>(
            `/barang/${confirmTarget.barang.id_barang}`,
            { status: 'Nonaktif' },
          );
          tampilNotifikasi(
            `Barang "${confirmTarget.barang.nama_barang}" sudah pernah dipakai dalam transaksi sehingga dinonaktifkan sebagai gantinya.`,
            'success',
          );
          setConfirmTarget(null);
          refreshData();
        } catch (deactivateError) {
          const fallbackErr = extractApiError(
            deactivateError,
            'Gagal menonaktifkan barang.',
          );
          setConfirmError(fallbackErr.message);
        }
      } else {
        setConfirmError(extracted.message);
      }
    } finally {
      setIsConfirmProcessing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] leading-[18px] text-text-secondary">
          Kelola master barang grosir, satuan dus, dan status ketersediaan stok.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/barang/stok"
            className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-text-primary hover:border-primary hover:text-primary transition-colors shadow-card"
          >
            <span>Lihat Stok &amp; Batch</span>
          </Link>
          <button
            type="button"
            onClick={() => tampilFormBarang()}
            className="inline-flex items-center gap-1.5 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-white transition-colors shadow-card"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Tambah Barang</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-control border px-4 py-2.5 text-[13px] leading-[18px] ${
            feedback.type === 'success'
              ? 'border-success-border bg-success-soft text-success'
              : 'border-danger-border bg-danger-soft text-danger'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[12px] font-semibold underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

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
        aria-label="Ringkasan data barang"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Jenis Barang
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
            {isLoading ? '-' : formatNumber(metrics.totalJenis)}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Barang Aktif
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-success tabular-nums">
            {isLoading ? '-' : formatNumber(metrics.aktifCount)}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Stok Tersedia
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
            {isLoading ? '-' : `${formatNumber(metrics.totalStok)} dus`}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Nilai Persediaan
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-primary tabular-nums">
            {isLoading ? '-' : formatRupiah(metrics.totalNilai)}
          </p>
        </div>
      </section>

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
              placeholder="Cari nama barang atau satuan..."
              aria-label="Cari barang"
              className="h-[38px] w-full rounded-control border border-border bg-surface pl-9 pr-3 text-[13.5px] leading-[20px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as 'Semua' | MasterStatus)
            }
            aria-label="Filter status barang"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          >
            <option value="Semua">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>

          <select
            value={stockFilter}
            onChange={(event) =>
              setStockFilter(event.target.value as 'Semua' | 'Tersedia' | 'Kosong')
            }
            aria-label="Filter status stok"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          >
            <option value="Semua">Semua Stok</option>
            <option value="Tersedia">Stok Tersedia</option>
            <option value="Kosong">Stok Kosong</option>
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
        ) : filteredBarang.length === 0 ? (
          <div className="px-5 py-12 text-center flex flex-col items-center gap-2">
            <p className="text-[14px] leading-[20px] font-semibold text-text-primary">
              {barangList.length === 0
                ? 'Belum ada data barang'
                : 'Data barang tidak ditemukan'}
            </p>
            <p className="text-[13px] leading-[18px] text-text-secondary max-w-md">
              {barangList.length === 0
                ? 'Tambahkan barang grosir pertama untuk mulai mencatat pembelian batch dan penjualan FIFO.'
                : 'Ubah kata kunci pencarian atau filter status untuk melihat data lainnya.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" data-testid="barang-table">
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[11.5px] leading-[16px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  <th className="px-4 py-3">Nama Barang</th>
                  <th className="px-4 py-3">Konversi</th>
                  <th className="px-4 py-3 text-right">Stok</th>
                  <th className="px-4 py-3">Status Stok</th>
                  <th className="px-4 py-3 text-right">HPP FIFO Aktif</th>
                  <th className="px-4 py-3 text-right">Nilai Persediaan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-[13.5px] leading-[20px]">
                {filteredBarang.map((item) => {
                  const summary = stockSummaryByBarang.get(item.id_barang);
                  const stok = summary?.totalStok ?? 0;
                  const hppAktif = summary?.hppFifoAktif ?? null;
                  const nilaiPersediaan = summary?.nilaiPersediaan ?? 0;

                  return (
                    <tr
                      key={item.id_barang}
                      data-testid={`barang-row-${item.id_barang}`}
                      className="hover:bg-canvas/60 transition-colors"
                    >
                      <td className="px-4 py-3 font-semibold text-text-primary">
                        {item.nama_barang}
                      </td>
                      <td className="px-4 py-3 text-text-secondary whitespace-nowrap tabular-nums">
                        1 {item.satuan} = {formatNumber(item.isi_per_dus)} pcs
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-text-primary whitespace-nowrap tabular-nums">
                        {formatNumber(stok)} {item.satuan}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-badge text-[11.5px] leading-[16px] font-semibold ${
                            stok > 0
                              ? 'bg-primary-soft text-primary'
                              : 'bg-warning-soft text-warning'
                          }`}
                        >
                          {stok > 0 ? 'Tersedia' : 'Stok Kosong'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-text-primary whitespace-nowrap tabular-nums">
                        {hppAktif !== null ? formatRupiah(hppAktif) : '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-text-primary whitespace-nowrap tabular-nums">
                        {formatRupiah(nilaiPersediaan)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => tampilFormBarang(item)}
                            title={`Ubah ${item.nama_barang}`}
                            aria-label={`Ubah ${item.nama_barang}`}
                            className="p-1.5 rounded-control border border-border bg-surface text-text-secondary hover:border-primary hover:text-primary transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openToggleStatusModal(item)}
                            title={
                              item.status === 'Aktif'
                                ? `Nonaktifkan ${item.nama_barang}`
                                : `Aktifkan ${item.nama_barang}`
                            }
                            aria-label={
                              item.status === 'Aktif'
                                ? `Nonaktifkan ${item.nama_barang}`
                                : `Aktifkan ${item.nama_barang}`
                            }
                            className="p-1.5 rounded-control border border-border bg-surface text-text-secondary hover:border-warning hover:text-warning transition-colors"
                          >
                            <Power className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => klikHapus(item.id_barang)}
                            title={`Hapus ${item.nama_barang}`}
                            aria-label={`Hapus ${item.nama_barang}`}
                            className="p-1.5 rounded-control border border-border bg-surface text-text-secondary hover:border-danger-border hover:bg-danger-soft hover:text-danger transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        isOpen={isFormOpen}
        onClose={() => !isSubmitting && setIsFormOpen(false)}
        title={editingBarang ? 'Ubah Barang' : 'Tambah Barang'}
        subtitle={
          editingBarang
            ? 'Perbarui detail master barang grosir.'
            : 'Tambahkan barang baru untuk pencatatan pembelian dan stok batch.'
        }
        testId="barang-form-modal"
      >
        <form onSubmit={klikSimpan} noValidate className="flex flex-col gap-4">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-control border border-danger-border bg-danger-soft px-3 py-2 text-[13px] leading-[18px] text-danger"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="barang-nama"
              className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
            >
              Nama Barang <span className="text-danger font-normal">*</span>
            </label>
            <input
              id="barang-nama"
              name="nama_barang"
              type="text"
              maxLength={100}
              value={formState.nama_barang}
              onChange={(event) =>
                inputDataBarang(
                  event.target.value,
                  formState.satuan,
                  formState.isi_per_dus,
                  formState.status,
                )
              }
              placeholder="Contoh: Minyakita 1L"
              aria-invalid={Boolean(fieldErrors.nama_barang)}
              className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:ring-2 ${
                fieldErrors.nama_barang
                  ? 'border-danger focus:border-danger focus:ring-danger/15'
                  : 'border-border focus:border-primary focus:ring-primary-ring'
              }`}
            />
            {fieldErrors.nama_barang && (
              <p role="alert" className="text-[12px] leading-[16px] text-danger">
                {fieldErrors.nama_barang}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="barang-satuan"
                className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
              >
                Satuan <span className="text-danger font-normal">*</span>
              </label>
              <input
                id="barang-satuan"
                name="satuan"
                type="text"
                maxLength={20}
                value={formState.satuan}
                onChange={(event) =>
                  inputDataBarang(
                    formState.nama_barang,
                    event.target.value,
                    formState.isi_per_dus,
                    formState.status,
                  )
                }
                placeholder="dus"
                aria-invalid={Boolean(fieldErrors.satuan)}
                className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:ring-2 ${
                  fieldErrors.satuan
                    ? 'border-danger focus:border-danger focus:ring-danger/15'
                    : 'border-border focus:border-primary focus:ring-primary-ring'
                }`}
              />
              {fieldErrors.satuan && (
                <p role="alert" className="text-[12px] leading-[16px] text-danger">
                  {fieldErrors.satuan}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="barang-isi"
                className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
              >
                Isi per Dus (pcs) <span className="text-danger font-normal">*</span>
              </label>
              <input
                id="barang-isi"
                name="isi_per_dus"
                type="number"
                min={1}
                step={1}
                value={formState.isi_per_dus}
                onChange={(event) =>
                  inputDataBarang(
                    formState.nama_barang,
                    formState.satuan,
                    event.target.value,
                    formState.status,
                  )
                }
                placeholder="12"
                aria-invalid={Boolean(fieldErrors.isi_per_dus)}
                className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary tabular-nums placeholder:text-text-placeholder focus:outline-none focus:ring-2 ${
                  fieldErrors.isi_per_dus
                    ? 'border-danger focus:border-danger focus:ring-danger/15'
                    : 'border-border focus:border-primary focus:ring-primary-ring'
                }`}
              />
              {fieldErrors.isi_per_dus && (
                <p role="alert" className="text-[12px] leading-[16px] text-danger">
                  {fieldErrors.isi_per_dus}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="barang-status"
              className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
            >
              Status <span className="text-danger font-normal">*</span>
            </label>
            <select
              id="barang-status"
              name="status"
              value={formState.status}
              onChange={(event) =>
                inputDataBarang(
                  formState.nama_barang,
                  formState.satuan,
                  formState.isi_per_dus,
                  event.target.value as MasterStatus,
                )
              }
              className="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-[14px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            >
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
            <p className="text-[12px] leading-[16px] text-text-secondary">
              Barang berstatus Nonaktif tidak dapat dipilih pada transaksi pembelian atau penjualan baru.
            </p>
          </div>

          <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-control border border-border bg-surface text-[13.5px] leading-[18px] font-semibold text-text-secondary hover:bg-canvas hover:text-text-primary disabled:opacity-60 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active text-white text-[13.5px] leading-[18px] font-semibold shadow-card disabled:opacity-65 transition-colors"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{editingBarang ? 'Simpan Perubahan' : 'Simpan Barang'}</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmActionModal
        isOpen={Boolean(confirmTarget)}
        onClose={() => !isConfirmProcessing && setConfirmTarget(null)}
        title={
          confirmTarget?.mode === 'delete'
            ? 'Hapus Data Barang'
            : confirmTarget?.barang.status === 'Aktif'
              ? 'Nonaktifkan Barang'
              : 'Aktifkan Kembali Barang'
        }
        description={
          confirmTarget?.mode === 'delete'
            ? `Hapus barang "${confirmTarget.barang.nama_barang}"? Jika belum pernah dipakai transaksi, barang dihapus permanen; jika sudah pernah dipakai, statusnya akan otomatis diubah menjadi Nonaktif.`
            : confirmTarget?.barang.status === 'Aktif'
              ? `Nonaktifkan barang "${confirmTarget.barang.nama_barang}"? Barang nonaktif tetap tampil pada riwayat, tetapi tidak bisa dipakai transaksi baru.`
              : `Aktifkan kembali barang "${confirmTarget?.barang.nama_barang ?? ''}" agar dapat dipilih pada transaksi pembelian dan penjualan baru?`
        }
        confirmLabel={
          confirmTarget?.mode === 'delete'
            ? 'Hapus Barang'
            : confirmTarget?.barang.status === 'Aktif'
              ? 'Nonaktifkan'
              : 'Aktifkan'
        }
        confirmTone={confirmTarget?.mode === 'delete' ? 'danger' : 'primary'}
        isProcessing={isConfirmProcessing}
        errorMessage={confirmError}
        onConfirm={() => void handleConfirmAction()}
      />
    </div>
  );
}
