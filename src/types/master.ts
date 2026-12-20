export type MasterStatus = 'Aktif' | 'Nonaktif';

export type MetodePembayaran = 'Cash' | 'Transfer';

export interface Barang {
  id_barang: number;
  nama_barang: string;
  satuan: string;
  isi_per_dus: number;
  status: MasterStatus;
}

export interface BarangPayload {
  nama_barang: string;
  satuan: string;
  isi_per_dus: number;
  status: MasterStatus;
}

export interface Supplier {
  id_supplier: number;
  nama_supplier: string;
  no_hp: string | null;
  alamat: string | null;
  catatan: string | null;
  status: MasterStatus;
}

export interface SupplierPayload {
  nama_supplier: string;
  no_hp: string | null;
  alamat: string | null;
  catatan: string | null;
  status: MasterStatus;
}

export interface Pelanggan {
  id_pelanggan: number;
  nama_toko: string;
  nama_pemilik: string | null;
  no_hp: string | null;
  alamat: string | null;
  catatan: string | null;
  status: MasterStatus;
}

export interface PelangganPayload {
  nama_toko: string;
  nama_pemilik: string | null;
  no_hp: string | null;
  alamat: string | null;
  catatan: string | null;
  status: MasterStatus;
}

export interface BatchStokItem {
  id_batch: number;
  kode_batch: string;
  id_pembelian?: number;
  id_supplier?: number;
  id_barang?: number;
  tanggal: string;
  qty_awal: number;
  hpp_per_dus: number | string;
  sisa: number;
  barang?: {
    id_barang: number;
    nama_barang: string;
    satuan?: string;
    isi_per_dus?: number;
  };
  supplier?: {
    id_supplier: number;
    nama_supplier: string;
  };
}

export interface LaporanStokData {
  jenis: 'stok';
  ringkasan: {
    total_stok_dus: number;
    nilai_stok: number;
  };
  detail: BatchStokItem[];
}

export interface PenjualanItem {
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
  };
  barang?: {
    id_barang: number;
    nama_barang: string;
  };
}
