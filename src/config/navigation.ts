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
  activeMatchPrefixes?: string[];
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
      { id: 'data-barang', label: 'Data Barang', to: '/barang' },
      { id: 'stok-batch', label: 'Stok & Batch', to: '/barang/stok' },
    ],
  },
  {
    id: 'pembelian',
    label: 'Pembelian',
    icon: ShoppingCart,
    children: [
      { id: 'pembelian-baru', label: 'Pembelian Baru', to: '/pembelian/baru' },
      {
        id: 'riwayat-pembelian',
        label: 'Riwayat Pembelian',
        to: '/pembelian',
        activeMatchPrefixes: ['/pembelian/'],
        excludePaths: ['/pembelian/baru', '/pembelian/supplier'],
      },
      { id: 'data-supplier', label: 'Data Supplier', to: '/pembelian/supplier' },
    ],
  },
  {
    id: 'penjualan',
    label: 'Penjualan',
    icon: ReceiptText,
    children: [
      { id: 'penjualan-baru', label: 'Penjualan Baru', to: '/penjualan/baru' },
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
  { id: 'keuangan', label: 'Keuangan', icon: Wallet, to: '/keuangan' },
  { id: 'laporan', label: 'Laporan', icon: FileBarChart2, to: '/laporan' },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings, to: '/pengaturan' },
];

const EXACT_ROUTE_METAS: RouteMeta[] = [
  { path: '/', title: 'Dashboard' },
  { path: '/barang', title: 'Data Barang', section: 'Barang' },
  { path: '/barang/stok', title: 'Stok & Batch', section: 'Barang' },
  { path: '/pembelian/baru', title: 'Pembelian Baru', section: 'Pembelian' },
  { path: '/pembelian', title: 'Riwayat Pembelian', section: 'Pembelian' },
  { path: '/pembelian/supplier', title: 'Data Supplier', section: 'Pembelian' },
  { path: '/penjualan/baru', title: 'Penjualan Baru', section: 'Penjualan' },
  { path: '/penjualan', title: 'Riwayat Penjualan', section: 'Penjualan' },
  { path: '/pelanggan', title: 'Daftar Pelanggan', section: 'Pelanggan' },
  { path: '/keuangan', title: 'Keuangan' },
  { path: '/laporan', title: 'Laporan' },
  { path: '/pengaturan', title: 'Pengaturan' },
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
  const exact = EXACT_ROUTE_METAS.find((meta) => meta.path === pathname);
  if (exact) return exact;

  if (
    pathname.startsWith('/pembelian/') &&
    pathname !== '/pembelian/baru' &&
    pathname !== '/pembelian/supplier'
  ) {
    return { path: pathname, title: 'Detail Pembelian', section: 'Pembelian' };
  }

  if (pathname.startsWith('/penjualan/') && pathname.endsWith('/nota')) {
    return { path: pathname, title: 'Pratinjau Nota', section: 'Penjualan' };
  }

  if (pathname.startsWith('/penjualan/') && pathname !== '/penjualan/baru') {
    return { path: pathname, title: 'Detail Transaksi', section: 'Penjualan' };
  }

  if (pathname.startsWith('/pelanggan/')) {
    return { path: pathname, title: 'Detail Pelanggan', section: 'Pelanggan' };
  }

  return EXACT_ROUTE_METAS[0];
}
