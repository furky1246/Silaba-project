import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Power,
  RefreshCw,
  Search,
  StickyNote,
  Trash2,
  User,
} from 'lucide-react';
import api from '../lib/api';
import {
  extractApiError,
  formatNumber,
  formatRupiah,
  formatTanggal,
} from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import type {
  MasterStatus,
  Pelanggan,
  PelangganPayload,
  PenjualanItem,
} from '../types/master';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ConfirmActionModal } from '../components/ui/ConfirmActionModal';

interface PelangganFormState {
  nama_toko: string;
  nama_pemilik: string;
  no_hp: string;
  alamat: string;
  catatan: string;
  status: MasterStatus;
}

interface DetailPelangganState {
  pelanggan: Pelanggan;
  riwayatTransaksi: PenjualanItem[];
}

const INITIAL_FORM_STATE: PelangganFormState = {
  nama_toko: '',
  nama_pemilik: '',
  no_hp: '',
  alamat: '',
  catatan: '',
  status: 'Aktif',
};

export function HalamanDataPelanggan() {
  const { id } = useParams<{ id?: string }>();
  const isDetailRoute = Boolean(id);
  const pelangganId = id ? Number(id) : NaN;
  const invalidDetailId =
    isDetailRoute && (!Number.isInteger(pelangganId) || pelangganId < 1);

  const [pelangganList, setPelangganList] = useState<Pelanggan[]>([]);
  const [detailPelanggan, setDetailPelanggan] =
    useState<DetailPelangganState | null>(null);
  const [detailNotFound, setDetailNotFound] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | MasterStatus>('Semua');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPelanggan, setEditingPelanggan] = useState<Pelanggan | null>(null);
  const [formState, setFormState] = useState<PelangganFormState>(INITIAL_FORM_STATE);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState<{
    mode: 'delete' | 'toggle-status';
    pelanggan: Pelanggan;
  } | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isConfirmProcessing, setIsConfirmProcessing] = useState(false);

  const tampilDaftarPelanggan = useCallback((daftarPelanggan: Pelanggan[]): void => {
    setPelangganList(daftarPelanggan);
    setPageError(null);
  }, []);

  const tampilDetailPelanggan = useCallback(
    (nextDetail: DetailPelangganState): void => {
      setDetailPelanggan(nextDetail);
      setDetailNotFound(false);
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
    if (invalidDetailId) {
      return;
    }

    let isActive = true;

    if (isDetailRoute) {
      Promise.all([
        api.get<ApiSuccessResponse<Pelanggan>>(`/pelanggan/${pelangganId}`),
        api.get<ApiSuccessResponse<PenjualanItem[]>>('/penjualan'),
      ])
        .then(([pelangganRes, penjualanRes]) => {
          if (!isActive) return;
          const allSales = penjualanRes.data.data ?? [];
          tampilDetailPelanggan({
            pelanggan: pelangganRes.data.data,
            riwayatTransaksi: allSales.filter(
              (sale) => Number(sale.id_pelanggan) === pelangganId,
            ),
          });
        })
        .catch((error) => {
          if (!isActive) return;
          const extracted = extractApiError(error, 'Gagal memuat detail pelanggan.');
          if (extracted.status === 404) {
            setDetailNotFound(true);
          } else {
            setPageError(extracted.message);
          }
        })
        .finally(() => {
          if (isActive) {
            setIsLoading(false);
          }
        });
    } else {
      api
        .get<ApiSuccessResponse<Pelanggan[]>>('/pelanggan')
        .then((res) => {
          if (!isActive) return;
          tampilDaftarPelanggan(res.data.data ?? []);
        })
        .catch((error) => {
          if (!isActive) return;
          const extracted = extractApiError(error, 'Gagal memuat data pelanggan.');
          setPageError(extracted.message);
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
    pelangganId,
    reloadNonce,
    tampilDaftarPelanggan,
    tampilDetailPelanggan,
  ]);

  const refreshData = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const metrics = useMemo(() => {
    const aktif = pelangganList.filter((item) => item.status === 'Aktif').length;
    return {
      total: pelangganList.length,
      aktif,
      nonaktif: pelangganList.length - aktif,
    };
  }, [pelangganList]);

  const filteredPelanggan = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return pelangganList.filter((item) => {
      if (statusFilter !== 'Semua' && item.status !== statusFilter) {
        return false;
      }

      if (query) {
        return (
          item.nama_toko.toLowerCase().includes(query) ||
          (item.nama_pemilik ?? '').toLowerCase().includes(query) ||
          (item.no_hp ?? '').toLowerCase().includes(query) ||
          (item.alamat ?? '').toLowerCase().includes(query) ||
          (item.catatan ?? '').toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [pelangganList, searchQuery, statusFilter]);

  const detailSummary = useMemo(() => {
    const riwayat = detailPelanggan?.riwayatTransaksi ?? [];
    let totalPembelian = 0;
    let totalDus = 0;

    for (const sale of riwayat) {
      totalPembelian += Number(sale.omzet ?? 0);
      totalDus += Number(sale.jumlah ?? 0);
    }

    return {
      totalTransaksi: riwayat.length,
      totalPembelian,
      totalDus,
      transaksiTerakhir: riwayat[0]?.tanggal ?? null,
    };
  }, [detailPelanggan]);

  const tampilFormPelanggan = (dataPelanggan?: Pelanggan): void => {
    if (dataPelanggan) {
      setEditingPelanggan(dataPelanggan);
      setFormState({
        nama_toko: dataPelanggan.nama_toko,
        nama_pemilik: dataPelanggan.nama_pemilik ?? '',
        no_hp: dataPelanggan.no_hp ?? '',
        alamat: dataPelanggan.alamat ?? '',
        catatan: dataPelanggan.catatan ?? '',
        status: dataPelanggan.status,
      });
    } else {
      setEditingPelanggan(null);
      setFormState(INITIAL_FORM_STATE);
    }
    setFieldErrors({});
    setFormError(null);
    setIsFormOpen(true);
  };

  const inputDataPelanggan = (
    namaToko: string,
    namaPemilik: string,
    noHP: string,
    alamat: string,
    catatan: string,
    status: MasterStatus = formState.status,
  ): void => {
    setFormState({
      nama_toko: namaToko,
      nama_pemilik: namaPemilik,
      no_hp: noHP,
      alamat,
      catatan,
      status,
    });
    if (namaToko !== formState.nama_toko && fieldErrors.nama_toko) {
      setFieldErrors((prev) => ({ ...prev, nama_toko: '' }));
    }
  };

  const klikSimpan = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setFormError(null);

    const trimmedToko = formState.nama_toko.trim();
    if (!trimmedToko) {
      setFieldErrors({ nama_toko: 'Field wajib diisi' });
      return;
    }

    const payload: PelangganPayload = {
      nama_toko: trimmedToko,
      nama_pemilik: formState.nama_pemilik.trim() || null,
      no_hp: formState.no_hp.trim() || null,
      alamat: formState.alamat.trim() || null,
      catatan: formState.catatan.trim() || null,
      status: formState.status,
    };

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      if (editingPelanggan) {
        const res = await api.put<ApiSuccessResponse<Pelanggan>>(
          `/pelanggan/${editingPelanggan.id_pelanggan}`,
          payload,
        );
        if (isDetailRoute && detailPelanggan) {
          tampilDetailPelanggan({
            ...detailPelanggan,
            pelanggan: res.data.data,
          });
        }
        tampilNotifikasi(res.data.message || 'Pelanggan berhasil diperbarui.', 'success');
      } else {
        const res = await api.post<ApiSuccessResponse<Pelanggan>>(
          '/pelanggan',
          payload,
        );
        tampilNotifikasi(res.data.message || 'Pelanggan berhasil ditambahkan.', 'success');
      }

      setIsFormOpen(false);
      if (!isDetailRoute) {
        refreshData();
      }
    } catch (error) {
      const extracted = extractApiError(
        error,
        editingPelanggan
          ? 'Gagal memperbarui pelanggan.'
          : 'Gagal menambahkan pelanggan.',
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

  const klikHapus = (idPelanggan: number): void => {
    const target = pelangganList.find((item) => item.id_pelanggan === idPelanggan);
    if (!target) return;
    setConfirmTarget({ mode: 'delete', pelanggan: target });
    setConfirmError(null);
  };

  const openToggleStatusModal = (pelanggan: Pelanggan): void => {
    setConfirmTarget({ mode: 'toggle-status', pelanggan });
    setConfirmError(null);
  };

  const handleConfirmAction = async () => {
    if (!confirmTarget) return;
    setIsConfirmProcessing(true);
    setConfirmError(null);

    try {
      if (confirmTarget.mode === 'delete') {
        const res = await api.delete<ApiSuccessResponse<unknown>>(
          `/pelanggan/${confirmTarget.pelanggan.id_pelanggan}`,
        );
        tampilNotifikasi(res.data.message || 'Pelanggan berhasil dihapus.', 'success');
      } else {
        const nextStatus: MasterStatus =
          confirmTarget.pelanggan.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
        const res = await api.put<ApiSuccessResponse<Pelanggan>>(
          `/pelanggan/${confirmTarget.pelanggan.id_pelanggan}`,
          { status: nextStatus },
        );
        tampilNotifikasi(
          res.data.message ||
            `Status pelanggan berhasil diubah menjadi ${nextStatus}.`,
          'success',
        );
      }

      setConfirmTarget(null);
      refreshData();
    } catch (error) {
      const extracted = extractApiError(error, 'Gagal memproses aksi pelanggan.');
      if (confirmTarget.mode === 'delete' && extracted.status === 409) {
        if (confirmTarget.pelanggan.status === 'Nonaktif') {
          tampilNotifikasi(
            `Pelanggan "${confirmTarget.pelanggan.nama_toko}" sudah pernah bertransaksi dan saat ini sudah berstatus Nonaktif.`,
            'error',
          );
          setConfirmTarget(null);
          return;
        }

        try {
          await api.put<ApiSuccessResponse<Pelanggan>>(
            `/pelanggan/${confirmTarget.pelanggan.id_pelanggan}`,
            { status: 'Nonaktif' },
          );
          tampilNotifikasi(
            `Pelanggan "${confirmTarget.pelanggan.nama_toko}" sudah pernah bertransaksi sehingga dinonaktifkan sebagai gantinya.`,
            'success',
          );
          setConfirmTarget(null);
          refreshData();
        } catch (deactivateError) {
          const fallbackErr = extractApiError(
            deactivateError,
            'Gagal menonaktifkan pelanggan.',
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

  const formModal = (
    <Modal
      isOpen={isFormOpen}
      onClose={() => !isSubmitting && setIsFormOpen(false)}
      title={editingPelanggan ? 'Ubah Pelanggan' : 'Tambah Pelanggan'}
      subtitle={
        editingPelanggan
          ? 'Perbarui profil toko pelanggan grosir dan catatannya.'
          : 'Tambahkan pelanggan grosir baru untuk transaksi penjualan.'
      }
      testId={isDetailRoute ? 'pelanggan-detail-edit-modal' : 'pelanggan-form-modal'}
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
            htmlFor="pelanggan-nama-toko"
            className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
          >
            Nama Toko <span className="text-danger font-normal">*</span>
          </label>
          <input
            id="pelanggan-nama-toko"
            name="nama_toko"
            type="text"
            maxLength={100}
            value={formState.nama_toko}
            onChange={(event) =>
              inputDataPelanggan(
                event.target.value,
                formState.nama_pemilik,
                formState.no_hp,
                formState.alamat,
                formState.catatan,
              )
            }
            placeholder="Contoh: Toko Berkah Jaya"
            aria-invalid={Boolean(fieldErrors.nama_toko)}
            className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:ring-2 ${
              fieldErrors.nama_toko
                ? 'border-danger focus:border-danger focus:ring-danger/15'
                : 'border-border focus:border-primary focus:ring-primary-ring'
            }`}
          />
          {fieldErrors.nama_toko && (
            <p role="alert" className="text-[12px] leading-[16px] text-danger">
              {fieldErrors.nama_toko}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="pelanggan-pemilik"
              className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
            >
              Nama Pemilik
            </label>
            <input
              id="pelanggan-pemilik"
              name="nama_pemilik"
              type="text"
              maxLength={100}
              value={formState.nama_pemilik}
              onChange={(event) =>
                inputDataPelanggan(
                  formState.nama_toko,
                  event.target.value,
                  formState.no_hp,
                  formState.alamat,
                  formState.catatan,
                )
              }
              placeholder="Contoh: Pak Budi"
              className="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="pelanggan-hp"
              className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
            >
              No. HP
            </label>
            <input
              id="pelanggan-hp"
              name="no_hp"
              type="tel"
              maxLength={20}
              value={formState.no_hp}
              onChange={(event) =>
                inputDataPelanggan(
                  formState.nama_toko,
                  formState.nama_pemilik,
                  event.target.value,
                  formState.alamat,
                  formState.catatan,
                )
              }
              placeholder="08xxxxxxxxxx"
              className="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="pelanggan-alamat"
            className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
          >
            Alamat
          </label>
          <textarea
            id="pelanggan-alamat"
            name="alamat"
            rows={2}
            maxLength={255}
            value={formState.alamat}
            onChange={(event) =>
              inputDataPelanggan(
                formState.nama_toko,
                formState.nama_pemilik,
                formState.no_hp,
                event.target.value,
                formState.catatan,
              )
            }
            placeholder="Alamat toko pelanggan"
            className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="pelanggan-catatan"
            className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
          >
            Catatan
          </label>
          <textarea
            id="pelanggan-catatan"
            name="catatan"
            rows={2}
            maxLength={255}
            value={formState.catatan}
            onChange={(event) =>
              inputDataPelanggan(
                formState.nama_toko,
                formState.nama_pemilik,
                formState.no_hp,
                formState.alamat,
                event.target.value,
              )
            }
            placeholder="Contoh: Pelanggan tetap pengambilan mingguan"
            className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="pelanggan-status"
            className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
          >
            Status <span className="text-danger font-normal">*</span>
          </label>
          <select
            id="pelanggan-status"
            name="status"
            value={formState.status}
            onChange={(event) =>
              inputDataPelanggan(
                formState.nama_toko,
                formState.nama_pemilik,
                formState.no_hp,
                formState.alamat,
                formState.catatan,
                event.target.value as MasterStatus,
              )
            }
            className="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-[14px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          >
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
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
            <span>{editingPelanggan ? 'Simpan Perubahan' : 'Simpan Pelanggan'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );

  // Mode Detail Pelanggan (/pelanggan/:id)
  if (isDetailRoute) {
    if (invalidDetailId || (!isLoading && detailNotFound)) {
      return (
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
          <Link
            to="/pelanggan"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline w-fit"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Daftar Pelanggan</span>
          </Link>
          <div className="bg-surface border border-border rounded-card shadow-card p-8 text-center flex flex-col items-center gap-2">
            <p className="text-[16px] font-bold text-text-primary">
              Data pelanggan tidak ditemukan
            </p>
            <p className="text-[13.5px] text-text-secondary">
              Pelanggan yang diminta tidak tersedia atau sudah dihapus dari sistem.
            </p>
          </div>
        </div>
      );
    }

    const pelanggan = detailPelanggan?.pelanggan ?? null;
    const riwayatTransaksi = detailPelanggan?.riwayatTransaksi ?? [];

    return (
      <div className="max-w-6xl mx-auto flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/pelanggan"
            className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Daftar Pelanggan</span>
          </Link>

          {pelanggan && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => tampilFormPelanggan(pelanggan)}
                className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-text-primary hover:border-primary hover:text-primary transition-colors shadow-card"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ubah Pelanggan</span>
              </button>
              <Link
                to="/penjualan/baru"
                className="inline-flex items-center gap-1.5 rounded-control bg-primary hover:bg-primary-hover px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-white transition-colors shadow-card"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Penjualan Baru</span>
              </Link>
            </div>
          )}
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
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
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

        <section className="bg-surface border border-border rounded-card shadow-card p-5 flex flex-col gap-4">
          {isLoading ? (
            <div className="flex flex-col gap-3">
              <div className="h-7 w-56 rounded bg-surface-muted animate-pulse" />
              <div className="h-4 w-80 rounded bg-surface-muted animate-pulse" />
            </div>
          ) : pelanggan ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-border-subtle">
                <div>
                  <h2 className="text-[20px] leading-[26px] font-bold tracking-[-0.02em] text-text-primary">
                    {pelanggan.nama_toko}
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-text-secondary">
                    ID Pelanggan #{pelanggan.id_pelanggan}
                  </p>
                </div>
                <StatusBadge status={pelanggan.status} />
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[13.5px] leading-[20px]">
                <div className="flex items-start gap-2.5">
                  <User className="h-4 w-4 text-text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                      Nama Pemilik
                    </dt>
                    <dd className="mt-0.5 font-medium text-text-primary">
                      {pelanggan.nama_pemilik || '-'}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 text-text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                      No. HP
                    </dt>
                    <dd className="mt-0.5 font-medium text-text-primary tabular-nums">
                      {pelanggan.no_hp || '-'}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                      Alamat
                    </dt>
                    <dd className="mt-0.5 text-text-primary">
                      {pelanggan.alamat || '-'}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <StickyNote className="h-4 w-4 text-text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                      Catatan
                    </dt>
                    <dd className="mt-0.5 text-text-primary">
                      {pelanggan.catatan || '-'}
                    </dd>
                  </div>
                </div>
              </dl>
            </>
          ) : null}
        </section>

        <section
          aria-label="Ringkasan transaksi pelanggan"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
        >
          <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
            <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
              Total Transaksi
            </p>
            <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
              {isLoading ? '-' : `${formatNumber(detailSummary.totalTransaksi)} transaksi`}
            </p>
          </div>

          <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
            <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
              Total Pembelian
            </p>
            <p className="mt-1 text-[20px] leading-[26px] font-bold text-primary tabular-nums">
              {isLoading ? '-' : formatRupiah(detailSummary.totalPembelian)}
            </p>
          </div>

          <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
            <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
              Total Volume
            </p>
            <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
              {isLoading ? '-' : `${formatNumber(detailSummary.totalDus)} dus`}
            </p>
          </div>

          <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
            <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
              Transaksi Terakhir
            </p>
            <p className="mt-1 text-[17px] leading-[26px] font-bold text-text-primary tabular-nums">
              {isLoading ? '-' : formatTanggal(detailSummary.transaksiTerakhir)}
            </p>
          </div>
        </section>

        <section
          aria-labelledby="riwayat-pelanggan-heading"
          className="bg-surface border border-border rounded-card shadow-card overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-border-subtle">
            <h3
              id="riwayat-pelanggan-heading"
              className="text-[15.5px] leading-[22px] font-bold text-text-primary"
            >
              Riwayat Transaksi Pelanggan
            </h3>
            <p className="text-[12.5px] leading-[17px] text-text-secondary">
              Daftar seluruh pembelian grosir yang tercatat atas pelanggan ini
            </p>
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
          ) : riwayatTransaksi.length === 0 ? (
            <div className="px-5 py-10 text-center flex flex-col items-center gap-1.5">
              <p className="text-[14px] leading-[20px] font-semibold text-text-primary">
                Belum ada riwayat transaksi
              </p>
              <p className="text-[13px] leading-[18px] text-text-secondary max-w-md">
                Pelanggan ini belum memiliki transaksi penjualan yang tercatat di sistem.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table
                className="w-full text-left border-collapse"
                data-testid="pelanggan-riwayat-table"
              >
                <thead>
                  <tr className="border-b border-border-subtle bg-canvas text-[11.5px] leading-[16px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                    <th className="px-4 py-3">No. Nota</th>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Barang</th>
                    <th className="px-4 py-3 text-right">Jumlah</th>
                    <th className="px-4 py-3 text-right">Harga / Dus</th>
                    <th className="px-4 py-3">Metode</th>
                    <th className="px-4 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-[13.5px] leading-[20px]">
                  {riwayatTransaksi.map((trx) => (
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
                        {trx.barang?.nama_barang ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-right text-text-primary whitespace-nowrap tabular-nums">
                        {formatNumber(trx.jumlah)} dus
                      </td>
                      <td className="px-4 py-3 text-right text-text-secondary whitespace-nowrap tabular-nums">
                        {formatRupiah(trx.harga_jual_per_dus)}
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {formModal}
      </div>
    );
  }

  // Mode Daftar Pelanggan (/pelanggan)
  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] leading-[18px] text-text-secondary">
          Kelola daftar toko pelanggan grosir, pemilik, kontak, catatan, serta riwayat pembeliannya.
        </p>

        <button
          type="button"
          onClick={() => tampilFormPelanggan()}
          className="inline-flex items-center gap-1.5 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-white transition-colors shadow-card"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Tambah Pelanggan</span>
        </button>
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
        aria-label="Ringkasan data pelanggan"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3.5"
      >
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Pelanggan
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
            {isLoading ? '-' : formatNumber(metrics.total)}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Pelanggan Aktif
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-success tabular-nums">
            {isLoading ? '-' : formatNumber(metrics.aktif)}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Pelanggan Nonaktif
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-secondary tabular-nums">
            {isLoading ? '-' : formatNumber(metrics.nonaktif)}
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
              placeholder="Cari nama toko, pemilik, no HP, alamat, atau catatan..."
              aria-label="Cari pelanggan"
              className="h-[38px] w-full rounded-control border border-border bg-surface pl-9 pr-3 text-[13.5px] leading-[20px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as 'Semua' | MasterStatus)
            }
            aria-label="Filter status pelanggan"
            className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
          >
            <option value="Semua">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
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
        ) : filteredPelanggan.length === 0 ? (
          <div className="px-5 py-12 text-center flex flex-col items-center gap-2">
            <p className="text-[14px] leading-[20px] font-semibold text-text-primary">
              {pelangganList.length === 0
                ? 'Belum ada data pelanggan'
                : 'Data pelanggan tidak ditemukan'}
            </p>
            <p className="text-[13px] leading-[18px] text-text-secondary max-w-md">
              {pelangganList.length === 0
                ? 'Tambahkan toko pelanggan grosir pertama agar dapat dipilih pada transaksi Penjualan Baru.'
                : 'Ubah kata kunci pencarian atau filter status untuk melihat pelanggan lainnya.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" data-testid="pelanggan-table">
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[11.5px] leading-[16px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  <th className="px-4 py-3">Nama Toko</th>
                  <th className="px-4 py-3">Pemilik</th>
                  <th className="px-4 py-3">No. HP</th>
                  <th className="px-4 py-3">Alamat</th>
                  <th className="px-4 py-3">Catatan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-[13.5px] leading-[20px]">
                {filteredPelanggan.map((pelanggan) => (
                  <tr
                    key={pelanggan.id_pelanggan}
                    data-testid={`pelanggan-row-${pelanggan.id_pelanggan}`}
                    className="hover:bg-canvas/60 transition-colors"
                  >
                    <td className="px-4 py-3 font-semibold text-primary">
                      <Link
                        to={`/pelanggan/${pelanggan.id_pelanggan}`}
                        className="hover:underline"
                      >
                        {pelanggan.nama_toko}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-text-primary">
                      {pelanggan.nama_pemilik || '-'}
                    </td>
                    <td className="px-4 py-3 text-text-secondary whitespace-nowrap tabular-nums">
                      {pelanggan.no_hp || '-'}
                    </td>
                    <td className="px-4 py-3 text-text-secondary max-w-[200px]">
                      <span className="line-clamp-2">{pelanggan.alamat || '-'}</span>
                    </td>
                    <td className="px-4 py-3 text-text-secondary max-w-[180px]">
                      <span className="line-clamp-2">{pelanggan.catatan || '-'}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={pelanggan.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Link
                          to={`/pelanggan/${pelanggan.id_pelanggan}`}
                          title={`Detail ${pelanggan.nama_toko}`}
                          aria-label={`Detail ${pelanggan.nama_toko}`}
                          className="p-1.5 rounded-control border border-border bg-surface text-text-secondary hover:border-primary hover:text-primary transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => tampilFormPelanggan(pelanggan)}
                          title={`Ubah ${pelanggan.nama_toko}`}
                          aria-label={`Ubah ${pelanggan.nama_toko}`}
                          className="p-1.5 rounded-control border border-border bg-surface text-text-secondary hover:border-primary hover:text-primary transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openToggleStatusModal(pelanggan)}
                          title={
                            pelanggan.status === 'Aktif'
                              ? `Nonaktifkan ${pelanggan.nama_toko}`
                              : `Aktifkan ${pelanggan.nama_toko}`
                          }
                          aria-label={
                            pelanggan.status === 'Aktif'
                              ? `Nonaktifkan ${pelanggan.nama_toko}`
                              : `Aktifkan ${pelanggan.nama_toko}`
                          }
                          className="p-1.5 rounded-control border border-border bg-surface text-text-secondary hover:border-warning hover:text-warning transition-colors"
                        >
                          <Power className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => klikHapus(pelanggan.id_pelanggan)}
                          title={`Hapus ${pelanggan.nama_toko}`}
                          aria-label={`Hapus ${pelanggan.nama_toko}`}
                          className="p-1.5 rounded-control border border-border bg-surface text-text-secondary hover:border-danger-border hover:bg-danger-soft hover:text-danger transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formModal}

      <ConfirmActionModal
        isOpen={Boolean(confirmTarget)}
        onClose={() => !isConfirmProcessing && setConfirmTarget(null)}
        title={
          confirmTarget?.mode === 'delete'
            ? 'Hapus Data Pelanggan'
            : confirmTarget?.pelanggan.status === 'Aktif'
              ? 'Nonaktifkan Pelanggan'
              : 'Aktifkan Kembali Pelanggan'
        }
        description={
          confirmTarget?.mode === 'delete'
            ? `Hapus pelanggan "${confirmTarget.pelanggan.nama_toko}"? Jika belum pernah bertransaksi, data dihapus permanen; jika sudah pernah bertransaksi, statusnya otomatis diubah menjadi Nonaktif.`
            : confirmTarget?.pelanggan.status === 'Aktif'
              ? `Nonaktifkan pelanggan "${confirmTarget.pelanggan.nama_toko}"? Pelanggan nonaktif tidak dapat dipilih pada Penjualan Baru.`
              : `Aktifkan kembali pelanggan "${confirmTarget?.pelanggan.nama_toko ?? ''}" agar dapat dipilih pada Penjualan Baru?`
        }
        confirmLabel={
          confirmTarget?.mode === 'delete'
            ? 'Hapus Pelanggan'
            : confirmTarget?.pelanggan.status === 'Aktif'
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
