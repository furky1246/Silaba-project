import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';

export interface PesanErrorDanDaftarProps {
  pesanError: string;
  deskripsi?: string;
  linkDaftar?: string;
  labelDaftar?: string;
}

/**
 * <<Boundary>> HalamanDaftarTransaksi
 * Menampilkan pesan error saat transaksi tidak ditemukan serta tautan kembali ke daftar transaksi (UC-07 EF-1).
 */
export function HalamanDaftarTransaksi(
  pesanErrorDanDaftar: PesanErrorDanDaftarProps,
) {
  const tampilPesanErrorDanDaftar = (props: PesanErrorDanDaftarProps) => (
    <div className="max-w-4xl mx-auto flex flex-col gap-4">
      <Link
        to={props.linkDaftar ?? '/penjualan'}
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline w-fit no-print"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{props.labelDaftar ?? 'Kembali ke Riwayat Penjualan'}</span>
      </Link>
      <div
        role="alert"
        className="bg-surface border border-border rounded-card shadow-card p-8 text-center flex flex-col items-center gap-2"
      >
        <AlertCircle className="h-6 w-6 text-danger" aria-hidden="true" />
        <p className="text-[16px] font-bold text-text-primary">
          {props.pesanError}
        </p>
        {props.deskripsi && (
          <p className="text-[13.5px] text-text-secondary max-w-md">
            {props.deskripsi}
          </p>
        )}
      </div>
    </div>
  );

  return tampilPesanErrorDanDaftar(pesanErrorDanDaftar);
}
