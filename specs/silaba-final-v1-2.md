# SILABA ERP - DOKUMEN ACUAN FINAL IMPLEMENTASI

**Nama sistem:** Sistem Informasi Pengelolaan Stok Barang dan Perhitungan Laba - Toko Putra Sentosa\
**Kelompok:** 5\
**Status dokumen:** Acuan implementasi versi 1.2 (Sinkronisasi DDL PostgreSQL Final)\
**Tanggal pembaruan:** 20 Desember 2026\
**Status persetujuan:** Use Case Diagram, Use Case Specification, Use Case Scenario, Sequence Diagram Revisi 3, serta skema database PostgreSQL (`struktur_silaba.sql` dan `check_constraints.sql`) telah diselaraskan menjadi satu kontrak final implementasi.

> **Kedudukan dokumen ini**\
> Dokumen ini menjadi satu sumber acuan utama untuk desain antarmuka (frontend), penamaan kelas/endpoint, implementasi program, dan perancangan database SILABA ERP. Dokumen atau catatan lama yang bertentangan dengan isi di sini tidak digunakan sebagai dasar implementasi.

---

## 1. Sumber acuan

Dokumen ini diselaraskan dengan enam artefak resmi proyek:

1. `revisisi use case diagram.pdf`
2. `Sequence Diagram Toko Putra Sentosa.pdf` **(Sequence Diagram Revisi 3 yang telah disetujui)**
3. `Use_Case_Specification_Toko_Putra_Sentosa_Revisi_3.pdf`
4. `Use_Case_Scenario_Toko_Putra_Sentosa_Revisi_3.pdf`
5. `struktur_silaba.sql` **(Kontrak DDL PostgreSQL 16 Final)**
6. `check_constraints.sql` **(25 PostgreSQL CHECK Constraints Final)**

### 1.1 Prioritas penggunaan sumber

* **Use Case Diagram** menjadi acuan aktor dan daftar use case.
* **Use Case Specification** menjadi acuan perilaku bisnis, input, validasi, alur normal, alur alternatif, dan pengecualian.
* **Sequence Diagram Revisi 3** menjadi acuan urutan interaksi, nama lifeline, nama pesan/metode, pembacaan data, penyimpanan, pembatalan, dan penanganan kegagalan.
* **Use Case Scenario** menjadi acuan contoh alur konkret dan angka pengujian.
* **`struktur_silaba.sql` & `check_constraints.sql`** menjadi sumber kebenaran mutlak untuk nama tabel, nama kolom, tipe data, presisi numerik, relasi *foreign key*, dan aturan *constraint* database.

---

## 2. Tujuan dan ruang lingkup sistem

SILABA ERP adalah sistem informasi berbasis web untuk membantu pemilik Toko Putra Sentosa mengelola data barang, supplier, pelanggan grosir, pembelian, stok berbasis batch, penjualan, nota, riwayat transaksi, dashboard, ringkasan keuangan, laporan, dan pengaturan sistem.

### 2.1 Pengguna sistem

* Aktor tunggal: **Pemilik Usaha Putra Sentosa**.
* Tidak ada peran kasir, staf gudang, atau staf lain dalam ruang lingkup yang disetujui.
* Seluruh fitur internal hanya dapat diakses setelah pemilik berhasil login.
* Akun pemilik sudah tersedia/terdaftar sebelum login pertama. Use case registrasi tidak tercantum.

### 2.2 Fokus barang

* Barang contoh utama: **Minyakita**.
* Contoh satuan: dus.
* Contoh konversi: **1 dus = 12 pcs**.
* Data barang tetap dibuat generik agar barang lain dapat ditambahkan; data tiap barang menyimpan `satuan` dan `isi_per_dus`.
* Pembelian dan penjualan menggunakan jumlah dus (minimal 1 dus).

### 2.3 Di luar ruang lingkup (Dilarang dibangun)

Jangan membangun fitur berikut sebagai bagian dari baseline ini:

