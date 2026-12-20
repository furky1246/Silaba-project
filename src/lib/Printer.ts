/**
 * <<Boundary>> Printer
 * Boundary pencetakan dokumen untuk Nota Penjualan (UC-07) dan Laporan Usaha (UC-13).
 */
export class Printer {
  static cekKoneksiDanCetak(dataNota: unknown): boolean {
    if (!dataNota || typeof window === 'undefined' || typeof window.print !== 'function') {
      return false;
    }
    try {
      window.print();
      return true;
    } catch {
      return false;
    }
  }

  static kirimDokumenCetak(dokumenLaporan: unknown): boolean {
    if (!dokumenLaporan || typeof window === 'undefined' || typeof window.print !== 'function') {
      return false;
    }
    try {
      window.print();
      return true;
    } catch {
      return false;
    }
  }
}
