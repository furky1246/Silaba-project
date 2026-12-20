import type { LucideIcon } from 'lucide-react';
import {
  FileBarChart2,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Users,
  Wallet,
} from 'lucide-react';

export interface NavLeafItem {
  id: string;
  label: string;
  to: string;
  /** Route prefixes that also keep this nav item active (e.g. detail pages). */
  activeMatchPrefixes?: string[];
  /** Exclude these exact paths when matching prefix. */
  excludePaths?: string[];
}

export interface NavSection {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
  children?: NavLeafItem[];
}

export interface RouteMeta {
  path: string;
  title: string;
  section?: string;
  ucCode: string;
  description: string;
  plannedCapabilities: string[];
}

/**
 * Struktur navigasi resmi SILABA ERP sesuai specs/silaba-final-v1-2.md bagian 5.
 */
export const NAVIGATION_SECTIONS: NavSection[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    to: '/',
  },
  {
    id: 'barang',
    label: 'Barang',
    icon: Package,
    children: [
      {
        id: 'data-barang',
        label: 'Data Barang',
        to: '/barang',
      },
      {
        id: 'stok-batch',
        label: 'Stok & Batch',
        to: '/barang/stok',
      },
    ],
  },
  {
    id: 'pembelian',
    label: 'Pembelian',
    icon: ShoppingCart,
    children: [
      {
        id: 'pembelian-baru',
        label: 'Pembelian Baru',
        to: '/pembelian/baru',
      },
      {
        id: 'riwayat-pembelian',
        label: 'Riwayat Pembelian',
        to: '/pembelian',
        activeMatchPrefixes: ['/pembelian/'],
        excludePaths: ['/pembelian/baru', '/pembelian/supplier'],
      },
      {
        id: 'data-supplier',
        label: 'Data Supplier',
        to: '/pembelian/supplier',
      },
    ],
  },
  {
    id: 'penjualan',
    label: 'Penjualan',
    icon: ReceiptText,
    children: [
      {
        id: 'penjualan-baru',
        label: 'Penjualan Baru',
        to: '/penjualan/baru',
      },
      {
        id: 'riwayat-penjualan',
        label: 'Riwayat Penjualan',
        to: '/penjualan',
        activeMatchPrefixes: ['/penjualan/'],
        excludePaths: ['/penjualan/baru'],
      },
    ],
  },
  {
    id: 'pelanggan',
    label: 'Pelanggan',
    icon: Users,
    children: [
      {
        id: 'daftar-pelanggan',
        label: 'Daftar Pelanggan',
        to: '/pelanggan',
        activeMatchPrefixes: ['/pelanggan/'],
      },
    ],
  },
  {
    id: 'keuangan',
    label: 'Keuangan',
    icon: Wallet,
    to: '/keuangan',
  },
  {
    id: 'laporan',
    label: 'Laporan',
    icon: FileBarChart2,
    to: '/laporan',
  },
  {
    id: 'pengaturan',
    label: 'Pengaturan',
    icon: Settings,
    to: '/pengaturan',
  },
];