* Registrasi pengguna.
* Multi-role atau akun kasir/staf.
* Penjualan dengan pembayaran sebagian atau pembayaran belakangan.
* Piutang pelanggan, halaman pembayaran hutang, dan pencatatan pelunasan piutang.
* Hutang supplier atau modul pembayaran hutang supplier.
* Laporan piutang sebagai jenis laporan tersendiri.
* Modul biaya operasional umum untuk mengurangi laba.
* Penjualan satuan pcs di bawah satu dus.
* Multi-item dalam satu transaksi pembelian atau penjualan (satu transaksi = satu `id_barang`).

---

## 3. Aktor dan autentikasi

| Elemen | Nama acuan |
| --- | --- |
| Nama aktor pada spesifikasi | `Pemilik Usaha Putra Sentosa` |
| Label aktor pada Use Case Diagram | `Pemilik Toko` |
| Penyebutan aktor pada Sequence Diagram/Scenario | `Pemilik` |
| Use case autentikasi | `UC-01 Autentikasi Pengguna (Login)` |

### 3.1 Aturan login

1. Pemilik membuka halaman sistem.
2. Sistem menampilkan form Login.
3. Pemilik mengisi username dan password.
4. Jika salah satu field kosong, sistem menampilkan pesan `Field wajib diisi` dan tidak memproses login.
5. Sistem mencari akun berdasarkan username di tabel `akun_pemilik`.
6. Password yang dimasukkan diverifikasi terhadap `password_hash` tersimpan.
7. Jika akun tidak ditemukan atau password tidak cocok, tampilkan `Username atau password salah` dan form login kembali.
8. Jika cocok, sistem membuat sesi/token aktif (Laravel Sanctum) dan menampilkan halaman utama (Dashboard).

### 3.2 Keamanan akun

* Password tidak boleh disimpan sebagai teks biasa; wajib disimpan dalam bentuk hash (`bcrypt` atau `Argon2id`).
* Password lama harus diverifikasi sebelum diganti.
* Password baru dan konfirmasi password baru harus sama.
* Tidak boleh menambahkan halaman registrasi.

---

## 4. Daftar use case resmi

Jumlah use case resmi adalah **14 use case**, dengan satu aktor yaitu pemilik.

| Kode | Nama use case resmi | Halaman/area GUI utama |
| --- | --- | --- |
| UC-01 | Autentikasi Pengguna (Login) | Login |
| UC-02 | Kelola Data Barang | Data Barang |
| UC-03 | Kelola Data Supplier | Data Supplier di modul Pembelian |
| UC-04 | Kelola Data Pelanggan Grosir | Daftar Pelanggan dan Detail Pelanggan |
| UC-05 | Catat Pembelian Barang | Pembelian Baru |
| UC-06 | Catat Penjualan | Penjualan Baru |
| UC-07 | Cetak Nota Penjualan | Pratinjau Nota dari Detail Transaksi |
| UC-08 | Lihat Stok | Stok & Batch |
| UC-09 | Lihat Riwayat Pembelian | Riwayat Pembelian dan Detail Pembelian |
| UC-10 | Lihat Riwayat Penjualan | Riwayat Penjualan dan Detail Transaksi |
| UC-11 | Lihat Dashboard Ringkasan Usaha | Dashboard |
| UC-12 | Lihat Ringkasan Keuangan | Keuangan |
| UC-13 | Kelola & Cetak Laporan Usaha | Laporan |
| UC-14 | Kelola Pengaturan Sistem | Pengaturan |

---

## 5. Struktur navigasi aplikasi

Susunan navigasi resmi pada sidebar/menu aplikasi:

```text
Dashboard

Barang
├── Data Barang
└── Stok & Batch

Pembelian
├── Pembelian Baru
├── Riwayat Pembelian
└── Data Supplier

Penjualan
├── Penjualan Baru
└── Riwayat Penjualan

Pelanggan
└── Daftar Pelanggan

Keuangan
Laporan
Pengaturan
```

