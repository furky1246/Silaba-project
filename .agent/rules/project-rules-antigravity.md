# Project Rules - Frontend SILABA ERP (Toko Putra Sentosa)

## 1. Tech Stack & Arsitektur Frontend

* **Framework:** React + Vite + TypeScript.
* **Styling:** Tailwind CSS (gunakan ikon ringan seperti `lucide-react` jika diperlukan).
* **Routing:** React Router (`react-router-dom`) dengan *protected route* untuk seluruh halaman internal selain `/login`.
* **HTTP Client:** Axios dengan satu *instance* terpusat (`src/services/api.ts`) yang memiliki *interceptor* untuk menyisipkan `Bearer Token` dan *redirect* otomatis ke `/login` jika response `401 Unauthorized`.
* **Cetak Nota & Laporan:** Gunakan `window.print()` dengan styling khusus `@media print` agar hasil cetak rapi tanpa sidebar/tombol navigasi.

## 2. Sumber Acuan Wajib

* Sebelum membuat halaman, komponen, form, atau integrasi API, **selalu rujuk** ke:
  * `specs/SILABA_FINAL.md` (aturan bisnis, 14 use case, validasi, dan istilah UI baku).
  * `specs/API_DOCUMENTATION.md` (endpoint, payload request, format response, dan autentikasi).
* Dilarang menambah fitur di luar ruang lingkup baseline (tidak ada Registrasi, Multi-role, Piutang, Hutang, atau Ubah Username).

## 3. Manajemen Library & Package (WAJIB)

* **Selalu cek dan cek dulu semua library atau package sebelum install** (periksa `package.json`, apakah sudah terpasang, apakah benar-benar dibutuhkan, versi kompatibel, dan tidak bentrok dengan dependency yang ada).
* Hindari menginstal library berat jika fitur bisa diselesaikan secara bersih dengan bawaan React, Vite, atau Tailwind CSS.

## 4. Integrasi Backend API

* **Base URL lokal:** Gunakan environment variable `import.meta.env.VITE_API_URL` (default lokal: `http://127.0.0.1:8000/api`), jangan hardcode di komponen.
* **Autentikasi:** Gunakan Laravel Sanctum Bearer Token pada header `Authorization: Bearer <token>` dan `Accept: application/json`.
* **Nilai Data Case-Sensitive (PostgreSQL CHECK Constraints):**
  * Status master (`barang`, `supplier`, `pelanggan`): wajib kirim **`Aktif`** atau **`Nonaktif`** (kapital di awal).
  * Metode pembayaran (`penjualan`): wajib kirim **`Cash`** atau **`Transfer`** (kapital di awal).

## 5. Aturan UI & Tampilan

* Gunakan istilah **`Laba`** secara konsisten (jangan gunakan `Laba Bersih`).
* **Nota Penjualan / Pratinjau Nota:** dilarang keras menampilkan `HPP` maupun `Laba`.
* Form Supplier dan Pelanggan wajib menyertakan input `catatan` (opsional).
* Halaman Pengaturan wajib memuat 3 bagian: **Informasi Toko** (`nama_toko`, `alamat`, `no_hp`), **Pengaturan Nota** (`footer_nota`), dan **Akun & Password** (ganti password saja).
* Data master berstatus `Nonaktif` tidak boleh muncul sebagai pilihan di form transaksi baru (Pembelian Baru / Penjualan Baru), tetapi tetap tampil di riwayat.

## 6. Standar Kode & Kecepatan Eksekusi

* Gunakan komponen yang modular, rapi, dan responsif.
* Tangani state `loading`, `empty state` (sesuai pesan di `specs/SILABA_FINAL.md`), dan `error` dari response API dengan jelas.