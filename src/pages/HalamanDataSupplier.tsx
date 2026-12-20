import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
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
import { extractApiError, formatNumber } from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import type { MasterStatus, Supplier, SupplierPayload } from '../types/master';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ConfirmActionModal } from '../components/ui/ConfirmActionModal';

interface SupplierFormState {
  nama_supplier: string;
  no_hp: string;
  alamat: string;
  catatan: string;
  status: MasterStatus;
}

const INITIAL_FORM_STATE: SupplierFormState = {
  nama_supplier: '',
  no_hp: '',
  alamat: '',
  catatan: '',
  status: 'Aktif',
};

export function HalamanDataSupplier() {
  const [supplierList, setSupplierList] = useState<Supplier[]>([]);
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
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [formState, setFormState] = useState<SupplierFormState>(INITIAL_FORM_STATE);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState<{
    mode: 'delete' | 'toggle-status';
    supplier: Supplier;
  } | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isConfirmProcessing, setIsConfirmProcessing] = useState(false);

  const tampilDaftarSupplier = useCallback((daftarSupplier: Supplier[]): void => {
    setSupplierList(daftarSupplier);
    setPageError(null);
  }, []);

  const tampilNotifikasi = (
    pesan: string,
    type: 'success' | 'error' = 'success',
  ): void => {
    setFeedback({ type, message: pesan });
  };

  useEffect(() => {
    let isActive = true;

    api
      .get<ApiSuccessResponse<Supplier[]>>('/supplier')
      .then((res) => {
        if (!isActive) return;
        tampilDaftarSupplier(res.data.data ?? []);
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(error, 'Gagal memuat data supplier.');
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
  }, [reloadNonce, tampilDaftarSupplier]);

  const refreshData = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const metrics = useMemo(() => {
    const aktif = supplierList.filter((item) => item.status === 'Aktif').length;
    return {
      total: supplierList.length,
      aktif,
      nonaktif: supplierList.length - aktif,
    };
  }, [supplierList]);

  const filteredSuppliers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return supplierList.filter((item) => {
      if (statusFilter !== 'Semua' && item.status !== statusFilter) {
        return false;
      }

      if (query) {
        return (
          item.nama_supplier.toLowerCase().includes(query) ||
          (item.no_hp ?? '').toLowerCase().includes(query) ||
          (item.alamat ?? '').toLowerCase().includes(query) ||
          (item.catatan ?? '').toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [supplierList, searchQuery, statusFilter]);

  const tampilFormSupplier = (dataSupplier?: Supplier): void => {
    if (dataSupplier) {
      setEditingSupplier(dataSupplier);
      setFormState({
        nama_supplier: dataSupplier.nama_supplier,
        no_hp: dataSupplier.no_hp ?? '',
        alamat: dataSupplier.alamat ?? '',
        catatan: dataSupplier.catatan ?? '',
        status: dataSupplier.status,
      });
    } else {
      setEditingSupplier(null);
      setFormState(INITIAL_FORM_STATE);
    }
    setFieldErrors({});
    setFormError(null);
    setIsFormOpen(true);
  };

  const inputDataSupplier = (
    namaSupplier: string,
    noHP: string,
    alamat: string,
    catatan: string,
    status: MasterStatus = formState.status,
  ): void => {
    setFormState({
      nama_supplier: namaSupplier,
      no_hp: noHP,
      alamat,
      catatan,
      status,
    });
    if (namaSupplier !== formState.nama_supplier && fieldErrors.nama_supplier) {
      setFieldErrors((prev) => ({ ...prev, nama_supplier: '' }));
    }
  };

  const klikSimpan = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setFormError(null);

    const trimmedName = formState.nama_supplier.trim();
    if (!trimmedName) {
      setFieldErrors({ nama_supplier: 'Field wajib diisi' });
      return;
    }

    const payload: SupplierPayload = {
      nama_supplier: trimmedName,
      no_hp: formState.no_hp.trim() || null,
      alamat: formState.alamat.trim() || null,
      catatan: formState.catatan.trim() || null,
      status: formState.status,
    };

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      if (editingSupplier) {
        const res = await api.put<ApiSuccessResponse<Supplier>>(
          `/supplier/${editingSupplier.id_supplier}`,
          payload,
        );
        tampilNotifikasi(res.data.message || 'Supplier berhasil diperbarui.', 'success');
      } else {
        const res = await api.post<ApiSuccessResponse<Supplier>>(
          '/supplier',
          payload,
        );
        tampilNotifikasi(res.data.message || 'Supplier berhasil ditambahkan.', 'success');
      }

      setIsFormOpen(false);
      refreshData();
    } catch (error) {
      const extracted = extractApiError(
        error,
        editingSupplier
          ? 'Gagal memperbarui supplier.'
          : 'Gagal menambahkan supplier.',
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

  const klikHapus = (idSupplier: number): void => {
    const target = supplierList.find((item) => item.id_supplier === idSupplier);
    if (!target) return;
    setConfirmTarget({ mode: 'delete', supplier: target });
    setConfirmError(null);
  };

  const openToggleStatusModal = (supplier: Supplier): void => {
    setConfirmTarget({ mode: 'toggle-status', supplier });
    setConfirmError(null);
  };

  const handleConfirmAction = async () => {
    if (!confirmTarget) return;
    setIsConfirmProcessing(true);
    setConfirmError(null);

    try {
      if (confirmTarget.mode === 'delete') {
        const res = await api.delete<ApiSuccessResponse<unknown>>(
          `/supplier/${confirmTarget.supplier.id_supplier}`,
        );
        tampilNotifikasi(res.data.message || 'Supplier berhasil dihapus.', 'success');
      } else {
        const nextStatus: MasterStatus =
          confirmTarget.supplier.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
        const res = await api.put<ApiSuccessResponse<Supplier>>(
          `/supplier/${confirmTarget.supplier.id_supplier}`,
          { status: nextStatus },
        );
        tampilNotifikasi(
          res.data.message ||
            `Status supplier berhasil diubah menjadi ${nextStatus}.`,
          'success',
        );
      }

      setConfirmTarget(null);
      refreshData();
    } catch (error) {
      const extracted = extractApiError(error, 'Gagal memproses aksi supplier.');
      if (confirmTarget.mode === 'delete' && extracted.status === 409) {
        if (confirmTarget.supplier.status === 'Nonaktif') {
          tampilNotifikasi(
            `Supplier "${confirmTarget.supplier.nama_supplier}" sudah pernah dipakai pembelian dan saat ini sudah berstatus Nonaktif.`,
            'error',
          );
          setConfirmTarget(null);
          return;
        }

        try {
          await api.put<ApiSuccessResponse<Supplier>>(
            `/supplier/${confirmTarget.supplier.id_supplier}`,
            { status: 'Nonaktif' },
          );
          tampilNotifikasi(
            `Supplier "${confirmTarget.supplier.nama_supplier}" sudah pernah dipakai pada pembelian sehingga dinonaktifkan sebagai gantinya.`,
            'success',
          );
          setConfirmTarget(null);
          refreshData();
        } catch (deactivateError) {
          const fallbackErr = extractApiError(
            deactivateError,
            'Gagal menonaktifkan supplier.',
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
          Kelola daftar pemasok barang grosir, kontak, alamat, dan catatan kerja sama.
        </p>

        <button
          type="button"
          onClick={() => tampilFormSupplier()}
          className="inline-flex items-center gap-1.5 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-white transition-colors shadow-card"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Tambah Supplier</span>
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
        aria-label="Ringkasan data supplier"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3.5"
      >
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Supplier
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
            {isLoading ? '-' : formatNumber(metrics.total)}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Supplier Aktif
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-success tabular-nums">
            {isLoading ? '-' : formatNumber(metrics.aktif)}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Supplier Nonaktif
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
              placeholder="Cari nama supplier, no HP, alamat, atau catatan..."
              aria-label="Cari supplier"
              className="h-[38px] w-full rounded-control border border-border bg-surface pl-9 pr-3 text-[13.5px] leading-[20px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as 'Semua' | MasterStatus)
            }
            aria-label="Filter status supplier"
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
        ) : filteredSuppliers.length === 0 ? (
          <div className="px-5 py-12 text-center flex flex-col items-center gap-2">
            <p className="text-[14px] leading-[20px] font-semibold text-text-primary">
              {supplierList.length === 0
                ? 'Belum ada data supplier'
                : 'Data supplier tidak ditemukan'}
            </p>
            <p className="text-[13px] leading-[18px] text-text-secondary max-w-md">
              {supplierList.length === 0
                ? 'Tambahkan supplier pertama agar dapat dipilih saat mencatat pembelian barang.'
                : 'Ubah kata kunci pencarian atau filter status untuk melihat supplier lainnya.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" data-testid="supplier-table">
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[11.5px] leading-[16px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  <th className="px-4 py-3">Nama Supplier</th>
                  <th className="px-4 py-3">No. HP</th>
                  <th className="px-4 py-3">Alamat</th>
                  <th className="px-4 py-3">Catatan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-[13.5px] leading-[20px]">
                {filteredSuppliers.map((supplier) => (
                  <tr
                    key={supplier.id_supplier}
                    data-testid={`supplier-row-${supplier.id_supplier}`}
                    className="hover:bg-canvas/60 transition-colors"
                  >
                    <td className="px-4 py-3 font-semibold text-text-primary">
                      {supplier.nama_supplier}
                    </td>
                    <td className="px-4 py-3 text-text-secondary whitespace-nowrap tabular-nums">
                      {supplier.no_hp || '-'}
                    </td>
                    <td className="px-4 py-3 text-text-secondary max-w-[240px]">
                      <span className="line-clamp-2">{supplier.alamat || '-'}</span>
                    </td>
                    <td className="px-4 py-3 text-text-secondary max-w-[200px]">
                      <span className="line-clamp-2">{supplier.catatan || '-'}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={supplier.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => tampilFormSupplier(supplier)}
                          title={`Ubah ${supplier.nama_supplier}`}
                          aria-label={`Ubah ${supplier.nama_supplier}`}
                          className="p-1.5 rounded-control border border-border bg-surface text-text-secondary hover:border-primary hover:text-primary transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openToggleStatusModal(supplier)}
                          title={
                            supplier.status === 'Aktif'
                              ? `Nonaktifkan ${supplier.nama_supplier}`
                              : `Aktifkan ${supplier.nama_supplier}`
                          }
                          aria-label={
                            supplier.status === 'Aktif'
                              ? `Nonaktifkan ${supplier.nama_supplier}`
                              : `Aktifkan ${supplier.nama_supplier}`
                          }
                          className="p-1.5 rounded-control border border-border bg-surface text-text-secondary hover:border-warning hover:text-warning transition-colors"
                        >
                          <Power className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => klikHapus(supplier.id_supplier)}
                          title={`Hapus ${supplier.nama_supplier}`}
                          aria-label={`Hapus ${supplier.nama_supplier}`}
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

      <Modal
        isOpen={isFormOpen}
        onClose={() => !isSubmitting && setIsFormOpen(false)}
        title={editingSupplier ? 'Ubah Supplier' : 'Tambah Supplier'}
        subtitle={
          editingSupplier
            ? 'Perbarui informasi kontak, alamat, dan catatan supplier.'
            : 'Tambahkan pemasok baru untuk pencatatan pembelian barang.'
        }
        testId="supplier-form-modal"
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
              htmlFor="supplier-nama"
              className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
            >
              Nama Supplier <span className="text-danger font-normal">*</span>
            </label>
            <input
              id="supplier-nama"
              name="nama_supplier"
              type="text"
              maxLength={100}
              value={formState.nama_supplier}
              onChange={(event) =>
                inputDataSupplier(
                  event.target.value,
                  formState.no_hp,
                  formState.alamat,
                  formState.catatan,
                )
              }
              placeholder="Contoh: CV Sumber Makmur"
              aria-invalid={Boolean(fieldErrors.nama_supplier)}
              className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:ring-2 ${
                fieldErrors.nama_supplier
                  ? 'border-danger focus:border-danger focus:ring-danger/15'
                  : 'border-border focus:border-primary focus:ring-primary-ring'
              }`}
            />
            {fieldErrors.nama_supplier && (
              <p role="alert" className="text-[12px] leading-[16px] text-danger">
                {fieldErrors.nama_supplier}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="supplier-hp"
                className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
              >
                No. HP
              </label>
              <input
                id="supplier-hp"
                name="no_hp"
                type="tel"
                maxLength={20}
                value={formState.no_hp}
                onChange={(event) =>
                  inputDataSupplier(
                    formState.nama_supplier,
                    event.target.value,
                    formState.alamat,
                    formState.catatan,
                  )
                }
                placeholder="08xxxxxxxxxx"
                className="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
              />
              {fieldErrors.no_hp && (
                <p role="alert" className="text-[12px] leading-[16px] text-danger">
                  {fieldErrors.no_hp}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="supplier-status"
                className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
              >
                Status <span className="text-danger font-normal">*</span>
              </label>
              <select
                id="supplier-status"
                name="status"
                value={formState.status}
                onChange={(event) =>
                  inputDataSupplier(
                    formState.nama_supplier,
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
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="supplier-alamat"
              className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
            >
              Alamat
            </label>
            <textarea
              id="supplier-alamat"
              name="alamat"
              rows={2}
              maxLength={255}
              value={formState.alamat}
              onChange={(event) =>
                inputDataSupplier(
                  formState.nama_supplier,
                  formState.no_hp,
                  event.target.value,
                  formState.catatan,
                )
              }
              placeholder="Alamat lengkap gudang atau kantor supplier"
              className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
            {fieldErrors.alamat && (
              <p role="alert" className="text-[12px] leading-[16px] text-danger">
                {fieldErrors.alamat}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="supplier-catatan"
              className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
            >
              Catatan
            </label>
            <textarea
              id="supplier-catatan"
              name="catatan"
              rows={2}
              maxLength={255}
              value={formState.catatan}
              onChange={(event) =>
                inputDataSupplier(
                  formState.nama_supplier,
                  formState.no_hp,
                  formState.alamat,
                  event.target.value,
                )
              }
              placeholder="Contoh: Supplier utama Minyakita, jadwal kirim Selasa & Jumat"
              className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
            {fieldErrors.catatan && (
              <p role="alert" className="text-[12px] leading-[16px] text-danger">
                {fieldErrors.catatan}
              </p>
            )}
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
              <span>{editingSupplier ? 'Simpan Perubahan' : 'Simpan Supplier'}</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmActionModal
        isOpen={Boolean(confirmTarget)}
        onClose={() => !isConfirmProcessing && setConfirmTarget(null)}
        title={
          confirmTarget?.mode === 'delete'
            ? 'Hapus Data Supplier'
            : confirmTarget?.supplier.status === 'Aktif'
              ? 'Nonaktifkan Supplier'
              : 'Aktifkan Kembali Supplier'
        }
        description={
          confirmTarget?.mode === 'delete'
            ? `Hapus supplier "${confirmTarget.supplier.nama_supplier}"? Jika belum pernah dipakai pembelian, data dihapus permanen; jika sudah pernah dipakai, statusnya otomatis diubah menjadi Nonaktif.`
            : confirmTarget?.supplier.status === 'Aktif'
              ? `Nonaktifkan supplier "${confirmTarget.supplier.nama_supplier}"? Supplier nonaktif tidak dapat dipilih pada Pembelian Baru.`
              : `Aktifkan kembali supplier "${confirmTarget?.supplier.nama_supplier ?? ''}" agar dapat dipilih pada Pembelian Baru?`
        }
        confirmLabel={
          confirmTarget?.mode === 'delete'
            ? 'Hapus Supplier'
            : confirmTarget?.supplier.status === 'Aktif'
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
