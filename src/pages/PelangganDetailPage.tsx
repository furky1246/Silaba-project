import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  StickyNote,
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

interface EditPelangganState {
  nama_toko: string;
  nama_pemilik: string;
  no_hp: string;
  alamat: string;
  catatan: string;
  status: MasterStatus;
}

export function PelangganDetailPage() {
  const { id } = useParams<{ id: string }>();
  const pelangganId = Number(id);

  const [pelanggan, setPelanggan] = useState<Pelanggan | null>(null);
  const [penjualanList, setPenjualanList] = useState<PenjualanItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Edit Modal
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [formState, setFormState] = useState<EditPelangganState>({
    nama_toko: '',
    nama_pemilik: '',
    no_hp: '',
    alamat: '',
    catatan: '',
    status: 'Aktif',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!Number.isInteger(pelangganId) || pelangganId < 1) {
      return;
    }

    let isActive = true;

    Promise.all([
      api.get<ApiSuccessResponse<Pelanggan>>(`/pelanggan/${pelangganId}`),
      api.get<ApiSuccessResponse<PenjualanItem[]>>('/penjualan'),
    ])
      .then(([pelangganRes, penjualanRes]) => {
        if (!isActive) return;
        setPelanggan(pelangganRes.data.data);
        const allSales = penjualanRes.data.data ?? [];
        setPenjualanList(
          allSales.filter((sale) => Number(sale.id_pelanggan) === pelangganId),
        );
        setNotFound(false);
        setPageError(null);
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(error, 'Gagal memuat detail pelanggan.');
        if (extracted.status === 404) {
          setNotFound(true);
        } else {
          setPageError(extracted.message);
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [pelangganId, reloadNonce]);

  const invalidId = !Number.isInteger(pelangganId) || pelangganId < 1;

  const refreshData = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const summary = useMemo(() => {
    let totalPembelian = 0;
    let totalDus = 0;

    for (const sale of penjualanList) {
      totalPembelian += Number(sale.omzet ?? 0);
      totalDus += Number(sale.jumlah ?? 0);
    }

    return {
      totalTransaksi: penjualanList.length,
      totalPembelian,
      totalDus,
      transaksiTerakhir: penjualanList[0]?.tanggal ?? null,
    };
  }, [penjualanList]);

  const openEditModal = () => {
    if (!pelanggan) return;
    setFormState({
      nama_toko: pelanggan.nama_toko,
      nama_pemilik: pelanggan.nama_pemilik ?? '',
      no_hp: pelanggan.no_hp ?? '',
      alamat: pelanggan.alamat ?? '',
      catatan: pelanggan.catatan ?? '',
      status: pelanggan.status,
    });
    setFieldErrors({});
    setFormError(null);
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pelanggan) return;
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
      const res = await api.put<ApiSuccessResponse<Pelanggan>>(
        `/pelanggan/${pelanggan.id_pelanggan}`,
        payload,
      );
      setPelanggan(res.data.data);
      setFeedback(res.data.message || 'Data pelanggan berhasil diperbarui.');
      setIsEditOpen(false);
    } catch (error) {
      const extracted = extractApiError(error, 'Gagal memperbarui pelanggan.');
      if (extracted.status === 422 && Object.keys(extracted.fieldErrors).length > 0) {
        setFieldErrors(extracted.fieldErrors);
      } else {
        setFormError(extracted.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (invalidId || (!isLoading && notFound)) {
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

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      {/* Top Action Row */}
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
              onClick={openEditModal}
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

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-control border border-success-border bg-success-soft px-4 py-2.5 text-[13px] leading-[18px] text-success"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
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

      {/* Customer Profile Card */}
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

      {/* Customer Purchase Summary Strip */}
      <section
        aria-label="Ringkasan transaksi pelanggan"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Transaksi
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
            {isLoading ? '-' : `${formatNumber(summary.totalTransaksi)} transaksi`}
          </p>
        </div>

        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Pembelian
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-primary tabular-nums">
            {isLoading ? '-' : formatRupiah(summary.totalPembelian)}
          </p>
        </div>

        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Total Volume
          </p>
          <p className="mt-1 text-[20px] leading-[26px] font-bold text-text-primary tabular-nums">
            {isLoading ? '-' : `${formatNumber(summary.totalDus)} dus`}
          </p>
        </div>

        <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
          <p className="text-[12px] leading-[16px] font-semibold text-text-secondary">
            Transaksi Terakhir
          </p>
          <p className="mt-1 text-[17px] leading-[26px] font-bold text-text-primary tabular-nums">
            {isLoading ? '-' : formatTanggal(summary.transaksiTerakhir)}
          </p>
        </div>
      </section>

      {/* Customer Transaction History Table */}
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
        ) : penjualanList.length === 0 ? (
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
                {penjualanList.map((trx) => (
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

      {/* Edit Modal */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => !isSubmitting && setIsEditOpen(false)}
        title="Ubah Pelanggan"
        subtitle="Perbarui informasi toko pelanggan grosir."
        testId="pelanggan-detail-edit-modal"
      >
        <form onSubmit={handleEditSubmit} noValidate className="flex flex-col gap-4">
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
              htmlFor="detail-pelanggan-nama-toko"
              className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
            >
              Nama Toko <span className="text-danger font-normal">*</span>
            </label>
            <input
              id="detail-pelanggan-nama-toko"
              type="text"
              maxLength={100}
              value={formState.nama_toko}
              onChange={(event) => {
                setFormState((prev) => ({ ...prev, nama_toko: event.target.value }));
                if (fieldErrors.nama_toko) {
                  setFieldErrors((prev) => ({ ...prev, nama_toko: '' }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.nama_toko)}
              className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary focus:outline-none focus:ring-2 ${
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
                htmlFor="detail-pelanggan-pemilik"
                className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
              >
                Nama Pemilik
              </label>
              <input
                id="detail-pelanggan-pemilik"
                type="text"
                maxLength={100}
                value={formState.nama_pemilik}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...prev,
                    nama_pemilik: event.target.value,
                  }))
                }
                className="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-[14px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="detail-pelanggan-hp"
                className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
              >
                No. HP
              </label>
              <input
                id="detail-pelanggan-hp"
                type="tel"
                maxLength={20}
                value={formState.no_hp}
                onChange={(event) =>
                  setFormState((prev) => ({ ...prev, no_hp: event.target.value }))
                }
                className="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-[14px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="detail-pelanggan-alamat"
              className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
            >
              Alamat
            </label>
            <textarea
              id="detail-pelanggan-alamat"
              rows={2}
              maxLength={255}
              value={formState.alamat}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, alamat: event.target.value }))
              }
              className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="detail-pelanggan-catatan"
              className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
            >
              Catatan
            </label>
            <textarea
              id="detail-pelanggan-catatan"
              rows={2}
              maxLength={255}
              value={formState.catatan}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, catatan: event.target.value }))
              }
              className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="detail-pelanggan-status"
              className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
            >
              Status <span className="text-danger font-normal">*</span>
            </label>
            <select
              id="detail-pelanggan-status"
              value={formState.status}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  status: event.target.value as MasterStatus,
                }))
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
              onClick={() => setIsEditOpen(false)}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-control border border-border bg-surface text-[13.5px] leading-[18px] font-semibold text-text-secondary hover:bg-canvas hover:text-text-primary disabled:opacity-60 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-control bg-primary hover:bg-primary-hover text-white text-[13.5px] leading-[18px] font-semibold shadow-card disabled:opacity-65 transition-colors"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
