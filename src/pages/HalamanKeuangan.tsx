import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Banknote,
  Boxes,
  Calendar,
  RefreshCw,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import api from '../lib/api';
import {
  extractApiError,
  formatNumber,
  formatRupiah,
  formatTanggal,
  getFirstDayOfMonthIsoDate,
  getTodayIsoDate,
} from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import type {
  KeuanganData,
  KeuanganPeriodeJenis,
  LaporanPenjualanData,
  LaporanPenjualanRow,
} from '../types/analitik';

const PERIODE_OPTIONS: { value: KeuanganPeriodeJenis; label: string }[] = [
  { value: 'hari', label: 'Hari Ini' },
  { value: 'minggu', label: 'Minggu Ini' },
  { value: 'bulan', label: 'Bulan Ini' },
  { value: 'custom', label: 'Rentang Tanggal' },
];

export function HalamanKeuangan() {
  const [periodeJenis, setPeriodeJenis] = useState<KeuanganPeriodeJenis>('bulan');
  const [draftAwal, setDraftAwal] = useState<string>(() => getFirstDayOfMonthIsoDate());
  const [draftAkhir, setDraftAkhir] = useState<string>(() => getTodayIsoDate());
  const [appliedCustom, setAppliedCustom] = useState<{
    awal: string;
    akhir: string;
  }>(() => ({
    awal: getFirstDayOfMonthIsoDate(),
    akhir: getTodayIsoDate(),
  }));

  const [keuangan, setKeuangan] = useState<KeuanganData | null>(null);
  const [transaksiRows, setTransaksiRows] = useState<LaporanPenjualanRow[]>([]);
  const [totalHppPeriode, setTotalHppPeriode] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const tampilRingkasanKeuangan = useCallback(
    (ringkasanKeuangan: KeuanganData): void => {
      setKeuangan(ringkasanKeuangan);
      setPageError(null);
      setValidationError(null);
    },
    [],
  );

  const tampilPesanError = useCallback((pesanError: string): void => {
    setValidationError(pesanError);
  }, []);

  useEffect(() => {
    let isActive = true;

    const params: Record<string, string> = { periode: periodeJenis };
    if (periodeJenis === 'custom') {
      params.tanggal_awal = appliedCustom.awal;
      params.tanggal_akhir = appliedCustom.akhir;
    }

    api
      .get<ApiSuccessResponse<KeuanganData>>('/keuangan', { params })
      .then(async (keuanganRes) => {
        if (!isActive) return;
        const data = keuanganRes.data.data;
        tampilRingkasanKeuangan(data);

        try {
          const lapRes = await api.get<ApiSuccessResponse<LaporanPenjualanData>>(
            '/laporan',
            {
              params: {
                jenis: 'penjualan',
                tanggal_awal: data.periode.tanggal_awal,
                tanggal_akhir: data.periode.tanggal_akhir,
              },
            },
          );
          if (!isActive) return;
          setTransaksiRows(lapRes.data.data?.detail ?? []);
          setTotalHppPeriode(Number(lapRes.data.data?.ringkasan?.total_hpp ?? 0));
        } catch {
          if (!isActive) return;
          setTransaksiRows([]);
          setTotalHppPeriode(
            Math.max(0, Number(data.ringkasan.omzet) - Number(data.ringkasan.laba)),
          );
        }
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(
          error,
          'Gagal memuat ringkasan keuangan.',
        );
        if (extracted.status === 422) {
          tampilPesanError(extracted.message || 'Periode tidak valid');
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
  }, [periodeJenis, appliedCustom, reloadNonce, tampilRingkasanKeuangan, tampilPesanError]);

  const pilihFilterPeriode = (kriteriaPeriode: KeuanganPeriodeJenis): void => {
    setValidationError(null);
    setPageError(null);
    setPeriodeJenis(kriteriaPeriode);
    if (kriteriaPeriode !== 'custom') {
      setIsLoading(true);
    }
  };

  const inputRentangTanggal = (tanggalAwal: string, tanggalAkhir: string): void => {
    setDraftAwal(tanggalAwal);
    setDraftAkhir(tanggalAkhir);
    if (validationError) setValidationError(null);
  };

  const handleApplyCustom = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draftAwal || !draftAkhir) {
      tampilPesanError('Periode tidak valid');
      return;
    }
    if (draftAkhir < draftAwal) {
      tampilPesanError('Periode tidak valid');
      return;
    }
    setValidationError(null);
    setIsLoading(true);
    setAppliedCustom({ awal: draftAwal, akhir: draftAkhir });
    setReloadNonce((n) => n + 1);
  };

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const ringkasan = keuangan?.ringkasan ?? {
    omzet: 0,
    laba: 0,
    uang_masuk: 0,
    nilai_stok: 0,
  };

  const marginPersen = useMemo(() => {
    if (ringkasan.omzet <= 0) return 0;
    return (ringkasan.laba / ringkasan.omzet) * 100;
  }, [ringkasan.omzet, ringkasan.laba]);

  const hppPersen = useMemo(() => {
    if (ringkasan.omzet <= 0) return 0;
    return Math.min(100, Math.max(0, (totalHppPeriode / ringkasan.omzet) * 100));
  }, [ringkasan.omzet, totalHppPeriode]);

  const labaPersenBar = ringkasan.omzet > 0 ? Math.max(0, 100 - hppPersen) : 0;

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[13px] leading-[18px] text-text-secondary">
            Ringkasan Omzet, Laba, Uang Masuk (lunas), dan Nilai Stok persediaan saat ini.
          </p>
          {keuangan?.periode && (
            <p className="mt-0.5 text-[12px] font-medium text-primary tabular-nums">
              Periode aktif: {formatTanggal(keuangan.periode.tanggal_awal)} &ndash;{' '}
              {formatTanggal(keuangan.periode.tanggal_akhir)}
            </p>
          )}
        </div>

        <div
          role="group"
          aria-label="Pilih periode keuangan"
          className="inline-flex flex-wrap rounded-control border border-border bg-surface p-1 gap-1 shadow-card"
        >
          {PERIODE_OPTIONS.map((opt) => {
            const active = periodeJenis === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => pilihFilterPeriode(opt.value)}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-[6px] text-[12.5px] leading-[16px] font-semibold transition-colors ${
                  active
                    ? 'bg-primary text-white shadow-card'
                    : 'text-text-secondary hover:bg-canvas hover:text-text-primary'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {periodeJenis === 'custom' && (
        <form
          onSubmit={handleApplyCustom}
          noValidate
          className="bg-surface border border-border rounded-card shadow-card p-4 flex flex-wrap items-end gap-3"
        >
          <div className="flex flex-col gap-1">
            <label
              htmlFor="keuangan-tanggal-awal"
              className="text-[12.5px] font-semibold text-text-primary"
            >
              Tanggal Awal
            </label>
            <input
              id="keuangan-tanggal-awal"
              type="date"
              value={draftAwal}
              onChange={(event) =>
                inputRentangTanggal(event.target.value, draftAkhir)
              }
              className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13.5px] text-text-primary tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="keuangan-tanggal-akhir"
              className="text-[12.5px] font-semibold text-text-primary"
            >
              Tanggal Akhir
            </label>
            <input
              id="keuangan-tanggal-akhir"
              type="date"
              value={draftAkhir}
              onChange={(event) =>
                inputRentangTanggal(draftAwal, event.target.value)
              }
              className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13.5px] text-text-primary tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <button
            type="submit"
            className="h-[38px] inline-flex items-center gap-1.5 rounded-control bg-primary hover:bg-primary-hover px-4 text-[13px] font-semibold text-white shadow-card transition-colors"
          >
            <Calendar className="h-4 w-4" aria-hidden="true" />
            <span>Terapkan Periode</span>
          </button>

          {validationError && (
            <p
              role="alert"
              className="w-full text-[12.5px] font-medium text-danger"
            >
              {validationError}
            </p>
          )}
        </form>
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
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 rounded-control border border-danger-border bg-surface px-3 py-1 text-[12.5px] font-semibold text-danger"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat ulang</span>
          </button>
        </div>
      )}

      <section
        aria-label="Ringkasan keuangan"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <article className="bg-surface border border-border rounded-card shadow-card p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-text-secondary">
              Omzet
            </span>
            <span className="h-8 w-8 rounded-control bg-primary-soft text-primary flex items-center justify-center">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {isLoading ? (
            <div className="h-7 w-32 rounded bg-surface-muted animate-pulse" />
          ) : (
            <p className="text-[22px] leading-[28px] font-bold text-text-primary tabular-nums">
              {formatRupiah(ringkasan.omzet)}
            </p>
          )}
          <p className="text-[12px] text-text-secondary">
            Total penjualan pada periode terpilih
          </p>
        </article>

        <article className="bg-surface border border-border rounded-card shadow-card p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-text-secondary">
              Laba
            </span>
            <span className="h-8 w-8 rounded-control bg-success-soft text-success flex items-center justify-center">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {isLoading ? (
            <div className="h-7 w-28 rounded bg-surface-muted animate-pulse" />
          ) : (
            <p className="text-[22px] leading-[28px] font-bold text-success tabular-nums">
              {formatRupiah(ringkasan.laba)}
            </p>
          )}
          <p className="text-[12px] text-text-secondary tabular-nums">
            Margin laba: {marginPersen.toFixed(1)}% dari omzet
          </p>
        </article>

        <article className="bg-surface border border-border rounded-card shadow-card p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-text-secondary">
              Uang Masuk
            </span>
            <span className="h-8 w-8 rounded-control bg-accent-soft text-accent-text flex items-center justify-center">
              <Banknote className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {isLoading ? (
            <div className="h-7 w-32 rounded bg-surface-muted animate-pulse" />
          ) : (
            <p className="text-[22px] leading-[28px] font-bold text-text-primary tabular-nums">
              {formatRupiah(ringkasan.uang_masuk)}
            </p>
          )}
          <p className="text-[12px] text-text-secondary">
            Seluruh transaksi lunas (Cash &amp; Transfer)
          </p>
        </article>

        <article className="bg-surface border border-border rounded-card shadow-card p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-text-secondary">
              Nilai Stok
            </span>
            <span className="h-8 w-8 rounded-control bg-primary-soft text-primary flex items-center justify-center">
              <Boxes className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {isLoading ? (
            <div className="h-7 w-32 rounded bg-surface-muted animate-pulse" />
          ) : (
            <p className="text-[22px] leading-[28px] font-bold text-primary tabular-nums">
              {formatRupiah(ringkasan.nilai_stok)}
            </p>
          )}
          <p className="text-[12px] text-text-secondary">
            Posisi persediaan saat ini (SUM sisa &times; HPP)
          </p>
        </article>
      </section>

      <section className="bg-surface border border-border rounded-card shadow-card p-5 flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-bold text-text-primary">
              Komposisi Omzet Periode (HPP vs Laba)
            </h2>
            <p className="text-[12px] text-text-secondary">
              Perbandingan porsi Harga Pokok Penjualan (FIFO) dan Laba usaha
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[12.5px] tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-text-secondary">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-primary" aria-hidden="true" />
              Total HPP: <strong className="text-text-primary">{formatRupiah(totalHppPeriode)}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-text-secondary">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-success" aria-hidden="true" />
              Laba: <strong className="text-success">{formatRupiah(ringkasan.laba)}</strong>
            </span>
          </div>
        </div>

        <div className="h-3.5 w-full rounded-full bg-surface-muted overflow-hidden flex">
          {ringkasan.omzet > 0 && (
            <>
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${hppPersen}%` }}
                title={`Total HPP: ${formatRupiah(totalHppPeriode)}`}
              />
              <div
                className="h-full bg-success transition-all"
                style={{ width: `${labaPersenBar}%` }}
                title={`Laba: ${formatRupiah(ringkasan.laba)}`}
              />
            </>
          )}
        </div>
      </section>

      <section className="bg-surface border border-border rounded-card shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border-subtle flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15.5px] font-bold text-text-primary">
              Rincian Transaksi Penjualan Periode
            </h2>
            <p className="text-[12.5px] text-text-secondary">
              Daftar arus kas masuk, HPP FIFO, dan Laba per nota pada periode terpilih
            </p>
          </div>
          <Link
            to="/laporan"
            className="text-[13px] font-semibold text-primary hover:underline"
          >
            Buka Halaman Laporan
          </Link>
        </div>

        {isLoading ? (
          <div className="p-5 flex flex-col gap-3">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-10 rounded-control bg-surface-muted animate-pulse" />
            ))}
          </div>
        ) : transaksiRows.length === 0 ? (
          <div className="px-5 py-10 text-center flex flex-col items-center gap-1.5">
            <p className="text-[14px] font-semibold text-text-primary">
              Belum ada transaksi pada periode ini
            </p>
            <p className="text-[13px] text-text-secondary">
              Seluruh nilai ringkasan periode ditampilkan sebagai Rp 0.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" data-testid="keuangan-table">
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[11.5px] leading-[16px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">No. Nota</th>
                  <th className="px-4 py-3">Pelanggan</th>
                  <th className="px-4 py-3">Barang</th>
                  <th className="px-4 py-3 text-right">Jumlah</th>
                  <th className="px-4 py-3 text-right">Omzet</th>
                  <th className="px-4 py-3 text-right">Total HPP</th>
                  <th className="px-4 py-3 text-right">Laba</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-[13.5px] leading-[20px]">
                {transaksiRows.map((row) => (
                  <tr
                    key={row.id_penjualan}
                    className="hover:bg-canvas/60 transition-colors"
                  >
                    <td className="px-4 py-3 text-text-secondary whitespace-nowrap tabular-nums">
                      {formatTanggal(row.tanggal)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap tabular-nums">
                      <Link
                        to={`/penjualan/${row.id_penjualan}`}
                        className="hover:underline"
                      >
                        {row.no_nota}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-medium text-text-primary">
                      {row.pelanggan?.nama_toko ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      {row.barang?.nama_barang ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-right text-text-primary whitespace-nowrap tabular-nums">
                      {formatNumber(row.jumlah)} dus
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-text-primary whitespace-nowrap tabular-nums">
                      {formatRupiah(row.omzet)}
                    </td>
                    <td className="px-4 py-3 text-right text-text-secondary whitespace-nowrap tabular-nums">
                      {formatRupiah(row.total_hpp)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-success whitespace-nowrap tabular-nums">
                      {formatRupiah(row.laba)}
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