Halaman Detail Pelanggan, Detail Pembelian, Detail Transaksi, dan Pratinjau Nota dibuka dari halaman induknya; bukan menu utama tersendiri. Tombol Logout boleh disediakan sebagai kontrol keamanan UI.

---

## 6. Spesifikasi fungsional per use case

### UC-01 - Autentikasi Pengguna (Login)

**Input:** `username`, `password`.\
**Kondisi gagal:**

* Field kosong: tampilkan `Field wajib diisi`.
* Tidak cocok: tampilkan `Username atau password salah`.

### UC-02 - Kelola Data Barang

**Data barang:** `id_barang` (otomatis), `nama_barang` (wajib), `satuan` (wajib), `isi_per_dus` (wajib, `> 0`), `status` (`'Aktif'` atau `'Nonaktif'`).

**Validasi:**

* Field wajib tidak boleh kosong; `isi_per_dus > 0`.
* Nama barang harus unik setelah normalisasi (*case-insensitive* dan spasi berlebih diabaikan). Jika duplikat, tampilkan `Nama barang sudah terdaftar`.

**Hapus/nonaktif:**

* Jika barang belum pernah dipakai transaksi (`pembelian`/`penjualan`), hapus permanen.
* Jika sudah pernah dipakai transaksi, ubah `status` menjadi `'Nonaktif'` dan tampilkan notifikasi bahwa barang dinonaktifkan.

### UC-03 - Kelola Data Supplier

Dikelola melalui **Pembelian > Data Supplier**.

**Data supplier:** `nama_supplier` (wajib), `no_hp` (opsional), `alamat` (opsional), `catatan` (opsional), `status` (`'Aktif'` atau `'Nonaktif'`).

**Validasi:**

* `nama_supplier` wajib diisi dan unik (*case-insensitive* + normalisasi spasi). Jika duplikat, tampilkan `Nama supplier sudah terdaftar`.

**Hapus/nonaktif:**

* Belum pernah dipakai di `pembelian`: hapus permanen.
* Sudah pernah dipakai di `pembelian`: ubah `status` menjadi `'Nonaktif'`.

### UC-04 - Kelola Data Pelanggan Grosir

**Data pelanggan:** `nama_toko` (wajib), `nama_pemilik` (opsional), `no_hp` (opsional), `alamat` (opsional), `catatan` (opsional), `status` (`'Aktif'` atau `'Nonaktif'`).

**Validasi:** `nama_toko` wajib diisi (tidak ada larangan duplikasi nama toko).

**Hapus/nonaktif:**

* Belum pernah bertransaksi di `penjualan`: hapus permanen.
* Sudah pernah bertransaksi di `penjualan`: ubah `status` menjadi `'Nonaktif'`.

**Detail pelanggan:** menampilkan total transaksi, total pembelian, dan riwayat transaksi pelanggan.

### UC-05 - Catat Pembelian Barang

Setiap pembelian menghasilkan **satu batch stok baru**.

**Input pembelian:** `tanggal`, `id_supplier` (hanya `'Aktif'`), `id_barang` (hanya `'Aktif'`), `jumlah` (`> 0`), `harga_beli_per_dus` (`> 0`), `biaya_bongkar` (`>= 0`, kosong = `0`), `biaya_bahan_bakar` (`>= 0`, kosong = `0`).

**Rumus:**

```text
total_modal = (jumlah × harga_beli_per_dus) + biaya_bongkar + biaya_bahan_bakar
hpp_per_dus = total_modal ÷ jumlah
```

**Urutan penyimpanan atomik (mengikuti FK DDL):**

1. Validasi input dan normalisasi biaya kosong ke `0`.
2. Hitung `total_modal` dan `hpp_per_dus`.
3. Generate `no_pembelian` dan `kode_batch` melalui `counter_nomor`.
4. **`INSERT pembelian` terlebih dahulu** untuk mendapatkan `id_pembelian`.
5. **`INSERT batch_stok`** dengan `id_pembelian`, `qty_awal = jumlah`, `sisa = jumlah`, dan `hpp_per_dus`.
6. Seluruh langkah berjalan dalam satu transaksi database (`BEGIN/COMMIT/ROLLBACK`). Jika gagal, seluruh proses dibatalkan tanpa data parsial. *(Tidak ada pemanggilan `tambahStokBarang` karena tabel `barang` tidak menyimpan kolom stok).*

