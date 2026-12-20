import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Info,
  Loader2,
  RefreshCw,
  Search,
  ShoppingCart,
} from 'lucide-react';
import api from '../lib/api';
import {
  extractApiError,
  formatNumber,
  formatRupiah,
  getTodayIsoDate,
} from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import type {
  CreatePembelianResponseData,
  PembelianFormBarang,
  PembelianFormData,
  PembelianFormSupplier,
  PembelianPayload,
} from '../types/transaksi';

interface PembelianFormState {
  tanggal: string;
  id_supplier: string;
  id_barang: string;
  jumlah: string;
  harga_beli_per_dus: string;
  biaya_bongkar: string;
  biaya_bahan_bakar: string;
}

export function HalamanPembelianBaru() {
  const navigate = useNavigate();

  const [suppliers, setSuppliers] = useState<PembelianFormSupplier[]>([]);
  const [barangs, setBarangs] = useState<PembelianFormBarang[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [formState, setFormState] = useState<PembelianFormState>(() => ({
    tanggal: getTodayIsoDate(),
    id_supplier: '',
    id_barang: '',
    jumlah: '1',
    harga_beli_per_dus: '',
    biaya_bongkar: '',
    biaya_bahan_bakar: '',
  }));

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lookupKeyword, setLookupKeyword] = useState('');

  const tampilFormPembelian = useCallback(
    (
      daftarSupplier: PembelianFormSupplier[],
      daftarBarang: PembelianFormBarang[],
    ): void => {
      setSuppliers(daftarSupplier);
      setBarangs(daftarBarang);
      setLoadError(null);
    },
    [],
  );

  const tampilNotifikasi = (pesan: string): void => {
    setFormError(pesan);
  };

  useEffect(() => {
    let isActive = true;

    api
      .get<ApiSuccessResponse<PembelianFormData>>('/pembelian/form-data')
      .then((res) => {
        if (!isActive) return;
        tampilFormPembelian(
          res.data.data?.supplier ?? [],
          res.data.data?.barang ?? [],
        );
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(
          error,
          'Gagal memuat data supplier dan barang aktif.',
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
  }, [reloadNonce, tampilFormPembelian]);

  const handleReloadOptions = useCallback(() => {
    setIsLoadingOptions(true);
    setLoadError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const cariSupplierAtauBarang = (kataKunci: string): void => {
    setLookupKeyword(kataKunci);
  };

  const normalizedKeyword = lookupKeyword.trim().toLowerCase();
  const filteredSuppliers = useMemo(() => {
    if (!normalizedKeyword) return suppliers;
    return suppliers.filter((s) =>
      s.nama_supplier.toLowerCase().includes(normalizedKeyword),
    );
  }, [suppliers, normalizedKeyword]);

  const filteredBarangs = useMemo(() => {
    if (!normalizedKeyword) return barangs;
    return barangs.filter((b) =>
      b.nama_barang.toLowerCase().includes(normalizedKeyword),
    );
  }, [barangs, normalizedKeyword]);

  const isLookupNotFound =
    Boolean(normalizedKeyword) &&
    filteredSuppliers.length === 0 &&
    filteredBarangs.length === 0;

  const selectedBarang = useMemo(
    () =>
      barangs.find((b) => String(b.id_barang) === formState.id_barang) ?? null,
    [barangs, formState.id_barang],
  );

  const calculation = useMemo(() => {
    const jumlah = Number(formState.jumlah) || 0;
    const hargaBeli = Number(formState.harga_beli_per_dus) || 0;
    const biayaBongkar = Number(formState.biaya_bongkar) || 0;
    const biayaBbm = Number(formState.biaya_bahan_bakar) || 0;

    const subtotalPembelian =
      jumlah > 0 && hargaBeli > 0 ? jumlah * hargaBeli : 0;
    const totalModal =
      subtotalPembelian + Math.max(0, biayaBongkar) + Math.max(0, biayaBbm);
    const hppPerDus = jumlah > 0 && totalModal > 0 ? totalModal / jumlah : 0;

    return {
      jumlah,
      hargaBeli,
      biayaBongkar: Math.max(0, biayaBongkar),
      biayaBbm: Math.max(0, biayaBbm),
      subtotalPembelian,
      totalModal,
      hppPerDus,
    };
  }, [formState]);

  const inputDataPembelian = (
    dataPembelian: Partial<PembelianFormState>,
  ): void => {
    setFormState((prev) => ({ ...prev, ...dataPembelian }));
    const keys = Object.keys(dataPembelian);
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

  const batalPembelian = (): void => {
    navigate('/pembelian');
  };

  const klikSimpan = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    const parsedJumlah = Number(formState.jumlah);
    const parsedHarga = Number(formState.harga_beli_per_dus);
    const parsedBongkar = formState.biaya_bongkar.trim()
      ? Number(formState.biaya_bongkar)
      : 0;
    const parsedBbm = formState.biaya_bahan_bakar.trim()
      ? Number(formState.biaya_bahan_bakar)
      : 0;

    if (!formState.tanggal) {
      nextErrors.tanggal = 'Field wajib diisi';
    }
    if (!formState.id_supplier) {
      nextErrors.id_supplier = 'Field wajib diisi';
    }
    if (!formState.id_barang) {
      nextErrors.id_barang = 'Field wajib diisi';
    }
    if (!formState.jumlah.trim()) {
      nextErrors.jumlah = 'Field wajib diisi';
    } else if (!Number.isInteger(parsedJumlah) || parsedJumlah < 1) {
      nextErrors.jumlah = 'Jumlah minimal 1 dus';
    }
    if (!formState.harga_beli_per_dus.trim()) {
      nextErrors.harga_beli_per_dus = 'Field wajib diisi';
    } else if (Number.isNaN(parsedHarga) || parsedHarga <= 0) {
      nextErrors.harga_beli_per_dus = 'Harga beli per dus harus lebih dari 0';
    }
    if (Number.isNaN(parsedBongkar) || parsedBongkar < 0) {
      nextErrors.biaya_bongkar = 'Biaya bongkar tidak boleh negatif';
    }
    if (Number.isNaN(parsedBbm) || parsedBbm < 0) {
      nextErrors.biaya_bahan_bakar = 'Biaya bahan bakar tidak boleh negatif';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    const payload: PembelianPayload = {
      tanggal: formState.tanggal,
      id_supplier: Number(formState.id_supplier),
      id_barang: Number(formState.id_barang),
      jumlah: parsedJumlah,
      harga_beli_per_dus: parsedHarga,
      biaya_bongkar: parsedBongkar,
      biaya_bahan_bakar: parsedBbm,
    };

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await api.post<
        ApiSuccessResponse<CreatePembelianResponseData>
      >('/pembelian', payload);

      const created = response.data.data;
      navigate(`/pembelian/${created.pembelian.id_pembelian}`, {
        replace: true,
        state: {
          justCreated: true,
          message: response.data.message,
          kodeBatch: created.batch?.kode_batch,
        },
      });
    } catch (error) {
      const extracted = extractApiError(
        error,
        'Pembelian gagal disimpan. Seluruh proses telah dibatalkan.',
      );
      if (extracted.status === 422 && Object.keys(extracted.fieldErrors).length > 0) {
        setFieldErrors(extracted.fieldErrors);
      } else {
        tampilNotifikasi(extracted.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] leading-[18px] text-text-secondary">
          Catat transaksi pembelian dari supplier aktif untuk membentuk batch stok baru secara atomik.
        </p>
        <Link
          to="/pembelian"
          className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Lihat Riwayat Pembelian</span>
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
            className="inline-flex items-center gap-1.5 rounded-control border border-danger-border bg-surface px-3 py-1 text-[12.5px] font-semibold text-danger hover:bg-danger-soft transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat ulang</span>
          </button>
        </div>
      )}

      {!isLoadingOptions && !loadError && (suppliers.length === 0 || barangs.length === 0) && (
        <div className="rounded-card border border-warning-border bg-warning-soft px-4 py-3 text-[13px] leading-[19px] text-warning flex flex-wrap items-center justify-between gap-2">
          <span>
            {suppliers.length === 0 && barangs.length === 0
              ? 'Belum ada data supplier dan barang berstatus Aktif. Tambahkan terlebih dahulu sebelum mencatat pembelian.'
              : suppliers.length === 0
                ? 'Belum ada supplier berstatus Aktif. Tambahkan supplier di menu Data Supplier.'
                : 'Belum ada barang berstatus Aktif. Tambahkan barang di menu Data Barang.'}
          </span>
          <div className="flex items-center gap-3 font-semibold underline">
            {suppliers.length === 0 && <Link to="/pembelian/supplier">Ke Data Supplier</Link>}
            {barangs.length === 0 && <Link to="/barang">Ke Data Barang</Link>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 bg-surface border border-border rounded-card shadow-card p-5 sm:p-6">
          <h2 className="text-[16px] leading-[22px] font-bold text-text-primary pb-4 border-b border-border-subtle">
            Formulir Pembelian Barang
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
              data-testid="pembelian-form"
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

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="pembelian-cari-master"
                  className="text-[12.5px] leading-[16px] font-semibold text-text-secondary"
                >
                  Cari Supplier atau Barang Aktif
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-placeholder"
                    aria-hidden="true"
                  />
                  <input
                    id="pembelian-cari-master"
                    type="search"
                    value={lookupKeyword}
                    onChange={(event) => cariSupplierAtauBarang(event.target.value)}
                    placeholder="Ketik nama supplier atau barang untuk menyaring pilihan..."
                    className="h-[38px] w-full rounded-control border border-border bg-canvas/60 pl-9 pr-3 text-[13.5px] text-text-primary placeholder:text-text-placeholder focus:bg-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
                  />
                </div>
                {isLookupNotFound && (
                  <div
                    role="alert"
                    data-testid="pembelian-lookup-not-found"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-warning-border bg-warning-soft px-3 py-2 text-[12.5px] leading-[17px] text-warning"
                  >
                    <span>Supplier atau barang belum tersedia</span>
                    <div className="flex items-center gap-3 font-semibold underline">
                      <Link to="/pembelian/supplier">Data Supplier</Link>
                      <Link to="/barang">Data Barang</Link>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="pembelian-tanggal"
                    className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                  >
                    Tanggal Pembelian <span className="text-danger font-normal">*</span>
                  </label>
                  <input
                    id="pembelian-tanggal"
                    name="tanggal"
                    type="date"
                    value={formState.tanggal}
                    onChange={(event) =>
                      inputDataPembelian({ tanggal: event.target.value })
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
                    htmlFor="pembelian-supplier"
                    className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                  >
                    Supplier (Aktif) <span className="text-danger font-normal">*</span>
                  </label>
                  <select
                    id="pembelian-supplier"
                    name="id_supplier"
                    value={formState.id_supplier}
                    onChange={(event) =>
                      inputDataPembelian({ id_supplier: event.target.value })
                    }
                    aria-invalid={Boolean(fieldErrors.id_supplier)}
                    className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary focus:outline-none focus:ring-2 ${
                      fieldErrors.id_supplier
                        ? 'border-danger focus:border-danger focus:ring-danger/15'
                        : 'border-border focus:border-primary focus:ring-primary-ring'
                    }`}
                  >
                    <option value="">-- Pilih Supplier --</option>
                    {filteredSuppliers.map((sup) => (
                      <option key={sup.id_supplier} value={String(sup.id_supplier)}>
                        {sup.nama_supplier}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.id_supplier && (
                    <p role="alert" className="text-[12px] leading-[16px] text-danger">
                      {fieldErrors.id_supplier}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="pembelian-barang"
                  className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                >
                  Barang (Aktif) <span className="text-danger font-normal">*</span>
                </label>
                <select
                  id="pembelian-barang"
                  name="id_barang"
                  value={formState.id_barang}
                  onChange={(event) =>
                    inputDataPembelian({ id_barang: event.target.value })
                  }
                  aria-invalid={Boolean(fieldErrors.id_barang)}
                  className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary focus:outline-none focus:ring-2 ${
                    fieldErrors.id_barang
                      ? 'border-danger focus:border-danger focus:ring-danger/15'
                      : 'border-border focus:border-primary focus:ring-primary-ring'
                  }`}
                >
                  <option value="">-- Pilih Barang --</option>
                  {filteredBarangs.map((item) => (
                    <option key={item.id_barang} value={String(item.id_barang)}>
                      {item.nama_barang} (1 {item.satuan} = {item.isi_per_dus} pcs)
                    </option>
                  ))}
                </select>
                {fieldErrors.id_barang && (
                  <p role="alert" className="text-[12px] leading-[16px] text-danger">
                    {fieldErrors.id_barang}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="pembelian-jumlah"
                    className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                  >
                    Jumlah ({selectedBarang?.satuan ?? 'dus'}){' '}
                    <span className="text-danger font-normal">*</span>
                  </label>
                  <input
                    id="pembelian-jumlah"
                    name="jumlah"
                    type="number"
                    min={1}
                    step={1}
                    value={formState.jumlah}
                    onChange={(event) =>
                      inputDataPembelian({ jumlah: event.target.value })
                    }
                    placeholder="Contoh: 50"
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
                    htmlFor="pembelian-harga-beli"
                    className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                  >
                    Harga Beli per Dus (Rp){' '}
                    <span className="text-danger font-normal">*</span>
                  </label>
                  <input
                    id="pembelian-harga-beli"
                    name="harga_beli_per_dus"
                    type="number"
                    min={1}
                    step="any"
                    value={formState.harga_beli_per_dus}
                    onChange={(event) =>
                      inputDataPembelian({ harga_beli_per_dus: event.target.value })
                    }
                    placeholder="Contoh: 150000"
                    aria-invalid={Boolean(fieldErrors.harga_beli_per_dus)}
                    className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary tabular-nums focus:outline-none focus:ring-2 ${
                      fieldErrors.harga_beli_per_dus
                        ? 'border-danger focus:border-danger focus:ring-danger/15'
                        : 'border-border focus:border-primary focus:ring-primary-ring'
                    }`}
                  />
                  {fieldErrors.harga_beli_per_dus && (
                    <p role="alert" className="text-[12px] leading-[16px] text-danger">
                      {fieldErrors.harga_beli_per_dus}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="pembelian-biaya-bongkar"
                    className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                  >
                    Biaya Bongkar (Rp)
                  </label>
                  <input
                    id="pembelian-biaya-bongkar"
                    name="biaya_bongkar"
                    type="number"
                    min={0}
                    step="any"
                    value={formState.biaya_bongkar}
                    onChange={(event) =>
                      inputDataPembelian({ biaya_bongkar: event.target.value })
                    }
                    placeholder="0 (opsional)"
                    aria-invalid={Boolean(fieldErrors.biaya_bongkar)}
                    className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary tabular-nums focus:outline-none focus:ring-2 ${
                      fieldErrors.biaya_bongkar
                        ? 'border-danger focus:border-danger focus:ring-danger/15'
                        : 'border-border focus:border-primary focus:ring-primary-ring'
                    }`}
                  />
                  {fieldErrors.biaya_bongkar && (
                    <p role="alert" className="text-[12px] leading-[16px] text-danger">
                      {fieldErrors.biaya_bongkar}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="pembelian-biaya-bbm"
                    className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                  >
                    Biaya Bahan Bakar (Rp)
                  </label>
                  <input
                    id="pembelian-biaya-bbm"
                    name="biaya_bahan_bakar"
                    type="number"
                    min={0}
                    step="any"
                    value={formState.biaya_bahan_bakar}
                    onChange={(event) =>
                      inputDataPembelian({ biaya_bahan_bakar: event.target.value })
                    }
                    placeholder="0 (opsional)"
                    aria-invalid={Boolean(fieldErrors.biaya_bahan_bakar)}
                    className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary tabular-nums focus:outline-none focus:ring-2 ${
                      fieldErrors.biaya_bahan_bakar
                        ? 'border-danger focus:border-danger focus:ring-danger/15'
                        : 'border-border focus:border-primary focus:ring-primary-ring'
                    }`}
                  />
                  {fieldErrors.biaya_bahan_bakar && (
                    <p role="alert" className="text-[12px] leading-[16px] text-danger">
                      {fieldErrors.biaya_bahan_bakar}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={batalPembelian}
                  className="px-4 py-2 rounded-control border border-border bg-surface text-[13.5px] leading-[18px] font-semibold text-text-secondary hover:bg-canvas hover:text-text-primary transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={
                    isSubmitting || suppliers.length === 0 || barangs.length === 0
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active disabled:opacity-60 text-white text-[13.5px] leading-[18px] font-semibold shadow-card transition-colors"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {isSubmitting ? 'Menyimpan...' : 'Simpan Pembelian & Buat Batch'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </section>

        <aside className="lg:col-span-5 bg-surface border border-border rounded-card shadow-card p-5 flex flex-col gap-4 lg:sticky lg:top-20">
          <div className="pb-3 border-b border-border-subtle">
            <h2 className="text-[15.5px] leading-[22px] font-bold text-text-primary">
              Ringkasan Modal &amp; HPP Batch
            </h2>
            <p className="text-[12.5px] text-text-secondary">
              Pratinjau kalkulasi otomatis sebelum disimpan
            </p>
          </div>

          <dl className="flex flex-col gap-2.5 text-[13.5px] leading-[20px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-text-secondary">
                Subtotal ({formatNumber(calculation.jumlah)} dus &times;{' '}
                {formatRupiah(calculation.hargaBeli)})
              </dt>
              <dd className="font-medium text-text-primary tabular-nums">
                {formatRupiah(calculation.subtotalPembelian)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-text-secondary">Biaya Bongkar</dt>
              <dd className="font-medium text-text-primary tabular-nums">
                {formatRupiah(calculation.biayaBongkar)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-text-secondary">Biaya Bahan Bakar</dt>
              <dd className="font-medium text-text-primary tabular-nums">
                {formatRupiah(calculation.biayaBbm)}
              </dd>
            </div>

            <div className="pt-3 mt-1 border-t border-border-subtle flex items-center justify-between gap-2">
              <dt className="font-bold text-text-primary">Total Modal</dt>
              <dd
                data-testid="pembelian-total-modal"
                className="text-[18px] leading-[24px] font-bold text-text-primary tabular-nums"
              >
                {formatRupiah(calculation.totalModal)}
              </dd>
            </div>

            <div className="rounded-control bg-primary-soft/70 border border-primary/20 px-3.5 py-3 flex items-center justify-between gap-2">
              <div>
                <dt className="text-[12px] font-semibold uppercase tracking-[0.04em] text-primary">
                  HPP per Dus (Batch Baru)
                </dt>
                <p className="text-[11.5px] text-text-secondary">
                  Total Modal &divide; Jumlah Dus
                </p>
              </div>
              <dd
                data-testid="pembelian-hpp-per-dus"
                className="text-[17px] leading-[22px] font-bold text-primary tabular-nums"
              >
                {formatRupiah(Math.round(calculation.hppPerDus))}
              </dd>
            </div>
          </dl>

          <div className="rounded-control bg-canvas border border-border-subtle px-3.5 py-2.5 flex items-start gap-2 text-[12px] leading-[17px] text-text-secondary">
            <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Setiap transaksi pembelian otomatis membentuk 1 batch stok baru dengan kode batch unik serta HPP terpisah (tidak dirata-ratakan).
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
