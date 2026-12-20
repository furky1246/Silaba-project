import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Info,
  Loader2,
  ReceiptText,
  RefreshCw,
} from 'lucide-react';
import api from '../lib/api';
import {
  extractApiError,
  formatNumber,
  formatRupiah,
  getTodayIsoDate,
} from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import type { MetodePembayaran } from '../types/master';
import type {
  CreatePenjualanResponseData,
  PenjualanFormBarang,
  PenjualanFormData,
  PenjualanFormPelanggan,
  PenjualanPayload,
  RekomendasiHargaData,
} from '../types/transaksi';

interface PenjualanFormState {
  tanggal: string;
  id_pelanggan: string;
  id_barang: string;
  jumlah: string;
  harga_jual_per_dus: string;
  metode_pembayaran: MetodePembayaran;
}

export function HalamanPenjualanBaru() {
  const navigate = useNavigate();

  const [pelangganList, setPelangganList] = useState<PenjualanFormPelanggan[]>([]);
  const [barangList, setBarangList] = useState<PenjualanFormBarang[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [formState, setFormState] = useState<PenjualanFormState>(() => ({
    tanggal: getTodayIsoDate(),
    id_pelanggan: '',
    id_barang: '',
    jumlah: '1',
    harga_jual_per_dus: '',
    metode_pembayaran: 'Cash',
  }));

  const [rekomendasi, setRekomendasi] = useState<RekomendasiHargaData | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const tampilFormPenjualan = useCallback(
    (
      daftarPelanggan: PenjualanFormPelanggan[],
      daftarBarang: PenjualanFormBarang[],
    ): void => {
      setPelangganList(daftarPelanggan);
      setBarangList(daftarBarang);
      setLoadError(null);
    },
    [],
  );

  const tampilHargaRekomendasi = useCallback(
    (hargaRekomendasi: RekomendasiHargaData | null): void => {
      setRekomendasi(hargaRekomendasi);
    },
    [],
  );

  const tampilKonfirmasi = (pesan: string): void => {
    setFormError(pesan);
  };

  useEffect(() => {
    let isActive = true;

    api
      .get<ApiSuccessResponse<PenjualanFormData>>('/penjualan/form-data')
      .then((res) => {
        if (!isActive) return;
        tampilFormPenjualan(
          res.data.data?.pelanggan ?? [],
          res.data.data?.barang ?? [],
        );
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(
          error,
          'Gagal memuat data pelanggan dan barang aktif.',
        );
        setLoadError(extracted.message);
      })
      .finally(() => {
        if (isActive) {
          setIsLoadingOptions(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [reloadNonce, tampilFormPenjualan]);

  const handleReloadOptions = useCallback(() => {
    setIsLoadingOptions(true);
    setLoadError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const selectedBarang = useMemo(
    () =>
      barangList.find((b) => String(b.id_barang) === formState.id_barang) ?? null,
    [barangList, formState.id_barang],
  );

  useEffect(() => {
    if (!selectedBarang || selectedBarang.total_stok <= 0) {
      return;
    }

    let isActive = true;

    api
      .get<ApiSuccessResponse<RekomendasiHargaData>>(
        '/penjualan/rekomendasi-harga',
        { params: { id_barang: selectedBarang.id_barang } },
      )
      .then((res) => {
        if (!isActive) return;
        tampilHargaRekomendasi(res.data.data);
      })
      .catch(() => {
        if (!isActive) return;
        tampilHargaRekomendasi(null);
      });

    return () => {
      isActive = false;
    };
  }, [selectedBarang, tampilHargaRekomendasi]);

  const activeRekomendasi =
    selectedBarang &&
    selectedBarang.total_stok > 0 &&
    rekomendasi?.id_barang === selectedBarang.id_barang
      ? rekomendasi
      : null;

  const estimatedOmzet = useMemo(() => {
    const qty = Number(formState.jumlah) || 0;
    const harga = Number(formState.harga_jual_per_dus) || 0;
    return qty > 0 && harga > 0 ? qty * harga : 0;
  }, [formState.jumlah, formState.harga_jual_per_dus]);

  const inputDataPenjualan = (
    dataPenjualan: Partial<PenjualanFormState>,
  ): void => {
    setFormState((prev) => ({ ...prev, ...dataPenjualan }));
    const keys = Object.keys(dataPenjualan);
    if (keys.length > 0) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        for (const key of keys) {
          if (next[key]) next[key] = '';
        }
        return next;
      });
    }
    if (formError) setFormError(null);
  };

  const handleBarangChange = (nextBarangId: string) => {
    const chosen = barangList.find((b) => String(b.id_barang) === nextBarangId);
    const defaultHarga =
      chosen?.harga_rekomendasi != null ? String(Math.round(chosen.harga_rekomendasi)) : '';

    inputDataPenjualan({
      id_barang: nextBarangId,
      harga_jual_per_dus: defaultHarga,
    });
    setFieldErrors((prev) => ({ ...prev, jumlah: '' }));
  };

  const klikSimpan = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    const parsedJumlah = Number(formState.jumlah);
    const parsedHarga = Number(formState.harga_jual_per_dus);

    if (!formState.tanggal) {
      nextErrors.tanggal = 'Field wajib diisi';
    }
    if (!formState.id_pelanggan) {
      nextErrors.id_pelanggan = 'Field wajib diisi';
    }
    if (!formState.id_barang) {
      nextErrors.id_barang = 'Field wajib diisi';
    }
    if (!formState.jumlah.trim()) {
      nextErrors.jumlah = 'Field wajib diisi';
    } else if (!Number.isInteger(parsedJumlah) || parsedJumlah < 1) {
      nextErrors.jumlah = 'Minimal penjualan adalah 1 dus';
    } else if (selectedBarang && selectedBarang.total_stok <= 0) {
      nextErrors.jumlah = 'Stok tidak mencukupi. Stok barang saat ini 0 dus.';
    } else if (selectedBarang && parsedJumlah > selectedBarang.total_stok) {
      nextErrors.jumlah = `Stok tidak mencukupi. Stok tersedia: ${formatNumber(selectedBarang.total_stok)} dus.`;
    }
    if (!formState.harga_jual_per_dus.trim()) {
      nextErrors.harga_jual_per_dus = 'Field wajib diisi';
    } else if (Number.isNaN(parsedHarga) || parsedHarga <= 0) {
      nextErrors.harga_jual_per_dus = 'Harga jual per dus harus lebih dari 0';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    const payload: PenjualanPayload = {
      tanggal: formState.tanggal,
      id_pelanggan: Number(formState.id_pelanggan),
      id_barang: Number(formState.id_barang),
      jumlah: parsedJumlah,
      harga_jual_per_dus: parsedHarga,
      metode_pembayaran: formState.metode_pembayaran,
    };

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await api.post<
        ApiSuccessResponse<CreatePenjualanResponseData>
      >('/penjualan', payload);

      const created = response.data.data.penjualan;
      navigate(`/penjualan/${created.id_penjualan}`, {
        replace: true,
        state: {
          justCreated: true,
          message: response.data.message,
        },
      });
    } catch (error) {
      const extracted = extractApiError(
        error,
        'Terjadi kesalahan saat menyimpan penjualan. Tidak ada perubahan transaksi yang disimpan.',
      );
      if (extracted.status === 422 && Object.keys(extracted.fieldErrors).length > 0) {
        setFieldErrors(extracted.fieldErrors);
      } else {
        tampilKonfirmasi(extracted.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] leading-[18px] text-text-secondary">
          Catat penjualan grosir lunas (minimal 1 dus) dengan alokasi pemotongan stok FIFO otomatis oleh server.
        </p>
        <Link
          to="/penjualan"
          className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Lihat Riwayat Penjualan</span>
        </Link>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger-border bg-danger-soft px-4 py-3 text-[13.5px] leading-[20px] text-danger"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={handleReloadOptions}
            className="inline-flex items-center gap-1.5 rounded-control border border-danger-border bg-surface px-3 py-1 text-[12.5px] font-semibold text-danger"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat ulang</span>
          </button>
        </div>
      )}

      {!isLoadingOptions &&
        !loadError &&
        (pelangganList.length === 0 || barangList.length === 0) && (
          <div className="rounded-card border border-warning-border bg-warning-soft px-4 py-3 text-[13px] leading-[19px] text-warning flex flex-wrap items-center justify-between gap-2">
            <span>
              {pelangganList.length === 0 && barangList.length === 0
                ? 'Belum ada pelanggan dan barang berstatus Aktif. Tambahkan data master terlebih dahulu.'
                : pelangganList.length === 0
                  ? 'Belum ada pelanggan berstatus Aktif. Tambahkan pelanggan di menu Daftar Pelanggan.'
                  : 'Belum ada barang berstatus Aktif. Tambahkan barang di menu Data Barang.'}
            </span>
            <div className="flex items-center gap-3 font-semibold underline">
              {pelangganList.length === 0 && (
                <Link to="/pelanggan">Ke Daftar Pelanggan</Link>
              )}
              {barangList.length === 0 && <Link to="/barang">Ke Data Barang</Link>}
            </div>
          </div>
        )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 bg-surface border border-border rounded-card shadow-card p-5 sm:p-6">
          <h2 className="text-[16px] leading-[22px] font-bold text-text-primary pb-4 border-b border-border-subtle">
            Formulir Penjualan Grosir
          </h2>

          {isLoadingOptions ? (
            <div className="pt-5 flex flex-col gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-10 rounded-control bg-surface-muted animate-pulse" />
              ))}
            </div>
          ) : (
            <form
              onSubmit={klikSimpan}
              noValidate
              className="pt-5 flex flex-col gap-4"
              data-testid="penjualan-form"
            >
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-control border border-danger-border bg-danger-soft px-3.5 py-2.5 text-[13px] leading-[18px] text-danger"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="penjualan-tanggal"
                    className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                  >
                    Tanggal Penjualan <span className="text-danger font-normal">*</span>
                  </label>
                  <input
                    id="penjualan-tanggal"
                    name="tanggal"
                    type="date"
                    value={formState.tanggal}
                    onChange={(event) =>
                      inputDataPenjualan({ tanggal: event.target.value })
                    }
                    aria-invalid={Boolean(fieldErrors.tanggal)}
                    className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary tabular-nums focus:outline-none focus:ring-2 ${
                      fieldErrors.tanggal
                        ? 'border-danger focus:border-danger focus:ring-danger/15'
                        : 'border-border focus:border-primary focus:ring-primary-ring'
                    }`}
                  />
                  {fieldErrors.tanggal && (
                    <p role="alert" className="text-[12px] leading-[16px] text-danger">
                      {fieldErrors.tanggal}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="penjualan-pelanggan"
                    className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                  >
                    Pelanggan (Aktif) <span className="text-danger font-normal">*</span>
                  </label>
                  <select
                    id="penjualan-pelanggan"
                    name="id_pelanggan"
                    value={formState.id_pelanggan}
                    onChange={(event) =>
                      inputDataPenjualan({ id_pelanggan: event.target.value })
                    }
                    aria-invalid={Boolean(fieldErrors.id_pelanggan)}
                    className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary focus:outline-none focus:ring-2 ${
                      fieldErrors.id_pelanggan
                        ? 'border-danger focus:border-danger focus:ring-danger/15'
                        : 'border-border focus:border-primary focus:ring-primary-ring'
                    }`}
                  >
                    <option value="">-- Pilih Pelanggan --</option>
                    {pelangganList.map((pel) => (
                      <option key={pel.id_pelanggan} value={String(pel.id_pelanggan)}>
                        {pel.nama_toko}
                        {pel.nama_pemilik ? ` (${pel.nama_pemilik})` : ''}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.id_pelanggan && (
                    <p role="alert" className="text-[12px] leading-[16px] text-danger">
                      {fieldErrors.id_pelanggan}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="penjualan-barang"
                  className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                >
                  Barang (Aktif) <span className="text-danger font-normal">*</span>
                </label>
                <select
                  id="penjualan-barang"
                  name="id_barang"
                  value={formState.id_barang}
                  onChange={(event) => handleBarangChange(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.id_barang)}
                  className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary focus:outline-none focus:ring-2 ${
                    fieldErrors.id_barang
                      ? 'border-danger focus:border-danger focus:ring-danger/15'
                      : 'border-border focus:border-primary focus:ring-primary-ring'
                  }`}
                >
                  <option value="">-- Pilih Barang --</option>
                  {barangList.map((item) => (
                    <option key={item.id_barang} value={String(item.id_barang)}>
                      {item.nama_barang} — Stok: {formatNumber(item.total_stok)}{' '}
                      {item.satuan}
                    </option>
                  ))}
                </select>
                {fieldErrors.id_barang && (
                  <p role="alert" className="text-[12px] leading-[16px] text-danger">
                    {fieldErrors.id_barang}
                  </p>
                )}
              </div>

              {selectedBarang && (
                <div
                  className={`rounded-control border px-3.5 py-2.5 text-[12.5px] leading-[18px] flex flex-wrap items-center justify-between gap-2 ${
                    selectedBarang.total_stok > 0
                      ? 'border-primary/25 bg-primary-soft/60 text-text-primary'
                      : 'border-warning-border bg-warning-soft text-warning'
                  }`}
                >
                  <span>
                    Stok tersedia:{' '}
                    <strong className="tabular-nums">
                      {formatNumber(selectedBarang.total_stok)} {selectedBarang.satuan}
                    </strong>
                    {selectedBarang.hpp_batch_tertua != null && (
                      <>
                        {' '}
                        &middot; HPP batch tertua:{' '}
                        <strong className="tabular-nums">
                          {formatRupiah(selectedBarang.hpp_batch_tertua)}
                        </strong>
                      </>
                    )}
                  </span>
                  {selectedBarang.harga_rekomendasi != null && (
                    <button
                      type="button"
                      onClick={() =>
                        inputDataPenjualan({
                          harga_jual_per_dus: String(
                            Math.round(selectedBarang.harga_rekomendasi!),
                          ),
                        })
                      }
                      className="font-semibold text-primary hover:underline tabular-nums"
                    >
                      Pakai rekomendasi ({formatRupiah(selectedBarang.harga_rekomendasi)})
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="penjualan-jumlah"
                    className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                  >
                    Jumlah ({selectedBarang?.satuan ?? 'dus'}){' '}
                    <span className="text-danger font-normal">*</span>
                  </label>
                  <input
                    id="penjualan-jumlah"
                    name="jumlah"
                    type="number"
                    min={1}
                    max={
                      selectedBarang && selectedBarang.total_stok > 0
                        ? selectedBarang.total_stok
                        : undefined
                    }
                    step={1}
                    value={formState.jumlah}
                    onChange={(event) =>
                      inputDataPenjualan({ jumlah: event.target.value })
                    }
                    placeholder="Minimal 1 dus"
                    aria-invalid={Boolean(fieldErrors.jumlah)}
                    className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary tabular-nums focus:outline-none focus:ring-2 ${
                      fieldErrors.jumlah
                        ? 'border-danger focus:border-danger focus:ring-danger/15'
                        : 'border-border focus:border-primary focus:ring-primary-ring'
                    }`}
                  />
                  {fieldErrors.jumlah && (
                    <p role="alert" className="text-[12px] leading-[16px] text-danger">
                      {fieldErrors.jumlah}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="penjualan-harga-jual"
                    className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                  >
                    Harga Jual per Dus (Rp){' '}
                    <span className="text-danger font-normal">*</span>
                  </label>
                  <input
                    id="penjualan-harga-jual"
                    name="harga_jual_per_dus"
                    type="number"
                    min={1}
                    step="any"
                    value={formState.harga_jual_per_dus}
                    onChange={(event) =>
                      inputDataPenjualan({ harga_jual_per_dus: event.target.value })
                    }
                    placeholder="Otomatis terisi dari rekomendasi"
                    aria-invalid={Boolean(fieldErrors.harga_jual_per_dus)}
                    className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary tabular-nums focus:outline-none focus:ring-2 ${
                      fieldErrors.harga_jual_per_dus
                        ? 'border-danger focus:border-danger focus:ring-danger/15'
                        : 'border-border focus:border-primary focus:ring-primary-ring'
                    }`}
                  />
                  {fieldErrors.harga_jual_per_dus && (
                    <p role="alert" className="text-[12px] leading-[16px] text-danger">
                      {fieldErrors.harga_jual_per_dus}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[13.5px] leading-[18px] font-semibold text-text-primary">
                  Metode Pembayaran (Lunas){' '}
                  <span className="text-danger font-normal">*</span>
                </span>
                <div className="grid grid-cols-2 gap-3">
                  {(['Cash', 'Transfer'] as const).map((metode) => {
                    const selected = formState.metode_pembayaran === metode;
                    return (
                      <button
                        key={metode}
                        type="button"
                        onClick={() =>
                          inputDataPenjualan({ metode_pembayaran: metode })
                        }
                        aria-pressed={selected}
                        className={`h-[40px] rounded-control border text-[13.5px] font-semibold transition-colors ${
                          selected
                            ? 'border-primary bg-primary text-white shadow-card'
                            : 'border-border bg-surface text-text-secondary hover:bg-canvas hover:text-text-primary'
                        }`}
                      >
                        {metode}
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.metode_pembayaran && (
                  <p role="alert" className="text-[12px] leading-[16px] text-danger">
                    {fieldErrors.metode_pembayaran}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center justify-end gap-2">
                <Link
                  to="/penjualan"
                  className="px-4 py-2 rounded-control border border-border bg-surface text-[13.5px] leading-[18px] font-semibold text-text-secondary hover:bg-canvas hover:text-text-primary transition-colors"
                >
                  Batal
                </Link>
                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    pelangganList.length === 0 ||
                    barangList.length === 0
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active disabled:opacity-60 text-white text-[13.5px] leading-[18px] font-semibold shadow-card transition-colors"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ReceiptText className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {isSubmitting ? 'Memproses FIFO...' : 'Simpan Penjualan'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </section>

        <aside className="lg:col-span-5 bg-surface border border-border rounded-card shadow-card p-5 flex flex-col gap-4 lg:sticky lg:top-20">
          <div className="pb-3 border-b border-border-subtle">
            <h2 className="text-[15.5px] leading-[22px] font-bold text-text-primary">
              Ringkasan Penjualan
            </h2>
            <p className="text-[12.5px] text-text-secondary">
              Total tagihan pelanggan &amp; acuan batch tertua dari server
            </p>
          </div>

          <dl className="flex flex-col gap-2.5 text-[13.5px] leading-[20px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-text-secondary">Jumlah Jual</dt>
              <dd className="font-medium text-text-primary tabular-nums">
                {formatNumber(Number(formState.jumlah) || 0)}{' '}
                {selectedBarang?.satuan ?? 'dus'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-text-secondary">Harga Jual / Dus</dt>
              <dd className="font-medium text-text-primary tabular-nums">
                {formatRupiah(Number(formState.harga_jual_per_dus) || 0)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-text-secondary">Pembayaran</dt>
              <dd className="font-semibold text-text-primary">
                {formState.metode_pembayaran} (Lunas)
              </dd>
            </div>

            <div className="pt-3 mt-1 border-t border-border-subtle flex items-center justify-between gap-2">
              <dt className="font-bold text-text-primary">Total Omzet</dt>
              <dd
                data-testid="penjualan-total-omzet"
                className="text-[19px] leading-[24px] font-bold text-primary tabular-nums"
              >
                {formatRupiah(estimatedOmzet)}
              </dd>
            </div>
          </dl>

          {activeRekomendasi && (
            <div className="rounded-control bg-canvas border border-border-subtle px-3.5 py-3 flex flex-col gap-1.5 text-[12.5px]">
              <p className="font-semibold text-text-primary">
                Acuan Batch Tertua ({activeRekomendasi.kode_batch})
              </p>
              <div className="flex justify-between text-text-secondary">
                <span>HPP Batch Tertua</span>
                <span className="font-medium text-text-primary tabular-nums">
                  {formatRupiah(activeRekomendasi.hpp_batch_tertua)}
                </span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Sisa Batch Tertua</span>
                <span className="font-medium text-text-primary tabular-nums">
                  {formatNumber(activeRekomendasi.sisa_batch_tertua)} dus
                </span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Harga Rekomendasi (+{formatRupiah(activeRekomendasi.margin)})</span>
                <span className="font-semibold text-primary tabular-nums">
                  {formatRupiah(activeRekomendasi.harga_rekomendasi)}
                </span>
              </div>
            </div>
          )}

          <div className="rounded-control bg-canvas border border-border-subtle px-3.5 py-2.5 flex items-start gap-2 text-[12px] leading-[17px] text-text-secondary">
            <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Pemotongan batch FIFO lintas batch, validasi laba &ge; 0, serta perhitungan Total HPP dan Laba diproses final secara atomik oleh server.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
