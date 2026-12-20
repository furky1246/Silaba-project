import type { BatchStokItem } from './master';

export type KeuanganPeriodeJenis = 'hari' | 'minggu' | 'bulan' | 'custom';

export interface KeuanganData {
  periode: {
    jenis: KeuanganPeriodeJenis;
    tanggal_awal: string;
    tanggal_akhir: string;
  };
  ringkasan: {
    omzet: number;
    laba: number;
    uang_masuk: number;
    nilai_stok: number;
  };
}

export type LaporanJenis = 'penjualan' | 'pembelian' | 'stok' | 'laba';

export interface LaporanPenjualanRow {
  id_penjualan: number;
  no_nota: string;
  tanggal: string;
  jumlah: number;
  harga_jual_per_dus?: number | string;
  metode_pembayaran?: 'Cash' | 'Transfer';
  omzet: number | string;
  total_hpp: number | string;
  laba: number | string;
  pelanggan?: {
    id_pelanggan: number;
    nama_toko: string;
  };
  barang?: {
    id_barang: number;
    nama_barang: string;
  };
}

export interface LaporanPembelianRow {
  id_pembelian: number;
  no_pembelian: string;
  tanggal: string;
  jumlah: number;
  harga_beli_per_dus?: number | string;
  biaya_bongkar?: number | string;
  biaya_bahan_bakar?: number | string;
  total_modal: number | string;
  hpp_per_dus?: number | string;
  supplier?: {
    id_supplier: number;
    nama_supplier: string;
  };
  barang?: {
    id_barang: number;
    nama_barang: string;
  };
}

export interface LaporanPenjualanData {
  jenis: 'penjualan';
  periode: {
    tanggal_awal: string;
    tanggal_akhir: string;
  };
  ringkasan: {
    jumlah_transaksi: number;
    total_omzet: number;
    total_hpp: number;
    total_laba: number;
  };
  detail: LaporanPenjualanRow[];
}

export interface LaporanPembelianData {
  jenis: 'pembelian';
  periode: {
    tanggal_awal: string;
    tanggal_akhir: string;
  };
  ringkasan: {
    jumlah_transaksi: number;
    total_pembelian: number;
    total_barang_dus: number;
  };
  detail: LaporanPembelianRow[];
}

export interface LaporanStokReportData {
  jenis: 'stok';
  ringkasan: {
    total_stok_dus: number;
    nilai_stok: number;
  };
  detail: BatchStokItem[];
}

export interface LaporanLabaData {
  jenis: 'laba';
  periode: {
    tanggal_awal: string;
    tanggal_akhir: string;
  };
  ringkasan: {
    total_omzet: number;
    total_hpp: number;
    total_laba: number;
  };
  detail: LaporanPenjualanRow[];
}

export type LaporanResponseData =
  | LaporanPenjualanData
  | LaporanPembelianData
  | LaporanStokReportData
  | LaporanLabaData;

export interface UpdateTokoPayload {
  nama_toko: string;
  alamat: string;
  no_hp: string;
  footer_nota: string | null;
}

export interface UpdatePasswordPayload {
  password_lama: string;
  password_baru: string;
  password_baru_confirmation: string;
}