### UC-06 - Catat Penjualan

**Input penjualan:** `tanggal`, `id_pelanggan` (hanya `'Aktif'`), `id_barang` (hanya `'Aktif'`), `jumlah` (`>= 1`), `harga_jual_per_dus` (`> 0`), `metode_pembayaran` (`'Cash'` atau `'Transfer'`).

**Aturan pembayaran & harga:**

* Pembayaran lunas saat transaksi.
* Sistem menampilkan harga jual rekomendasi yang dapat diubah pemilik.
* **Validasi Laba (Constraint PostgreSQL `ck_penjualan_laba`):** Harga jual yang diinput wajib menghasilkan **`omzet >= total_hpp`** (sehingga `laba >= 0`). Jika di bawah HPP, tolak sebelum `INSERT` dan tampilkan pesan kesalahan.

**Aturan FIFO & Rumus:**

1. Validasi stok total dari `batch_stok` (`sisa > 0`). Jika kurang, tampilkan `Stok tidak mencukupi`.
2. Ambil batch tersedia urut dari yang paling tua (`ORDER BY tanggal ASC, id_batch ASC`).
3. Alokasikan stok lintas batch jika melebihi sisa batch tertua.
4. Hitung:

   ```text
   total_hpp = Σ (qty_diambil × hpp_batch_snapshot)
   omzet     = harga_jual_per_dus × jumlah
   laba      = omzet - total_hpp
   ```
5. Dalam satu transaksi database (`BEGIN/COMMIT/ROLLBACK`): kurangi `batch_stok.sisa`, generate `no_nota` via `counter_nomor`, simpan `penjualan`, dan simpan rincian ke `penjualan_batch`. Jika gagal, rollback seluruh perubahan.

### UC-07 - Cetak Nota Penjualan

Dibuka dari Detail Transaksi -> Pratinjau Nota -> Cetak.

**Isi nota:** Nama toko, alamat/no HP toko, tanggal transaksi, nomor nota, nama pelanggan, nama barang, jumlah, harga jual, total, dan `footer_nota` (jika diisi).\
**Larangan:** Nota **dilarang keras** menampilkan HPP maupun laba.

### UC-08 - Lihat Stok

Halaman: **Barang > Stok & Batch**.

* Total stok per barang = `SUM(batch_stok.sisa)`.
* Daftar batch menampilkan: `kode_batch`, `tanggal`, `supplier`, `qty_awal`, `hpp_per_dus`, dan `sisa` (HPP tiap batch tampil terpisah, tidak dirata-ratakan).
* Nilai persediaan per batch = `sisa × hpp_per_dus`.
* Mendukung filter per barang. Jika belum ada batch/stok, tampilkan `Stok masih kosong`.

### UC-09 - Lihat Riwayat Pembelian

Halaman: **Pembelian > Riwayat Pembelian**.

* Kolom: tanggal, nomor pembelian, supplier, barang, jumlah, harga beli, total modal.
* Filter: tanggal, bulan, atau supplier.
* Detail pembelian menampilkan biaya bongkar, biaya bahan bakar, dan batch yang terbentuk. Jika kosong: `Data tidak ditemukan`.

### UC-10 - Lihat Riwayat Penjualan

Halaman: **Penjualan > Riwayat Penjualan**.

* Kolom: tanggal, nomor nota, pelanggan, barang, jumlah, total (omzet).
* Filter: tanggal, bulan, atau pelanggan.
* Detail transaksi menampilkan snapshot harga saat transaksi dibuat. Jika kosong: `Data tidak ditemukan`.

### UC-11 - Lihat Dashboard Ringkasan Usaha

