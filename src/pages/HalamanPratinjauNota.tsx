import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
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
} from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import type {
  InformasiToko,
  PengaturanData,
  PenjualanDetailItem,
} from '../types/transaksi';
import { HalamanDaftarTransaksi } from './HalamanDaftarTransaksi';

interface DataNotaState {
  transaksi: PenjualanDetailItem;
  toko: InformasiToko | null;
}

/**
 * <<Boundary>> HalamanPratinjauNota (UC-07).
 * Sesuai BR-12, nota pelanggan DILARANG menampilkan HPP maupun Laba.
 */
export function HalamanPratinjauNota() {
  const { id } = useParams<{ id: string }>();
  const penjualanId = Number(id);

  const [dataNota, setDataNota] = useState<DataNotaState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [printStatus, setPrintStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const tampilkanPratinjauNota = useCallback((nextDataNota: DataNotaState): void => {
    setDataNota(nextDataNota);
    setNotFound(false);
    setPageError(null);
  }, []);

  const tampilStatusCetak = useCallback(
    (pesan: string, type: 'success' | 'error' = 'success'): void => {
      setPrintStatus({ type, message: pesan });
    },
    [],
  );

  useEffect(() => {
    if (!Number.isInteger(penjualanId) || penjualanId < 1) {
      return;
    }

    let isActive = true;

    Promise.all([
      api.get<ApiSuccessResponse<PenjualanDetailItem>>(`/penjualan/${penjualanId}`),
      api
        .get<ApiSuccessResponse<PengaturanData>>('/pengaturan')
        .catch(() => null),
    ])
      .then(([penjualanRes, pengaturanRes]) => {
        if (!isActive) return;
        tampilkanPratinjauNota({
          transaksi: penjualanRes.data.data,
          toko: pengaturanRes?.data.data?.informasi_toko ?? null,
        });
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(
          error,
          'Gagal memuat data nota penjualan.',
        );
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
  }, [penjualanId, reloadNonce, tampilkanPratinjauNota]);

  const invalidId = !Number.isInteger(penjualanId) || penjualanId < 1;

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const handleAfterPrint = () => {
      tampilStatusCetak(
        'Permintaan cetak nota selesai diproses. Anda dapat menekan Cetak Nota kembali untuk mencetak ulang.',
        'success',
      );
    };

    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [tampilStatusCetak]);

  const klikCetak = (targetNota: DataNotaState): void => {
    setPrintStatus(null);
    const berhasil = Printer.cekKoneksiDanCetak(targetNota);
    if (berhasil) {
      tampilStatusCetak(
        'Dialog cetak nota dibuka. Periksa printer dan klik Cetak Nota kembali bila ingin mencetak ulang.',
        'success',
      );
    } else {
      tampilStatusCetak(
        'Pencetakan gagal. Periksa koneksi printer atau pengaturan cetak browser, lalu coba kembali.',
        'error',
      );
    }
  };

  if (invalidId || (!isLoading && notFound)) {
    return (
      <HalamanDaftarTransaksi
        pesanError="Nota penjualan tidak ditemukan"
        deskripsi="Transaksi yang dipilih tidak tersedia untuk dicetak."
      />
    );
  }

  const transaksi = dataNota?.transaksi ?? null;
  const toko = dataNota?.toko ?? null;
  const namaToko = toko?.nama_toko || 'Toko Putra Sentosa';
  const alamatToko = toko?.alamat || '';
  const noHpToko = toko?.no_hp || '';
  const footerNota = toko?.footer_nota?.trim() || '';

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link
          to={transaksi ? `/penjualan/${transaksi.id_penjualan}` : '/penjualan'}
          className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Detail Transaksi</span>
        </Link>

        {dataNota && (
          <button
            type="button"
            onClick={() => klikCetak(dataNota)}
            className="inline-flex items-center gap-1.5 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active px-4 py-2 text-[13px] leading-[18px] font-semibold text-white shadow-card transition-colors"
          >
            <PrinterIcon className="h-4 w-4" aria-hidden="true" />
            <span>Cetak Nota</span>
          </button>
        )}
      </div>

      {printStatus && (
        <div
          role={printStatus.type === 'error' ? 'alert' : 'status'}
          data-testid="nota-print-status"
          className={`flex items-center justify-between gap-3 rounded-control border px-4 py-2.5 text-[13px] leading-[18px] no-print ${
            printStatus.type === 'success'
              ? 'border-success-border bg-success-soft text-success'
              : 'border-danger-border bg-danger-soft text-danger'
          }`}
        >
          <div className="flex items-center gap-2">
            {printStatus.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{printStatus.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setPrintStatus(null)}
            className="text-[12px] font-semibold underline shrink-0"
          >
            Tutup
          </button>
        </div>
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

      {isLoading ? (
        <div className="bg-surface border border-border rounded-card p-8 flex flex-col gap-4">
          <div className="h-7 w-56 rounded bg-surface-muted animate-pulse" />
          <div className="h-40 w-full rounded bg-surface-muted animate-pulse" />
        </div>
      ) : transaksi ? (
        <article
          data-testid="nota-penjualan-sheet"
          className="nota-print-sheet bg-surface border border-border rounded-card shadow-card p-6 sm:p-8 flex flex-col gap-6"
        >
          <header className="pb-5 border-b-2 border-primary flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-[22px] leading-[28px] font-bold tracking-[-0.02em] text-primary">
                {namaToko}
              </h2>
              {alamatToko && (
                <p className="mt-1 text-[13px] leading-[18px] text-text-secondary">
                  {alamatToko}
                </p>
              )}
              {noHpToko && (
                <p className="text-[13px] leading-[18px] text-text-secondary tabular-nums">
                  Telp / WA: {noHpToko}
                </p>
              )}
            </div>

            <div className="text-left sm:text-right">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                Nota Penjualan
              </p>
              <p className="mt-0.5 text-[18px] leading-[24px] font-bold text-text-primary tabular-nums">
                {transaksi.no_nota}
              </p>
              <p className="mt-1 text-[12.5px] text-text-secondary tabular-nums">
                Tanggal: {formatTanggal(transaksi.tanggal)}
              </p>
            </div>
          </header>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13.5px]">
            <div className="rounded-control bg-canvas border border-border-subtle p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-text-secondary">
                Kepada Pelanggan
              </p>
              <p className="mt-1 font-bold text-text-primary">
                {transaksi.pelanggan?.nama_toko ?? '-'}
              </p>
              {transaksi.pelanggan?.nama_pemilik && (
                <p className="text-[12.5px] text-text-secondary">
                  Pemilik: {transaksi.pelanggan.nama_pemilik}
                </p>
              )}
              {transaksi.pelanggan?.alamat && (
                <p className="text-[12.5px] text-text-secondary">
                  {transaksi.pelanggan.alamat}
                </p>
              )}
              {transaksi.pelanggan?.no_hp && (
                <p className="text-[12.5px] text-text-secondary tabular-nums">
                  {transaksi.pelanggan.no_hp}
                </p>
              )}
            </div>

            <div className="rounded-control bg-canvas border border-border-subtle p-3.5 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-text-secondary">
                  Status Pembayaran
                </p>
                <p className="mt-1 font-bold text-success">
                  LUNAS ({transaksi.metode_pembayaran})
                </p>
              </div>
              <p className="mt-2 text-[12px] text-text-secondary">
                Pembayaran diterima penuh pada saat transaksi.
              </p>
            </div>
          </section>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-y border-border bg-canvas text-[11.5px] leading-[16px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  <th className="px-3.5 py-2.5">Nama Barang</th>
                  <th className="px-3.5 py-2.5 text-right">Jumlah</th>
                  <th className="px-3.5 py-2.5 text-right">Harga Satuan</th>
                  <th className="px-3.5 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-[14px] leading-[20px]">
                <tr>
                  <td className="px-3.5 py-3.5">
                    <p className="font-semibold text-text-primary">
                      {transaksi.barang?.nama_barang ?? '-'}
                    </p>
                    {transaksi.barang?.isi_per_dus && (
                      <p className="text-[12px] text-text-secondary tabular-nums">
                        Kemasan 1 {transaksi.barang.satuan ?? 'dus'} ={' '}
                        {formatNumber(transaksi.barang.isi_per_dus)} pcs
                      </p>
                    )}
                  </td>
                  <td className="px-3.5 py-3.5 text-right font-medium text-text-primary whitespace-nowrap tabular-nums">
                    {formatNumber(transaksi.jumlah)}{' '}
                    {transaksi.barang?.satuan ?? 'dus'}
                  </td>
                  <td className="px-3.5 py-3.5 text-right text-text-primary whitespace-nowrap tabular-nums">
                    {formatRupiah(transaksi.harga_jual_per_dus)}
                  </td>
                  <td className="px-3.5 py-3.5 text-right font-bold text-text-primary whitespace-nowrap tabular-nums">
                    {formatRupiah(transaksi.omzet)}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border bg-canvas">
                  <td
                    colSpan={3}
                    className="px-3.5 py-3 text-right text-[14px] font-bold uppercase tracking-[0.03em] text-text-primary"
                  >
                    Total Tagihan
                  </td>
                  <td className="px-3.5 py-3 text-right text-[18px] font-bold text-primary whitespace-nowrap tabular-nums">
                    {formatRupiah(transaksi.omzet)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <footer className="pt-4 border-t border-border-subtle flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-8 pt-2 text-center text-[12.5px] text-text-secondary">
              <div>
                <p>Penerima / Pelanggan</p>
                <div className="h-14" />
                <p className="border-t border-border-subtle pt-1 font-medium text-text-primary">
                  {transaksi.pelanggan?.nama_toko ?? '___________________'}
                </p>
              </div>
              <div>
                <p>Hormat Kami</p>
                <div className="h-14" />
                <p className="border-t border-border-subtle pt-1 font-medium text-text-primary">
                  {namaToko}
                </p>
              </div>
            </div>

            {footerNota && (
              <p className="pt-3 border-t border-border-subtle text-center text-[12.5px] leading-[18px] text-text-secondary">
                {footerNota}
              </p>
            )}
          </footer>
        </article>
      ) : null}
    </div>
  );
}