export const ROUTE_METAS: RouteMeta[] = [
  {
    path: '/',
    title: 'Dashboard',
    ucCode: 'UC-11',
    description:
      'Ringkasan operasional harian Toko Putra Sentosa meliputi Omzet hari ini, Laba hari ini, jumlah penjualan, total stok saat ini, dan transaksi terbaru.',
    plannedCapabilities: [
      'Kartu ringkasan Omzet, Laba, Jumlah Penjualan hari ini, dan Total Stok',
      'Daftar transaksi terbaru beserta tautan ke Detail Transaksi',
      'Kondisi kosong terstruktur saat belum ada transaksi pada hari berjalan',
    ],
  },
  {
    path: '/barang',
    title: 'Data Barang',
    section: 'Barang',
    ucCode: 'UC-02',
    description:
      'Pengelolaan master barang grosir (nama barang, satuan, isi per dus, dan status Aktif/Nonaktif).',
    plannedCapabilities: [
      'Tambah dan ubah data barang dengan validasi nama unik (case-insensitive)',
      'Hapus permanen untuk barang yang belum dipakai transaksi',
      'Nonaktifkan barang secara otomatis jika sudah memiliki riwayat transaksi',
    ],
  },
  {
    path: '/barang/stok',
    title: 'Stok & Batch',
    section: 'Barang',
    ucCode: 'UC-08',
    description:
      'Pemantauan total stok per barang dan rincian batch FIFO beserta HPP per dus masing-masing batch.',
    plannedCapabilities: [
      'Agregasi total stok dari sisa seluruh batch aktif (SUM sisa)',
      'Tabel batch menampilkan kode batch, tanggal, supplier, qty awal, HPP per dus, sisa, dan nilai persediaan',
      'Filter berdasarkan barang serta pesan "Stok masih kosong" jika belum ada batch',
    ],
  },
  {
    path: '/pembelian/baru',
    title: 'Pembelian Baru',
    section: 'Pembelian',
    ucCode: 'UC-05',
    description:
      'Pencatatan pembelian barang dari supplier aktif yang otomatis membentuk satu batch stok baru dan menghitung HPP per dus.',
    plannedCapabilities: [
      'Pilihan supplier dan barang berstatus Aktif dari endpoint /pembelian/form-data',
      'Perhitungan otomatis Total Modal dan HPP per dus (termasuk biaya bongkar & BBM)',
      'Pembuatan nomor pembelian (PB-YYYYMM-0001) dan kode batch (B001) secara atomik',
    ],
  },
  {
    path: '/pembelian',
    title: 'Riwayat Pembelian',
    section: 'Pembelian',
    ucCode: 'UC-09',
    description:
      'Daftar histori pembelian barang beserta filter tanggal, bulan, atau supplier serta akses ke Detail Pembelian.',
    plannedCapabilities: [
      'Tabel riwayat memuat tanggal, nomor pembelian, supplier, barang, jumlah, harga beli, dan total modal',
      'Filter berdasarkan tanggal, bulan, atau supplier',
      'Tautan ke halaman Detail Pembelian termasuk rincian biaya dan batch terbentuk',
    ],
  },
  {
    path: '/pembelian/supplier',
    title: 'Data Supplier',
    section: 'Pembelian',
    ucCode: 'UC-03',
    description:
      'Pengelolaan master supplier termasuk nomor HP, alamat, catatan, dan status Aktif/Nonaktif.',
    plannedCapabilities: [
      'Tambah dan ubah data supplier dengan validasi nama unik dan field catatan opsional',
      'Hapus permanen jika belum dipakai transaksi, atau ubah status ke Nonaktif',
      'Filter pencarian supplier aktif maupun nonaktif',
    ],
  },
  {
    path: '/penjualan/baru',
    title: 'Penjualan Baru',
    section: 'Penjualan',
    ucCode: 'UC-06',
    description:
      'Pencatatan transaksi penjualan grosir (minimal 1 dus, pembayaran lunas Cash/Transfer) dengan alokasi stok FIFO otomatis.',
    plannedCapabilities: [
      'Harga jual rekomendasi otomatis dari HPP batch tertua + Rp5.000 yang dapat disesuaikan',
      'Validasi kecukupan stok dan pencegahan harga jual di bawah HPP (Laba >= 0)',
      'Pemotongan batch FIFO lintas batch secara atomik dan penerbitan nomor nota',
    ],
  },
  {
    path: '/penjualan',
    title: 'Riwayat Penjualan',
    section: 'Penjualan',
    ucCode: 'UC-10',
    description:
      'Daftar seluruh transaksi penjualan beserta filter periode atau pelanggan, Detail Transaksi, dan Pratinjau Nota.',
    plannedCapabilities: [
      'Tabel riwayat memuat tanggal, nomor nota, pelanggan, barang, jumlah, dan total omzet',
      'Filter berdasarkan tanggal, bulan, atau pelanggan',
      'Akses Detail Transaksi (snapshot harga & FIFO) serta Pratinjau Nota tanpa HPP dan Laba',
    ],
  },
  {
    path: '/pelanggan',
    title: 'Daftar Pelanggan',
    section: 'Pelanggan',
    ucCode: 'UC-04',
    description:
      'Pengelolaan daftar pelanggan grosir beserta akses ke Detail Pelanggan dan riwayat pembeliannya.',
    plannedCapabilities: [
      'Tambah dan ubah data pelanggan (nama toko, pemilik, no HP, alamat, catatan, status)',
      'Detail Pelanggan menampilkan total transaksi, total pembelian, dan histori transaksi',
      'Proteksi hapus permanen untuk pelanggan yang sudah bertransaksi',
    ],
  },
  {
    path: '/keuangan',
    title: 'Keuangan',
    section: undefined,
    ucCode: 'UC-12',
    description:
      'Ringkasan keuangan usaha terdiri dari empat indikator resmi: Omzet, Laba, Uang Masuk, dan Nilai Stok.',
    plannedCapabilities: [
      'Empat kartu ringkasan: Omzet, Laba, Uang Masuk, dan Nilai Stok',
      'Filter periode harian, mingguan, bulanan, atau rentang tanggal tertentu',
      'Validasi rentang tanggal (menampilkan "Periode tidak valid" bila tanggal akhir < awal)',
    ],
  },
  {
    path: '/laporan',
    title: 'Laporan',
    section: undefined,
    ucCode: 'UC-13',
    description:
      'Pengelolaan, cetak, dan ekspor empat jenis laporan resmi: Laporan Penjualan, Laporan Pembelian, Laporan Stok, dan Laporan Laba.',
    plannedCapabilities: [
      'Pemilihan jenis laporan dan filter rentang tanggal tervalidasi',
      'Pratinjau tabel laporan dengan angka rata kanan (tabular-nums)',
      'Fitur Cetak (print layout bersih) dan Ekspor data',
    ],
  },
  {
    path: '/pengaturan',
    title: 'Pengaturan',
    section: undefined,
    ucCode: 'UC-14',
    description:
      'Konfigurasi Informasi Toko, Pengaturan Nota (footer nota), serta penggantian password akun pemilik.',
    plannedCapabilities: [
      'Form Informasi Toko: nama toko, alamat, dan nomor HP',
      'Form Pengaturan Nota: footer nota cetak pelanggan',
      'Form Akun & Password: ganti password dengan verifikasi password lama (tanpa ubah username)',
    ],
  },
];

