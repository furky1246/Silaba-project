import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Printer,
  RefreshCw,
} from 'lucide-react';
import api from '../lib/api';
import {
  extractApiError,
  formatNumber,
  formatRupiah,
  formatTanggal,
} from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import {
  extractFifoAllocations,
  type PenjualanDetailItem,
} from '../types/transaksi';
import { HalamanDaftarTransaksi } from './HalamanDaftarTransaksi';

interface DetailTransaksiLocationState {
  justCreated?: boolean;
  message?: string;
}

export function HalamanDetailTransaksi() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const penjualanId = Number(id);
  const navState = location.state as DetailTransaksiLocationState | null;

  const [transaksi, setTransaksi] = useState<PenjualanDetailItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const tampilDataTransaksi = useCallback(
    (dataTransaksi: PenjualanDetailItem): void => {
      setTransaksi(dataTransaksi);
      setNotFound(false);
      setPageError(null);
    },
    [],
  );

  const tampilkanDetailTransaksi = useCallback(
    (detailTransaksi: PenjualanDetailItem): void => {
      tampilDataTransaksi(detailTransaksi);
    },
    [tampilDataTransaksi],
  );

  const klikCetakNota = (idPenjualan: number): void => {
    navigate(`/penjualan/${idPenjualan}/nota`);
  };

  useEffect(() => {
    if (!Number.isInteger(penjualanId) || penjualanId < 1) {
      return;
    }

    let isActive = true;

    api
      .get<ApiSuccessResponse<PenjualanDetailItem>>(`/penjualan/${penjualanId}`)
      .then((res) => {
        if (!isActive) return;
        tampilkanDetailTransaksi(res.data.data);
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(
          error,
          'Gagal memuat detail transaksi penjualan.',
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
  }, [penjualanId, reloadNonce, tampilkanDetailTransaksi]);

  const invalidId = !Number.isInteger(penjualanId) || penjualanId < 1;

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  if (invalidId || (!isLoading && notFound)) {
    return (
      <HalamanDaftarTransaksi
        pesanError="Data transaksi penjualan tidak ditemukan"
        deskripsi="Nomor transaksi yang diminta tidak tersedia di daftar penjualan."
      />
    );
  }

  const fifoRows = transaksi ? extractFifoAllocations(transaksi) : [];

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/penjualan"
          className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Riwayat Penjualan</span>
        </Link>

        {transaksi && (
          <button
            type="button"
            onClick={() => klikCetakNota(transaksi.id_penjualan)}
            className="inline-flex items-center gap-1.5 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-white transition-colors shadow-card"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Pratinjau Nota</span>
          </button>
        )}
      </div>

      {navState?.justCreated && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-control border border-success-border bg-success-soft px-4 py-2.5 text-[13px] leading-[18px] text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {navState.message ||
              'Penjualan berhasil disimpan dan stok FIFO berhasil diperbarui.'}
          </span>
        </div>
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

      {isLoading ? (
        <div className="bg-surface border border-border rounded-card p-6 flex flex-col gap-4">
          <div className="h-7 w-64 rounded bg-surface-muted animate-pulse" />
          <div className="h-24 w-full rounded bg-surface-muted animate-pulse" />
        </div>
      ) : transaksi ? (
        <>
          <section className="bg-surface border border-border rounded-card shadow-card p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border-subtle">
              <div>
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-text-secondary">
                  Nomor Nota
                </p>
                <h2 className="mt-0.5 text-[22px] leading-[28px] font-bold text-primary tabular-nums">
                  {transaksi.no_nota}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-badge bg-success-soft text-success border border-success-border text-[12px] font-semibold">
                  Lunas &middot; {transaksi.metode_pembayaran}
                </span>
                <span className="px-2.5 py-1 rounded-badge bg-canvas border border-border-subtle text-[12px] font-semibold text-text-primary tabular-nums">
                  {formatTanggal(transaksi.tanggal)}
                </span>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[13.5px]">
              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  Pelanggan
                </dt>
                <dd className="mt-1 font-semibold text-text-primary">
                  {transaksi.pelanggan ? (
                    <Link
                      to={`/pelanggan/${transaksi.pelanggan.id_pelanggan}`}
                      className="text-primary hover:underline"
                    >
                      {transaksi.pelanggan.nama_toko}
                    </Link>
                  ) : (
                    '-'
                  )}
                </dd>
                {transaksi.pelanggan?.nama_pemilik && (
                  <p className="text-[12px] text-text-secondary">
                    {transaksi.pelanggan.nama_pemilik}
                  </p>
                )}
              </div>

              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  Barang
                </dt>
                <dd className="mt-1 font-semibold text-text-primary">
                  {transaksi.barang?.nama_barang ?? '-'}
                </dd>
                <p className="text-[12px] text-text-secondary tabular-nums">
                  {formatNumber(transaksi.jumlah)}{' '}
                  {transaksi.barang?.satuan ?? 'dus'} &times;{' '}
                  {formatRupiah(transaksi.harga_jual_per_dus)}
                </p>
              </div>

              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  Omzet
                </dt>
                <dd
                  data-testid="detail-transaksi-omzet"
                  className="mt-1 text-[17px] font-bold text-text-primary tabular-nums"
                >
                  {formatRupiah(transaksi.omzet)}
                </dd>
              </div>

              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  Laba (Internal Pemilik)
                </dt>
                <dd
                  data-testid="detail-transaksi-laba"
                  className="mt-1 text-[17px] font-bold text-success tabular-nums"
                >
                  {formatRupiah(transaksi.laba)}
                </dd>
                <p
                  data-testid="detail-transaksi-hpp"
                  className="text-[12px] text-text-secondary tabular-nums"
                >
                  Total HPP: {formatRupiah(transaksi.total_hpp)}
                </p>
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="fifo-allocation-heading"
            className="bg-surface border border-border rounded-card shadow-card overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-border-subtle flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3
                  id="fifo-allocation-heading"
                  className="text-[15.5px] leading-[22px] font-bold text-text-primary"
                >
                  Alokasi Pemotongan Batch FIFO
                </h3>
                <p className="text-[12.5px] text-text-secondary">
                  Rincian HPP snapshot per batch (khusus tampilan internal pemilik — tidak ditampilkan di nota pelanggan)
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-badge bg-primary-soft text-primary text-[12px] font-semibold tabular-nums">
                {formatNumber(fifoRows.length)} batch terpakai
              </span>
            </div>

            {fifoRows.length === 0 ? (
              <div className="px-5 py-8 text-center text-[13.5px] text-text-secondary">
                Rincian alokasi batch FIFO tidak ditemukan pada respons transaksi ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table
                  className="w-full text-left border-collapse"
                  data-testid="fifo-rincian-table"
                >
                  <thead>
                    <tr className="border-b border-border-subtle bg-canvas text-[11.5px] leading-[16px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                      <th className="px-5 py-3">Kode Batch</th>
                      <th className="px-4 py-3 text-right">Qty Diambil</th>
                      <th className="px-4 py-3 text-right">HPP Batch Snapshot</th>
                      <th className="px-4 py-3 text-right">Subtotal HPP</th>
                      <th className="px-5 py-3 text-right">Sisa Batch Saat Ini</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle text-[13.5px] leading-[20px]">
                    {fifoRows.map((row, idx) => {
                      const batchInfo = row.batch_stok ?? row.batchStok;
                      return (
                        <tr
                          key={row.id_rincian ?? `${row.id_batch}-${idx}`}
                          className="hover:bg-canvas/60 transition-colors"
                        >
                          <td className="px-5 py-3 font-semibold text-primary whitespace-nowrap tabular-nums">
                            {batchInfo?.kode_batch ?? `Batch #${row.id_batch}`}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-text-primary whitespace-nowrap tabular-nums">
                            {formatNumber(row.qty_diambil)} dus
                          </td>
                          <td className="px-4 py-3 text-right text-text-secondary whitespace-nowrap tabular-nums">
                            {formatRupiah(row.hpp_batch_snapshot)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-text-primary whitespace-nowrap tabular-nums">
                            {formatRupiah(row.subtotal_hpp)}
                          </td>
                          <td className="px-5 py-3 text-right text-text-secondary whitespace-nowrap tabular-nums">
                            {batchInfo?.sisa !== undefined
                              ? `${formatNumber(batchInfo.sisa)} dus`
                              : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-border bg-canvas text-[13.5px] font-bold text-text-primary">
                      <td className="px-5 py-3">Total HPP FIFO</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatNumber(transaksi.jumlah)} dus
                      </td>
                      <td className="px-4 py-3" />
                      <td className="px-4 py-3 text-right text-primary tabular-nums">
                        {formatRupiah(transaksi.total_hpp)}
                      </td>
                      <td className="px-5 py-3" />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