Menampilkan:

* Omzet hari ini, Laba hari ini, Jumlah penjualan hari ini (bernilai `0` + pesan belum ada transaksi jika kosong).
* Total stok saat ini (tetap tampil meski hari ini belum ada transaksi).
* Daftar transaksi terbaru.

### UC-12 - Lihat Ringkasan Keuangan

Halaman: **Keuangan**.

* Empat kartu ringkasan resmi: **Omzet**, **Laba**, **Uang Masuk**, dan **Nilai Stok**.
* Filter periode: hari, minggu, bulan, atau rentang tanggal tertentu (`tanggal_akhir >= tanggal_awal`, jika tidak tampilkan `Periode tidak valid`).
* Jika tidak ada data pada periode, tampilkan seluruh nilai ringkasan sebagai `0`.

### UC-13 - Kelola & Cetak Laporan Usaha

Halaman: **Laporan**.

* Empat jenis laporan resmi: **Laporan Penjualan**, **Laporan Pembelian**, **Laporan Stok**, dan **Laporan Laba**.
* Validasi rentang tanggal (`tanggal_akhir >= tanggal_awal`). Jika tidak ada data, tampilkan `Data laporan tidak ditemukan`.
* Menyediakan fitur Cetak dan Ekspor.

### UC-14 - Kelola Pengaturan Sistem

Halaman: **Pengaturan**, memuat tiga bagian:

1. **Informasi Toko:** `nama_toko` (wajib), `alamat` (wajib), `no_hp` (wajib).
2. **Pengaturan Nota:** `footer_nota` (opsional, disimpan di `pengaturan_toko`).
3. **Akun & Password:** ganti password dengan verifikasi `password_lama` terhadap hash tersimpan dan kecocokan `konfirmasi_password`. *(Tidak ada fitur ubah username).*

---

## 7. Aturan bisnis global

| ID | Aturan |
| --- | --- |
| BR-01 | Pengguna sistem hanya Pemilik Usaha Putra Sentosa. |
| BR-02 | Semua fitur internal memerlukan autentikasi/sesi aktif. |
| BR-03 | Barang, supplier, dan pelanggan berstatus `'Nonaktif'` tidak dapat dipilih untuk transaksi baru. |
| BR-04 | Data master yang sudah dipakai transaksi tidak dihapus permanen; status diubah menjadi `'Nonaktif'`. |
| BR-05 | Data master yang belum pernah dipakai transaksi boleh dihapus permanen. |
| BR-06 | Pengecekan duplikasi nama barang dan supplier bersifat *case-insensitive* dan mengabaikan spasi berlebih. |
| BR-07 | Setiap pembelian membentuk 1 batch baru; biaya bongkar & BBM kosong dianggap `0`. |
| BR-08 | HPP per dus disimpan dan ditampilkan per batch, tidak dirata-ratakan. |
| BR-09 | Penjualan minimal 1 dus, stok harus cukup, pembayaran lunas (`Cash`/`Transfer`), dan `laba >= 0`. |
| BR-10 | Pengeluaran stok menggunakan FIFO (`ORDER BY tanggal ASC, id_batch ASC`). |
| BR-11 | Laba = `omzet - total_hpp` (tanpa biaya operasional umum). |
| BR-12 | Nota tidak boleh menampilkan HPP dan laba. |
| BR-13 | Pembelian dan penjualan wajib berjalan dalam transaksi database atomik (`BEGIN/COMMIT/ROLLBACK`). |

---

## 8. Data contoh untuk pengujian

Data berikut digunakan sebagai *test case* validasi perhitungan:

* **Master:** Barang `Minyakita` (satuan `dus`, `isi_per_dus = 12`), Supplier `CV Sumber Makmur`, Pelanggan `Toko ABC` (Pak Budi).
* **Batch B001 (5 Okt 2026):** 50 dus × Rp95.000 + bongkar Rp150.000 + BBM Rp100.000 = Total modal Rp5.000.000, **HPP Rp100.000/dus**.
* **Batch B002 (12 Okt 2026):** 100 dus × Rp105.000 + bongkar Rp200.000 + BBM Rp150.000 = Total modal Rp10.850.000, **HPP Rp108.500/dus**.
* **Penjualan FIFO (15 Okt 2026):** 70 dus ke Toko ABC @ Rp115.000/dus (`Transfer`):
  * Alokasi: 50 dus dari B001 (Rp5.000.000) + 20 dus dari B002 (Rp2.170.000) = **Total HPP Rp7.170.000**.
  * **Omzet:** Rp8.050.000 | **Laba:** Rp880.000.
  * **Sisa stok:** B001 = 0 dus, B002 = 80 dus (Total = 80 dus, **Nilai persediaan = Rp8.680.000**).

---

## 9. Standar penamaan - WAJIB KONSISTEN

### 9.1 Pemetaan Halaman, Controller, dan Entitas

| UC | Halaman/UI | Controller | Entitas/Layanan |
| --- | --- | --- | --- |
| UC-01 | `HalamanLogin` | `AuthController` | `AkunPemilik` |
| UC-02 | `HalamanDataBarang` | `BarangController` | `Barang`, `Pembelian`, `Penjualan` |
| UC-03 | `HalamanDataSupplier` | `SupplierController` | `Supplier`, `Pembelian` |
| UC-04 | `HalamanDataPelanggan` | `PelangganController` | `Pelanggan`, `Penjualan` |
| UC-05 | `HalamanPembelianBaru` | `PembelianController` | `Supplier`, `Barang`, `Pembelian`, `BatchStok` |
| UC-06 | `HalamanPenjualanBaru` | `PenjualanController` | `Pelanggan`, `Barang`, `BatchStok`, `Penjualan`, `PenjualanBatch` |
| UC-07 | `HalamanDetailTransaksi`, `HalamanPratinjauNota` | `NotaController` | `Penjualan`, `PengaturanToko`, `Printer` |
| UC-08 | `HalamanStokBatch` | `StokController` | `Barang`, `BatchStok` |
| UC-09 | `HalamanRiwayatPembelian` | `PembelianController` | `Supplier`, `Pembelian`, `BatchStok` |
| UC-10 | `HalamanRiwayatPenjualan`, `HalamanDetailTransaksi` | `PenjualanController` | `Pelanggan`, `Penjualan` |
| UC-11 | `HalamanDashboard` | `DashboardController` | `Penjualan`, `BatchStok` |
| UC-12 | `HalamanKeuangan` | `KeuanganController` | `Penjualan`, `BatchStok` |
| UC-13 | `HalamanLaporan` | `LaporanController` | `Penjualan`, `Pembelian`, `BatchStok`, `Printer` |
| UC-14 | `HalamanPengaturan` | `PengaturanController` | `PengaturanToko`, `AkunPemilik` |

*(Catatan: Pada implementasi API Laravel, nama atribut JSON/database menggunakan `snake_case` seperti `no_hp`, `nama_barang`, `isi_per_dus` sesuai kolom SQL.)*

---

## 10. Kontrak Database Final (PostgreSQL 16)

Diselaraskan 100% dengan `struktur_silaba.sql` dan `check_constraints.sql`. Seluruh tabel domain menggunakan Primary Key `INTEGER` auto-increment (`SEQUENCE`).

### 10.1 Skema Tabel Final