export function isNavLeafActive(pathname: string, item: NavLeafItem): boolean {
  if (pathname === item.to) {
    return true;
  }

  if (item.excludePaths?.includes(pathname)) {
    return false;
  }

  if (item.activeMatchPrefixes) {
    return item.activeMatchPrefixes.some((prefix) => pathname.startsWith(prefix));
  }

  return false;
}

export function getRouteMeta(pathname: string): RouteMeta {
  const exact = ROUTE_METAS.find((meta) => meta.path === pathname);
  if (exact) return exact;

  if (pathname.startsWith('/pembelian/') && pathname !== '/pembelian/baru' && pathname !== '/pembelian/supplier') {
    return {
      path: pathname,
      title: 'Detail Pembelian',
      section: 'Pembelian',
      ucCode: 'UC-09',
      description: 'Rincian transaksi pembelian termasuk biaya bongkar, biaya bahan bakar, dan batch stok yang terbentuk.',
      plannedCapabilities: [
        'Informasi lengkap pembelian dan supplier',
        'Rincian komponen biaya dan HPP per dus',
        'Status sisa batch stok yang dihasilkan',
      ],
    };
  }

  if (pathname.startsWith('/penjualan/') && pathname.endsWith('/nota')) {
    return {
      path: pathname,
      title: 'Pratinjau Nota',
      section: 'Penjualan',
      ucCode: 'UC-07',
      description: 'Pratinjau cetak nota penjualan pelanggan tanpa menampilkan HPP maupun Laba.',
      plannedCapabilities: [
        'Header informasi toko dan nomor nota resmi',
        'Daftar item penjualan, jumlah dus, harga jual, total, dan footer nota',
        'Tombol Cetak dengan layout cetak khusus (@media print)',
      ],
    };
  }

  if (pathname.startsWith('/penjualan/') && pathname !== '/penjualan/baru') {
    return {
      path: pathname,
      title: 'Detail Transaksi',
      section: 'Penjualan',
      ucCode: 'UC-10',
      description: 'Rincian transaksi penjualan, alokasi batch FIFO, dan tombol buka Pratinjau Nota.',
      plannedCapabilities: [
        'Snapshot harga jual, omzet, total HPP, dan Laba untuk pemilik',
        'Rincian pengambilan batch FIFO',
        'Akses langsung ke Pratinjau Nota Penjualan',
      ],
    };
  }

  if (pathname.startsWith('/pelanggan/')) {
    return {
      path: pathname,
      title: 'Detail Pelanggan',
      section: 'Pelanggan',
      ucCode: 'UC-04',
      description: 'Profil pelanggan grosir beserta ringkasan total transaksi, total pembelian, dan histori transaksi.',
      plannedCapabilities: [
        'Informasi lengkap pelanggan dan catatan',
        'Ringkasan total transaksi dan nominal pembelian',
        'Riwayat transaksi penjualan pelanggan',
      ],
    };
  }

  return ROUTE_METAS[0];
}
