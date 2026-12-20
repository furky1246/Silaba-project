import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileBarChart2,
  Printer as PrinterIcon,
  RefreshCw,
} from 'lucide-react';
import api from '../lib/api';
import { Printer } from '../lib/Printer';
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
  LaporanJenis,
  LaporanResponseData,
} from '../types/analitik';

const REPORT_TABS: { id: LaporanJenis; label: string }[] = [
  { id: 'penjualan', label: 'Laporan Penjualan' },
  { id: 'pembelian', label: 'Laporan Pembelian' },
  { id: 'stok', label: 'Laporan Stok' },
  { id: 'laba', label: 'Laporan Laba' },
];

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function HalamanLaporan() {
  const [jenis, setJenis] = useState<LaporanJenis>('penjualan');
  const [draftAwal, setDraftAwal] = useState<string>(() => getFirstDayOfMonthIsoDate());
  const [draftAkhir, setDraftAkhir] = useState<string>(() => getTodayIsoDate());
  const [appliedRange, setAppliedRange] = useState<{ awal: string; akhir: string }>(
    () => ({
      awal: getFirstDayOfMonthIsoDate(),
      akhir: getTodayIsoDate(),
    }),
  );

  const [report, setReport] = useState<LaporanResponseData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const tampilLaporan = useCallback((dataLaporan: LaporanResponseData): void => {
    setReport(dataLaporan);
    setPageError(null);
    setValidationError(null);
  }, []);

  const tampilStatus = (
    pesan: string,
    type: 'success' | 'error' = 'success',
  ): void => {
    setActionStatus({ type, message: pesan });
  };

  useEffect(() => {
    let isActive = true;

    const params: Record<string, string> = { jenis };
    if (jenis !== 'stok') {
      params.tanggal_awal = appliedRange.awal;
      params.tanggal_akhir = appliedRange.akhir;
    }

    api
      .get<ApiSuccessResponse<LaporanResponseData>>('/laporan', { params })
      .then((res) => {
        if (!isActive) return;
        tampilLaporan(res.data.data);
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(error, 'Gagal memuat data laporan.');
        if (extracted.status === 422) {
          setValidationError(extracted.message || 'Periode tidak valid');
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
  }, [jenis, appliedRange, reloadNonce, tampilLaporan]);

  const pilihJenisLaporan = (jenisLaporan: LaporanJenis): void => {
    setValidationError(null);
    setPageError(null);
    setIsLoading(true);
    setJenis(jenisLaporan);
  };

  const pilihPeriodeLaporan = (
    tanggalAwal: string,
    tanggalAkhir: string,
  ): void => {
    if (!tanggalAwal || !tanggalAkhir || tanggalAkhir < tanggalAwal) {
      setValidationError('Periode tidak valid');
      return;
    }
    setValidationError(null);
    setIsLoading(true);
    setAppliedRange({ awal: tanggalAwal, akhir: tanggalAkhir });
    setReloadNonce((n) => n + 1);
  };

  const handleFilterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    pilihPeriodeLaporan(draftAwal, draftAkhir);
  };

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const klikEksporLaporan = (dataLaporan: LaporanResponseData): void => {
    if (dataLaporan.detail.length === 0) return;
    setActionStatus(null);

    try {
      const stamp =
        dataLaporan.jenis === 'stok'
          ? getTodayIsoDate()
          : `${appliedRange.awal}_sd_${appliedRange.akhir}`;

      if (dataLaporan.jenis === 'penjualan' || dataLaporan.jenis === 'laba') {
        downloadCsv(
          `laporan-${dataLaporan.jenis}-${stamp}.csv`,
          ['Tanggal', 'No. Nota', 'Pelanggan', 'Barang', 'Jumlah (dus)', 'Omzet', 'Total HPP', 'Laba'],
          dataLaporan.detail.map((r) => [
            r.tanggal,
            r.no_nota,
            r.pelanggan?.nama_toko ?? '-',
            r.barang?.nama_barang ?? '-',
            r.jumlah,
            Number(r.omzet ?? 0),
            Number(r.total_hpp ?? 0),
            Number(r.laba ?? 0),
          ]),
        );
      } else if (dataLaporan.jenis === 'pembelian') {
        downloadCsv(
          `laporan-pembelian-${stamp}.csv`,
          ['Tanggal', 'No. Pembelian', 'Supplier', 'Barang', 'Jumlah (dus)', 'Harga Beli', 'Total Modal'],
          dataLaporan.detail.map((r) => [
            r.tanggal,
            r.no_pembelian,
            r.supplier?.nama_supplier ?? '-',
            r.barang?.nama_barang ?? '-',
            r.jumlah,
            Number(r.harga_beli_per_dus ?? 0),
            Number(r.total_modal ?? 0),
          ]),
        );
      } else {
        downloadCsv(
          `laporan-stok-${stamp}.csv`,
          ['Kode Batch', 'Tanggal Masuk', 'Barang', 'Supplier', 'Qty Awal (dus)', 'HPP per Dus', 'Sisa (dus)', 'Nilai Persediaan'],
          dataLaporan.detail.map((r) => {
            const sisa = Number(r.sisa ?? 0);
            const hpp = Number(r.hpp_per_dus ?? 0);
            return [
              r.kode_batch,
              r.tanggal,
              r.barang?.nama_barang ?? '-',
              r.supplier?.nama_supplier ?? '-',
              r.qty_awal,
              hpp,
              sisa,
              sisa * hpp,
            ];
          }),
        );
      }

      tampilStatus('Dokumen laporan berhasil diekspor (CSV).', 'success');
    } catch {
      tampilStatus(
        'Gagal menyiapkan dokumen ekspor laporan. Silakan coba kembali.',
        'error',
      );
    }
  };

  const klikCetakLaporan = (dataLaporan: LaporanResponseData): void => {
    setActionStatus(null);
    const berhasil = Printer.kirimDokumenCetak(dataLaporan);
    if (berhasil) {
      tampilStatus('Dokumen laporan siap dicetak.', 'success');
    } else {
      tampilStatus(
        'Pencetakan laporan gagal. Periksa koneksi printer lalu coba kembali.',
        'error',
      );
    }
  };

  const activeTabLabel =
    REPORT_TABS.find((tab) => tab.id === jenis)?.label ?? 'Laporan';
  const hasRows = Boolean(report && report.detail.length > 0);

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      <div className="hidden print:block pb-4 border-b-2 border-primary">
        <h1 className="text-[20px] font-bold text-primary">
          Toko Putra Sentosa — {activeTabLabel}
        </h1>
        <p className="text-[12px] text-text-secondary">
          {jenis === 'stok'
            ? `Posisi Stok Per Tanggal: ${formatTanggal(getTodayIsoDate())}`
            : `Periode: ${formatTanggal(appliedRange.awal)} s/d ${formatTanggal(appliedRange.akhir)}`}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div
          role="tablist"
          aria-label="Jenis laporan usaha"
          className="inline-flex flex-wrap rounded-control border border-border bg-surface p-1 gap-1 shadow-card"
        >
          {REPORT_TABS.map((tab) => {
            const active = jenis === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => pilihJenisLaporan(tab.id)}
                className={`px-3 py-1.5 rounded-[6px] text-[12.5px] leading-[16px] font-semibold transition-colors ${
                  active
                    ? 'bg-primary text-white shadow-card'
                    : 'text-text-secondary hover:bg-canvas hover:text-text-primary'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => report && klikEksporLaporan(report)}
            disabled={!hasRows || isLoading}
            className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-3.5 py-2 text-[13px] font-semibold text-text-primary hover:border-primary hover:text-primary disabled:opacity-50 transition-colors shadow-card"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => report && klikCetakLaporan(report)}
            disabled={!hasRows || isLoading}
            className="inline-flex items-center gap-1.5 rounded-control bg-primary hover:bg-primary-hover px-3.5 py-2 text-[13px] font-semibold text-white disabled:opacity-50 transition-colors shadow-card"
          >
            <PrinterIcon className="h-4 w-4" aria-hidden="true" />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>

      {actionStatus && (
        <div
          role={actionStatus.type === 'error' ? 'alert' : 'status'}
          data-testid="laporan-action-status"
          className={`flex items-center justify-between gap-3 rounded-control border px-4 py-2.5 text-[13px] leading-[18px] no-print ${
            actionStatus.type === 'success'
              ? 'border-success-border bg-success-soft text-success'
              : 'border-danger-border bg-danger-soft text-danger'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionStatus.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{actionStatus.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionStatus(null)}
            className="text-[12px] font-semibold underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {jenis !== 'stok' && (
        <form
          onSubmit={handleFilterSubmit}
          noValidate
          className="bg-surface border border-border rounded-card shadow-card p-4 flex flex-wrap items-end gap-3 no-print"
        >
          <div className="flex flex-col gap-1">
            <label
              htmlFor="laporan-tanggal-awal"
              className="text-[12.5px] font-semibold text-text-primary"
            >
              Tanggal Awal
            </label>
            <input
              id="laporan-tanggal-awal"
              type="date"
              value={draftAwal}
              onChange={(event) => {
                setDraftAwal(event.target.value);
                if (validationError) setValidationError(null);
              }}
              className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13.5px] text-text-primary tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="laporan-tanggal-akhir"
              className="text-[12.5px] font-semibold text-text-primary"
            >
              Tanggal Akhir
            </label>
            <input
              id="laporan-tanggal-akhir"
              type="date"
              value={draftAkhir}
              onChange={(event) => {
                setDraftAkhir(event.target.value);
                if (validationError) setValidationError(null);
              }}
              className="h-[38px] rounded-control border border-border bg-surface px-3 text-[13.5px] text-text-primary tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
            />
          </div>

          <button
            type="submit"
            className="h-[38px] inline-flex items-center gap-1.5 rounded-control bg-primary hover:bg-primary-hover px-4 text-[13px] font-semibold text-white shadow-card transition-colors"
          >
            <FileBarChart2 className="h-4 w-4" aria-hidden="true" />
            <span>Tampilkan</span>
          </button>

          {validationError && (
            <p role="alert" className="w-full text-[12.5px] font-medium text-danger">
              {validationError}
            </p>
          )}
        </form>
      )}

      {pageError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger-border bg-danger-soft px-4 py-3 text-[13.5px] text-danger no-print"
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

      {!isLoading && report && (
        <section aria-label="Ringkasan laporan" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {report.jenis === 'penjualan' && (
            <>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
                <p className="text-[12px] font-semibold text-text-secondary">Jumlah Transaksi</p>
                <p className="mt-1 text-[19px] font-bold text-text-primary tabular-nums">
                  {formatNumber(report.ringkasan.jumlah_transaksi)} nota
                </p>
              </div>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
                <p className="text-[12px] font-semibold text-text-secondary">Total Omzet</p>
                <p className="mt-1 text-[19px] font-bold text-primary tabular-nums">
                  {formatRupiah(report.ringkasan.total_omzet)}
                </p>
              </div>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
                <p className="text-[12px] font-semibold text-text-secondary">Total HPP</p>
                <p className="mt-1 text-[19px] font-bold text-text-primary tabular-nums">
                  {formatRupiah(report.ringkasan.total_hpp)}
                </p>
              </div>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
                <p className="text-[12px] font-semibold text-text-secondary">Total Laba</p>
                <p className="mt-1 text-[19px] font-bold text-success tabular-nums">
                  {formatRupiah(report.ringkasan.total_laba)}
                </p>
              </div>
            </>
          )}

          {report.jenis === 'pembelian' && (
            <>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
                <p className="text-[12px] font-semibold text-text-secondary">Jumlah Pembelian</p>
                <p className="mt-1 text-[19px] font-bold text-text-primary tabular-nums">
                  {formatNumber(report.ringkasan.jumlah_transaksi)} transaksi
                </p>
              </div>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
                <p className="text-[12px] font-semibold text-text-secondary">Total Barang Masuk</p>
                <p className="mt-1 text-[19px] font-bold text-text-primary tabular-nums">
                  {formatNumber(report.ringkasan.total_barang_dus)} dus
                </p>
              </div>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5 col-span-2">
                <p className="text-[12px] font-semibold text-text-secondary">Total Modal Pembelian</p>
                <p className="mt-1 text-[19px] font-bold text-primary tabular-nums">
                  {formatRupiah(report.ringkasan.total_pembelian)}
                </p>
              </div>
            </>
          )}

          {report.jenis === 'stok' && (
            <>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5 col-span-1 lg:col-span-2">
                <p className="text-[12px] font-semibold text-text-secondary">Total Stok Tersedia</p>
                <p className="mt-1 text-[19px] font-bold text-text-primary tabular-nums">
                  {formatNumber(report.ringkasan.total_stok_dus)} dus
                </p>
              </div>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5 col-span-1 lg:col-span-2">
                <p className="text-[12px] font-semibold text-text-secondary">Total Nilai Stok</p>
                <p className="mt-1 text-[19px] font-bold text-primary tabular-nums">
                  {formatRupiah(report.ringkasan.nilai_stok)}
                </p>
              </div>
            </>
          )}

          {report.jenis === 'laba' && (
            <>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
                <p className="text-[12px] font-semibold text-text-secondary">Total Omzet</p>
                <p className="mt-1 text-[19px] font-bold text-text-primary tabular-nums">
                  {formatRupiah(report.ringkasan.total_omzet)}
                </p>
              </div>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
                <p className="text-[12px] font-semibold text-text-secondary">Total HPP</p>
                <p className="mt-1 text-[19px] font-bold text-text-primary tabular-nums">
                  {formatRupiah(report.ringkasan.total_hpp)}
                </p>
              </div>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
                <p className="text-[12px] font-semibold text-text-secondary">Total Laba</p>
                <p className="mt-1 text-[19px] font-bold text-success tabular-nums">
                  {formatRupiah(report.ringkasan.total_laba)}
                </p>
              </div>
              <div className="bg-surface border border-border rounded-card shadow-card px-4 py-3.5">
                <p className="text-[12px] font-semibold text-text-secondary">Margin Laba</p>
                <p className="mt-1 text-[19px] font-bold text-primary tabular-nums">
                  {report.ringkasan.total_omzet > 0
                    ? `${((report.ringkasan.total_laba / report.ringkasan.total_omzet) * 100).toFixed(1)}%`
                    : '0.0%'}
                </p>
              </div>
            </>
          )}
        </section>
      )}

      <section className="bg-surface border border-border rounded-card shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border-subtle flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15.5px] font-bold text-text-primary">
              {activeTabLabel}
            </h2>
            <p className="text-[12px] text-text-secondary tabular-nums">
              {jenis === 'stok'
                ? 'Menampilkan seluruh batch persediaan (termasuk batch dengan sisa 0)'
                : `Periode ${formatTanggal(appliedRange.awal)} – ${formatTanggal(appliedRange.akhir)}`}
            </p>
          </div>
          {report && (
            <span className="text-[12px] font-semibold text-text-secondary tabular-nums">
              {formatNumber(report.detail.length)} baris data
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="p-5 flex flex-col gap-3">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-10 rounded-control bg-surface-muted animate-pulse" />
            ))}
          </div>
        ) : !report || report.detail.length === 0 ? (
          <div className="px-5 py-12 text-center flex flex-col items-center gap-1.5">
            <p className="text-[14px] font-semibold text-text-primary">
              Data laporan tidak ditemukan
            </p>
            <p className="text-[13px] text-text-secondary">
              Tidak ada data untuk jenis laporan dan periode yang dipilih.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            {(report.jenis === 'penjualan' || report.jenis === 'laba') && (
              <table className="w-full text-left border-collapse" data-testid="laporan-table">
                <thead>
                  <tr className="border-b border-border-subtle bg-canvas text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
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
                <tbody className="divide-y divide-border-subtle text-[13.5px]">
                  {report.detail.map((row) => (
                    <tr key={row.id_penjualan} className="hover:bg-canvas/60">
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
                      <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                        {formatNumber(row.jumlah)} dus
                      </td>
                      <td className="px-4 py-3 text-right font-semibold whitespace-nowrap tabular-nums">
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
            )}

            {report.jenis === 'pembelian' && (
              <table className="w-full text-left border-collapse" data-testid="laporan-table">
                <thead>
                  <tr className="border-b border-border-subtle bg-canvas text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">No. Pembelian</th>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3">Barang</th>
                    <th className="px-4 py-3 text-right">Jumlah</th>
                    <th className="px-4 py-3 text-right">Harga Beli</th>
                    <th className="px-4 py-3 text-right">Total Modal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-[13.5px]">
                  {report.detail.map((row) => (
                    <tr key={row.id_pembelian} className="hover:bg-canvas/60">
                      <td className="px-4 py-3 text-text-secondary whitespace-nowrap tabular-nums">
                        {formatTanggal(row.tanggal)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap tabular-nums">
                        <Link
                          to={`/pembelian/${row.id_pembelian}`}
                          className="hover:underline"
                        >
                          {row.no_pembelian}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-medium text-text-primary">
                        {row.supplier?.nama_supplier ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-text-secondary">
                        {row.barang?.nama_barang ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                        {formatNumber(row.jumlah)} dus
                      </td>
                      <td className="px-4 py-3 text-right text-text-secondary whitespace-nowrap tabular-nums">
                        {formatRupiah(row.harga_beli_per_dus)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold whitespace-nowrap tabular-nums">
                        {formatRupiah(row.total_modal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {report.jenis === 'stok' && (
              <table className="w-full text-left border-collapse" data-testid="laporan-table">
                <thead>
                  <tr className="border-b border-border-subtle bg-canvas text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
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
                <tbody className="divide-y divide-border-subtle text-[13.5px]">
                  {report.detail.map((row) => {
                    const sisa = Number(row.sisa ?? 0);
                    const hpp = Number(row.hpp_per_dus ?? 0);
                    return (
                      <tr key={row.id_batch} className="hover:bg-canvas/60">
                        <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap tabular-nums">
                          {row.kode_batch}
                        </td>
                        <td className="px-4 py-3 text-text-secondary whitespace-nowrap tabular-nums">
                          {formatTanggal(row.tanggal)}
                        </td>
                        <td className="px-4 py-3 font-medium text-text-primary">
                          {row.barang?.nama_barang ?? '-'}
                        </td>
                        <td className="px-4 py-3 text-text-secondary">
                          {row.supplier?.nama_supplier ?? '-'}
                        </td>
                        <td className="px-4 py-3 text-right text-text-secondary whitespace-nowrap tabular-nums">
                          {formatNumber(row.qty_awal)} dus
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                          {formatRupiah(hpp)}
                        </td>
                        <td className="px-4 py-3 text-right font-bold whitespace-nowrap tabular-nums">
                          {formatNumber(sisa)} dus
                        </td>
                        <td className="px-4 py-3 text-right font-semibold whitespace-nowrap tabular-nums">
                          {formatRupiah(sisa * hpp)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