| Tabel SQL | Kolom & Kontrak Final |
| --- | --- |
| `akun_pemilik` | `id_akun` (PK), `username` (UNIQUE, NOT NULL), `password_hash` (NOT NULL) |
| `pengaturan_toko` | `id_pengaturan` (PK, `CHECK = 1`), `nama_toko` (NOT NULL), `alamat` (NOT NULL), `no_hp` (NOT NULL), `footer_nota` (TEXT, nullable) |
| `counter_nomor` | `id_counter` (PK), `jenis_counter` (NOT NULL), `periode` (NOT NULL), `nilai_terakhir` (DEFAULT 0, `>= 0`). `UNIQUE(jenis_counter, periode)` |
| `barang` | `id_barang` (PK), `nama_barang` (NOT NULL), `satuan` (NOT NULL), `isi_per_dus` (`> 0`), `status` (`'Aktif'`/`'Nonaktif'`, DEFAULT `'Aktif'`) |
| `supplier` | `id_supplier` (PK), `nama_supplier` (NOT NULL), `no_hp` (nullable), `alamat` (nullable), `catatan` (nullable), `status` (`'Aktif'`/`'Nonaktif'`, DEFAULT `'Aktif'`) |
| `pelanggan` | `id_pelanggan` (PK), `nama_toko` (NOT NULL), `nama_pemilik` (nullable), `no_hp` (nullable), `alamat` (nullable), `catatan` (nullable), `status` (`'Aktif'`/`'Nonaktif'`, DEFAULT `'Aktif'`) |
| `pembelian` | `id_pembelian` (PK), `no_pembelian` (UNIQUE), `tanggal` (DATE), `id_supplier` (FK), `id_barang` (FK), `jumlah` (`> 0`), `harga_beli_per_dus` (`> 0`), `biaya_bongkar` (`>= 0`, DEFAULT 0), `biaya_bahan_bakar` (`>= 0`, DEFAULT 0), `total_modal` (`>= 0`), `hpp_per_dus` (`> 0`) |
| `batch_stok` | `id_batch` (PK), `kode_batch` (UNIQUE), `id_pembelian` (UNIQUE, FK -> `pembelian`), `id_supplier` (FK), `id_barang` (FK), `tanggal` (DATE), `qty_awal` (`> 0`), `hpp_per_dus` (`> 0`), `sisa` (`>= 0` AND `<= qty_awal`) |
| `penjualan` | `id_penjualan` (PK), `no_nota` (UNIQUE), `tanggal` (DATE), `id_pelanggan` (FK), `id_barang` (FK), `jumlah` (`> 0`), `harga_jual_per_dus` (`> 0`), `metode_pembayaran` (`'Cash'`/`'Transfer'`), `total_hpp` (`>= 0`), `omzet` (`> 0`), `laba` (`>= 0`) |
| `penjualan_batch` | `id_rincian` (PK), `id_penjualan` (FK -> `penjualan`), `id_batch` (FK -> `batch_stok`), `qty_diambil` (`> 0`), `hpp_batch_snapshot` (`> 0`), `subtotal_hpp` (`>= 0`) |

### 10.2 Relasi & Integritas

* Seluruh 9 *foreign key* menggunakan **`ON DELETE RESTRICT`** untuk melindungi riwayat transaksi.
* Relasi pembelian–batch bersifat 1-to-1 melalui **`batch_stok.id_pembelian -> pembelian.id_pembelian`**.
* **Standar Presisi Numerik:**
  * `NUMERIC(15, 2)` untuk seluruh nominal uang (`harga_beli_per_dus`, `biaya_bongkar`, `biaya_bahan_bakar`, `total_modal`, `harga_jual_per_dus`, `total_hpp`, `omzet`, `laba`, `subtotal_hpp`).
  * `NUMERIC(15, 4)` khusus untuk `hpp_per_dus` dan `hpp_batch_snapshot`.

### 10.3 Status Keputusan Teknis

**Sudah Terkunci di DDL (Selesai):**

* Sumber kebenaran stok: murni dari agregasi `SUM(batch_stok.sisa)` (tidak ada kolom stok di `barang`).
* Field `catatan`: tersedia di `supplier` dan `pelanggan`.
* Pengaturan Nota: menggunakan kolom `footer_nota` di `pengaturan_toko`.
* Primary Key: `INTEGER` auto-increment; single-item per transaksi.

**Acuan Logika Aplikasi (Pastikan Konsisten dengan Backend API):**

