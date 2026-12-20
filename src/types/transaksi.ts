import type { BatchStokItem, MetodePembayaran } from './master';

export interface PembelianFormSupplier {
  id_supplier: number;
  nama_supplier: string;
  no_hp: string | null;
}

export interface PembelianFormBarang {
  id_barang: number;
  nama_barang: string;
  satuan: string;
  isi_per_dus: number;
}

export interface PembelianFormData {
  supplier: PembelianFormSupplier[];
  barang: PembelianFormBarang[];
}

export interface PembelianPayload {
  tanggal: string;
  id_supplier: number;
  id_barang: number;
  jumlah: number;
  harga_beli_per_dus: number;
  biaya_bongkar: number;
  biaya_bahan_bakar: number;
}

export interface PembelianItem {
  id_pembelian: number;
  no_pembelian: string;
  tanggal: string;
  id_supplier: number;
  id_barang: number;
  jumlah: number;
  harga_beli_per_dus: number | string;
  biaya_bongkar: number | string;
  biaya_bahan_bakar: number | string;
  total_modal: number | string;
  hpp_per_dus: number | string;
  supplier?: {
    id_supplier: number;
    nama_supplier: string;
    no_hp?: string | null;
    alamat?: string | null;
  };
  barang?: {
    id_barang: number;
    nama_barang: string;
    satuan?: string;
    isi_per_dus?: number;
  };
  batch_stok?: BatchStokItem | BatchStokItem[] | null;
  batchStok?: BatchStokItem | BatchStokItem[] | null;
}

export interface CreatePembelianResponseData {
  pembelian: PembelianItem;
  batch: BatchStokItem;
}

export interface PenjualanFormPelanggan {
  id_pelanggan: number;
  nama_toko: string;
  nama_pemilik: string | null;
  no_hp: string | null;
}

export interface PenjualanFormBarang {
  id_barang: number;
  nama_barang: string;
  satuan: string;
  isi_per_dus: number;
  total_stok: number;
  hpp_batch_tertua: number | null;
  harga_rekomendasi: number | null;
}

export interface PenjualanFormData {
  pelanggan: PenjualanFormPelanggan[];
  barang: PenjualanFormBarang[];
}

export interface RekomendasiHargaData {
  id_barang: number;
  nama_barang: string;
  kode_batch: string;
  hpp_batch_tertua: number;
  margin: number;
  harga_rekomendasi: number;
  sisa_batch_tertua: number;
}

export interface PenjualanPayload {
  tanggal: string;
  id_pelanggan: number;
  id_barang: number;
  jumlah: number;
  harga_jual_per_dus: number;
  metode_pembayaran: MetodePembayaran;
}

export interface PenjualanBatchRincian {
  id_rincian?: number;
  id_penjualan: number;
  id_batch: number;
  qty_diambil: number;
  hpp_batch_snapshot: number | string;
  subtotal_hpp: number | string;
  batch_stok?: {
    id_batch: number;
    kode_batch: string;
    tanggal?: string;
    qty_awal?: number;
    sisa?: number;
    hpp_per_dus?: number | string;
  } | null;
  batchStok?: {
    id_batch: number;
    kode_batch: string;
    tanggal?: string;
    qty_awal?: number;
    sisa?: number;
    hpp_per_dus?: number | string;
  } | null;
}

export interface PenjualanDetailItem {
  id_penjualan: number;
  no_nota: string;
  tanggal: string;
  id_pelanggan: number;
  id_barang: number;
  jumlah: number;
  harga_jual_per_dus: number | string;
  metode_pembayaran: MetodePembayaran;
  total_hpp: number | string;
  omzet: number | string;
  laba: number | string;
  pelanggan?: {
    id_pelanggan: number;
    nama_toko: string;
    nama_pemilik?: string | null;
    no_hp?: string | null;
    alamat?: string | null;
  };
  barang?: {
    id_barang: number;
    nama_barang: string;
    satuan?: string;
    isi_per_dus?: number;
  };
  penjualan_batch?: PenjualanBatchRincian[];
  penjualanBatch?: PenjualanBatchRincian[];
}

export interface CreatePenjualanResponseData {
  penjualan: PenjualanDetailItem;
}

export interface InformasiToko {
  id_pengaturan: number;
  nama_toko: string;
  alamat: string;
  no_hp: string;
  footer_nota: string | null;
}

export interface PengaturanData {
  informasi_toko: InformasiToko | null;
  akun_pemilik: {
    id_akun: number;
    username: string;
  };
}

export function extractBatchFromPembelian(
  item: PembelianItem,
): BatchStokItem | null {
  const raw = item.batch_stok ?? item.batchStok ?? null;
  if (!raw) return null;
  if (Array.isArray(raw)) {
    return raw[0] ?? null;
  }
  return raw;
}

export function extractFifoAllocations(
  item: PenjualanDetailItem,
): PenjualanBatchRincian[] {
  return item.penjualan_batch ?? item.penjualanBatch ?? [];
}
