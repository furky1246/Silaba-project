import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Boxes,
  CheckCircle2,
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
  extractBatchFromPembelian,
  type PembelianItem,
} from '../types/transaksi';

interface DetailPembelianLocationState {
  justCreated?: boolean;
  message?: string;
  kodeBatch?: string;
}

export function DetailPembelianPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const pembelianId = Number(id);
  const navState = location.state as DetailPembelianLocationState | null;

  const [pembelian, setPembelian] = useState<PembelianItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!Number.isInteger(pembelianId) || pembelianId < 1) {
      return;
    }

    let isActive = true;

    api
      .get<ApiSuccessResponse<PembelianItem>>(`/pembelian/${pembelianId}`)
      .then((res) => {
        if (!isActive) return;
        setPembelian(res.data.data);
        setNotFound(false);
        setPageError(null);
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(
          error,
          'Gagal memuat detail pembelian.',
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
  }, [pembelianId, reloadNonce]);

  const invalidId = !Number.isInteger(pembelianId) || pembelianId < 1;

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  if (invalidId || (!isLoading && notFound)) {
    return (
      <div className="max-w-4xl mx-auto flex flex-col gap-4">
        <Link
          to="/pembelian"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline w-fit"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Riwayat Pembelian</span>
        </Link>
        <div className="bg-surface border border-border rounded-card shadow-card p-8 text-center">
          <p className="text-[16px] font-bold text-text-primary">
            Data pembelian tidak ditemukan
          </p>
        </div>
      </div>
    );
  }

  const batch = pembelian ? extractBatchFromPembelian(pembelian) : null;
  const subtotalBarang = pembelian
    ? Number(pembelian.jumlah) * Number(pembelian.harga_beli_per_dus)
    : 0;

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-5">
      {/* Back & Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/pembelian"
          className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Riwayat Pembelian</span>
        </Link>

        <Link
          to="/barang/stok"
          className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-3.5 py-2 text-[13px] leading-[18px] font-semibold text-text-primary hover:border-primary hover:text-primary transition-colors shadow-card"
        >
          <Boxes className="h-4 w-4" aria-hidden="true" />
          <span>Lihat Stok &amp; Batch</span>
        </Link>
      </div>

      {/* Created Success Banner */}
      {navState?.justCreated && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-control border border-success-border bg-success-soft px-4 py-2.5 text-[13px] leading-[18px] text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {navState.message || 'Pembelian berhasil disimpan dan batch stok berhasil dibuat.'}
            {navState.kodeBatch ? ` (Kode Batch: ${navState.kodeBatch})` : ''}
          </span>
        </div>
      )}

      {/* Error Banner */}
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
      ) : pembelian ? (
        <>
          {/* Header Info Card */}
          <section className="bg-surface border border-border rounded-card shadow-card p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border-subtle">
              <div>
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-text-secondary">
                  Nomor Pembelian
                </p>
                <h2 className="mt-0.5 text-[22px] leading-[28px] font-bold text-primary tabular-nums">
                  {pembelian.no_pembelian}
                </h2>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-text-secondary">
                  Tanggal Transaksi
                </p>
                <p className="mt-0.5 text-[15px] font-semibold text-text-primary tabular-nums">
                  {formatTanggal(pembelian.tanggal)}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[13.5px]">
              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  Supplier
                </dt>
                <dd className="mt-1 font-semibold text-text-primary">
                  {pembelian.supplier?.nama_supplier ?? '-'}
                </dd>
                {pembelian.supplier?.no_hp && (
                  <p className="text-[12px] text-text-secondary tabular-nums">
                    {pembelian.supplier.no_hp}
                  </p>
                )}
              </div>

              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  Barang
                </dt>
                <dd className="mt-1 font-semibold text-text-primary">
                  {pembelian.barang?.nama_barang ?? '-'}
                </dd>
                {pembelian.barang?.isi_per_dus && (
                  <p className="text-[12px] text-text-secondary tabular-nums">
                    1 {pembelian.barang.satuan ?? 'dus'} ={' '}
                    {formatNumber(pembelian.barang.isi_per_dus)} pcs
                  </p>
                )}
              </div>

              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  Jumlah Dibeli
                </dt>
                <dd className="mt-1 text-[16px] font-bold text-text-primary tabular-nums">
                  {formatNumber(pembelian.jumlah)} dus
                </dd>
              </div>

              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                  HPP per Dus
                </dt>
                <dd className="mt-1 text-[16px] font-bold text-primary tabular-nums">
                  {formatRupiah(pembelian.hpp_per_dus)}
                </dd>
              </div>
            </dl>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Rincian Biaya & Modal */}
            <section className="bg-surface border border-border rounded-card shadow-card p-5 flex flex-col gap-3.5">
              <h3 className="text-[15px] font-bold text-text-primary pb-2.5 border-b border-border-subtle">
                Rincian Modal Pembelian
              </h3>

              <dl className="flex flex-col gap-2.5 text-[13.5px]">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-text-secondary">Harga Beli per Dus</dt>
                  <dd className="font-medium text-text-primary tabular-nums">
                    {formatRupiah(pembelian.harga_beli_per_dus)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-text-secondary">
                    Subtotal ({formatNumber(pembelian.jumlah)} dus)
                  </dt>
                  <dd className="font-medium text-text-primary tabular-nums">
                    {formatRupiah(subtotalBarang)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-text-secondary">Biaya Bongkar</dt>
                  <dd className="font-medium text-text-primary tabular-nums">
                    {formatRupiah(pembelian.biaya_bongkar)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-text-secondary">Biaya Bahan Bakar</dt>
                  <dd className="font-medium text-text-primary tabular-nums">
                    {formatRupiah(pembelian.biaya_bahan_bakar)}
                  </dd>
                </div>
                <div className="pt-3 mt-1 border-t border-border-subtle flex items-center justify-between gap-2">
                  <dt className="font-bold text-text-primary">Total Modal</dt>
                  <dd className="text-[18px] font-bold text-text-primary tabular-nums">
                    {formatRupiah(pembelian.total_modal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="font-semibold text-primary">HPP per Dus</dt>
                  <dd className="text-[15px] font-bold text-primary tabular-nums">
                    {formatRupiah(pembelian.hpp_per_dus)}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Batch Stok Terbentuk */}
            <section className="bg-surface border border-border rounded-card shadow-card p-5 flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-subtle">
                <h3 className="text-[15px] font-bold text-text-primary">
                  Batch Stok yang Terbentuk
                </h3>
                {batch && (
                  <span className="px-2.5 py-0.5 rounded-badge bg-primary text-white text-[12px] font-semibold tabular-nums">
                    {batch.kode_batch}
                  </span>
                )}
              </div>

              {batch ? (
                <dl className="flex flex-col gap-2.5 text-[13.5px]">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-text-secondary">Kode Batch</dt>
                    <dd className="font-bold text-primary tabular-nums">
                      {batch.kode_batch}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-text-secondary">Tanggal Masuk Batch</dt>
                    <dd className="font-medium text-text-primary tabular-nums">
                      {formatTanggal(batch.tanggal)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-text-secondary">Qty Awal</dt>
                    <dd className="font-medium text-text-primary tabular-nums">
                      {formatNumber(batch.qty_awal)} dus
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-text-secondary">Sisa Stok Batch</dt>
                    <dd className="font-bold text-success tabular-nums">
                      {formatNumber(batch.sisa)} dus
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-text-secondary">HPP Batch per Dus</dt>
                    <dd className="font-semibold text-text-primary tabular-nums">
                      {formatRupiah(batch.hpp_per_dus)}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-[13px] text-text-secondary">
                  Informasi batch tidak tersedia pada respons transaksi ini.
                </p>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