* Format `counter_nomor` (`no_pembelian`, `kode_batch`, `no_nota`), rumus `harga_rekomendasi`, *tie-break* FIFO (`tanggal ASC, id_batch ASC`), cakupan ekspor laporan, dan filter tanggal pada Nilai/Laporan Stok mengikuti kontrak response pada `docs/API_DOCUMENTATION.md` di backend.

---

## 11. Format, status, dan istilah yang harus konsisten

| Konsep | Nilai Data (API / DB) | Label UI |
| --- | --- | --- |
| Halaman login | \- | `Login` |
| Menu daftar barang | \- | `Data Barang` |
| Menu stok | \- | `Stok & Batch` |
| Form pembelian | \- | `Pembelian Baru` |
| Riwayat pembelian | \- | `Riwayat Pembelian` |
| Form penjualan | \- | `Penjualan Baru` |
| Riwayat penjualan | \- | `Riwayat Penjualan` |
| Nota | \- | `Nota Penjualan` / `Pratinjau Nota` |
| Keuangan | \- | `Keuangan` |
| Laporan | \- | `Laporan` |
| Laba | `laba` | `Laba` *(bukan `Laba Bersih`)* |
| HPP | `hpp_per_dus` / `total_hpp` | `HPP` atau `Harga Pokok Penjualan` |
| Satuan transaksi | `dus` | `dus` |
| Status aktif | **`Aktif`** *(case-sensitive)* | `Aktif` |
| Status nonaktif | **`Nonaktif`** *(case-sensitive)* | `Nonaktif` |
| Metode pembayaran | **`Cash`** / **`Transfer`** *(case-sensitive)* | `Cash` / `Transfer` |

---

## 12. Ketentuan desain antarmuka (Frontend)

### 12.1 Daftar 17 Halaman Wajib

Login, Dashboard, Data Barang, Stok & Batch, Data Supplier, Daftar Pelanggan, Detail Pelanggan, Pembelian Baru, Riwayat Pembelian, Detail Pembelian, Penjualan Baru, Riwayat Penjualan, Detail Transaksi, Pratinjau Nota, Keuangan, Laporan, Pengaturan.

### 12.2 Aturan Wajib Integrasi Frontend-Backend

* Kirim nilai status tepat **`Aktif`** atau **`Nonaktif`** dan metode pembayaran **`Cash`** atau **`Transfer`** (kapital di awal sesuai *CHECK constraint* PostgreSQL).
* Form Supplier dan Pelanggan wajib menyertakan field `catatan` (opsional).
* Form Pengaturan wajib memuat 3 bagian: Informasi Toko (`nama_toko`, `alamat`, `no_hp` wajib), Pengaturan Nota (`footer_nota`), dan Akun & Password (tanpa ubah username).
* Jangan menampilkan HPP dan Laba pada halaman Pratinjau Nota / hasil cetak nota.
* Jangan menambahkan kartu/menu Piutang, Hutang, atau Registrasi.
* Selalu gunakan istilah **`Laba`** (bukan `Laba Bersih`).

---

## 13. Riwayat pembaruan

**Versi 1.2 - 20 Desember 2026 (Sinkronisasi DDL PostgreSQL Final)**

1. Menyelaraskan struktur tabel, tipe data, presisi numerik (`NUMERIC(15,2)` & `NUMERIC(15,4)`), dan 25 *CHECK constraints* dengan `struktur_silaba.sql` dan `check_constraints.sql`.
2. Memperbaiki arah relasi pembelian–batch menjadi `batch_stok.id_pembelian` (UNIQUE FK ke `pembelian`) dan menghapus metode `tambahStokBarang`/`batalkanTambahStokBarang`.
3. Menambahkan tabel `counter_nomor` dan field `footer_nota` pada `pengaturan_toko` sebagai spesifikasi resmi Pengaturan Nota.
4. Mengunci nilai data status ke `'Aktif'` dan `'Nonaktif'` (*case-sensitive*) serta menambahkan validasi `laba >= 0` (`omzet >= total_hpp`) pada UC-06.