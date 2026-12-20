# SILABA ERP - API Documentation

Dokumentasi ini disusun dan diverifikasi terhadap source code controller backend (`AuthController`, `BarangController`, `SupplierController`, `PelangganController`, `PembelianController`, `PenjualanController`, `DashboardController`, `KeuanganController`, `LaporanController`, `PengaturanController`).

Hal yang tidak dapat dipastikan dari controller (misalnya file `routes/api.php`, model, migrasi, konfigurasi) ditandai **BELUM DIVERIFIKASI**. Daftar lengkapnya ada di [Lampiran A](#lampiran-a-daftar-belum-diverifikasi).

## Daftar Isi

1. [Informasi Umum](#1-informasi-umum)
2. [Authentication](#2-authentication)
3. [Master Data](#3-master-data)
4. [Pembelian dan Batch Stok](#4-pembelian-dan-batch-stok)
5. [Penjualan dan FIFO](#5-penjualan-dan-fifo)
6. [Dashboard](#6-dashboard)
7. [Keuangan](#7-keuangan)
8. [Laporan](#8-laporan)
9. [Pengaturan](#9-pengaturan)
10. [Standar Response API](#10-standar-response-api)
11. [HTTP Status Code dan Error Handling](#11-http-status-code-dan-error-handling)
12. [Panduan Integrasi Frontend Next.js](#12-panduan-integrasi-frontend-nextjs)
13. [Lampiran A: Daftar BELUM DIVERIFIKASI](#lampiran-a-daftar-belum-diverifikasi)

---

## 1. Informasi Umum

| Item | Nilai |
|---|---|
| Nama sistem | SILABA ERP |
| Backend | Laravel 13 |
| Database | PostgreSQL 16 |
| Authentication | Laravel Sanctum (Bearer Token) |
| Format data | JSON |

### 1.1 Base URL

```text
http://127.0.0.1:8000/api
```

Seluruh endpoint di dokumen ini ditulis relatif terhadap Base URL tersebut. Contoh: `/login` berarti `http://127.0.0.1:8000/api/login`.

### 1.2 Header

| Header | Kapan dipakai |
|---|---|
| `Accept: application/json` | Wajib pada setiap request, agar Laravel mengembalikan JSON (bukan redirect/HTML) saat terjadi error. |
| `Content-Type: application/json` | Pada request yang mengirim body JSON (POST, PUT, PATCH). |
| `Authorization: Bearer {token}` | Pada seluruh endpoint selain `/login`. |

### 1.3 Ringkasan Endpoint (36 route)

Total 36 route dihitung dengan memisahkan `PUT` dan `PATCH` pada setiap resource master data (3 resource x 6 route = 18).

| No | Method | Endpoint | Fungsi | Auth |
|---|---|---|---|---|
| 1 | POST | `/login` | Login | Tidak |
| 2 | POST | `/logout` | Logout | Ya |
| 3 | GET | `/me` | Informasi akun login | Ya |
| 4 | GET | `/barang` | Daftar barang | Ya |
| 5 | POST | `/barang` | Tambah barang | Ya |
| 6 | GET | `/barang/{id}` | Detail barang | Ya |
| 7 | PUT | `/barang/{id}` | Perbarui barang | Ya |
| 8 | PATCH | `/barang/{id}` | Perbarui barang | Ya |
| 9 | DELETE | `/barang/{id}` | Hapus barang | Ya |
| 10 | GET | `/supplier` | Daftar supplier | Ya |
| 11 | POST | `/supplier` | Tambah supplier | Ya |
| 12 | GET | `/supplier/{id}` | Detail supplier | Ya |
| 13 | PUT | `/supplier/{id}` | Perbarui supplier | Ya |
| 14 | PATCH | `/supplier/{id}` | Perbarui supplier | Ya |
| 15 | DELETE | `/supplier/{id}` | Hapus supplier | Ya |
| 16 | GET | `/pelanggan` | Daftar pelanggan | Ya |
| 17 | POST | `/pelanggan` | Tambah pelanggan | Ya |
| 18 | GET | `/pelanggan/{id}` | Detail pelanggan | Ya |
| 19 | PUT | `/pelanggan/{id}` | Perbarui pelanggan | Ya |
| 20 | PATCH | `/pelanggan/{id}` | Perbarui pelanggan | Ya |
| 21 | DELETE | `/pelanggan/{id}` | Hapus pelanggan | Ya |
| 22 | GET | `/pembelian/form-data` | Data form pembelian | Ya |
| 23 | GET | `/pembelian` | Daftar pembelian | Ya |
| 24 | POST | `/pembelian` | Simpan pembelian + buat batch | Ya |
| 25 | GET | `/pembelian/{id}` | Detail pembelian | Ya |
| 26 | GET | `/penjualan/form-data` | Data form penjualan | Ya |
| 27 | GET | `/penjualan/rekomendasi-harga` | Harga rekomendasi | Ya |
| 28 | GET | `/penjualan` | Daftar penjualan | Ya |
| 29 | POST | `/penjualan` | Simpan penjualan (FIFO) | Ya |
| 30 | GET | `/penjualan/{id}` | Detail penjualan | Ya |
| 31 | GET | `/dashboard` | Ringkasan dashboard | Ya |
| 32 | GET | `/keuangan` | Ringkasan keuangan | Ya |
| 33 | GET | `/laporan` | Laporan | Ya |
| 34 | GET | `/pengaturan` | Lihat pengaturan | Ya |
| 35 | PUT | `/pengaturan/toko` | Ubah informasi toko | Ya |
| 36 | PUT | `/pengaturan/password` | Ubah password | Ya |

> **BELUM DIVERIFIKASI:** file `routes/api.php` tidak termasuk dalam bahan audit. Daftar di atas diturunkan dari method controller dan dokumentasi lama. Penerapan middleware `auth:sanctum`, urutan route (`form-data` dan `rekomendasi-harga` harus terdaftar sebelum `{id}`), dan terdaftarnya `PATCH` perlu dicek di file route.

### 1.4 Konvensi Tipe Data

- Nilai yang dihitung langsung di controller dikirim sebagai angka JSON (`float`/`int`): seluruh field `ringkasan` pada Dashboard, Keuangan, Laporan, serta `hpp_batch_tertua`, `harga_rekomendasi`, `total_stok`.
- Field yang berasal langsung dari kolom tabel (misalnya `harga_beli_per_dus`, `total_modal`, `hpp_per_dus`, `omzet`, `laba`) diserialisasi oleh model Eloquent. **BELUM DIVERIFIKASI** apakah bertipe angka atau string desimal (misalnya `"150000.00"`). Frontend sebaiknya memakai `Number(...)` saat menghitung.
- Pada contoh response di dokumen ini, field yang berasal dari tabel (`created_at`, `updated_at`, dan sejenisnya) tidak ditampilkan karena **BELUM DIVERIFIKASI** (model tidak diaudit). Contoh hanya memuat field yang jelas ditulis oleh controller.

---

## 2. Authentication

Seluruh endpoint selain `/login` memerlukan header:

```http
Authorization: Bearer {token}
```

Token diperoleh dari `/login`. Token dibuat dengan nama `silaba-web`.

### 2.1 Login

| Item | Nilai |
|---|---|
| Method | `POST` |
| URI | `/login` |
| Authentication | Tidak diperlukan |
| Fungsi | Memverifikasi username dan password pemilik, lalu mengembalikan Bearer Token. |

**Request Body**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| `username` | string | Ya | `required`, `string` |
| `password` | string | Ya | `required`, `string` |

```json
{
    "username": "USERNAME_AKUN",
    "password": "PASSWORD_AKUN"
}
```

**Response 200 - Login berhasil**

```json
{
    "success": true,
    "message": "Login berhasil.",
    "data": {
        "akun": {
            "id_akun": 1,
            "username": "USERNAME_AKUN"
        },
        "token": "TOKEN_HASIL_LOGIN",
        "token_type": "Bearer"
    }
}
```

**Response error**

| Status | Kondisi | Body |
|---|---|---|
| 401 | Username tidak ditemukan atau password salah | `{"success": false, "message": "Username atau password salah."}` |
| 422 | `username`/`password` kosong atau bukan string | Format validasi bawaan Laravel (lihat [10.3](#103-format-error-validasi-bawaan-laravel)) |

### 2.2 Logout

| Item | Nilai |
|---|---|
| Method | `POST` |
| URI | `/logout` |
| Authentication | Diperlukan |
| Fungsi | Menghapus **token yang sedang dipakai** pada request ini. Token lain milik akun yang sama tidak dihapus. |
| Request body | Tidak ada |

**Response 200**

```json
{
    "success": true,
    "message": "Logout berhasil."
}
```

### 2.3 Informasi Akun

| Item | Nilai |
|---|---|
| Method | `GET` |
| URI | `/me` |
| Authentication | Diperlukan |
| Fungsi | Menampilkan akun pemilik yang sedang login. |

**Response 200** (response ini tidak memiliki field `message`)

```json
{
    "success": true,
    "data": {
        "id_akun": 1,
        "username": "USERNAME_AKUN"
    }
}
```

---

## 3. Master Data

Berlaku untuk Barang, Supplier, dan Pelanggan. Seluruh endpoint memerlukan Bearer Token.

### 3.1 Ketentuan Umum Master Data

- Status bernilai `Aktif` atau `Nonaktif` (case-sensitive).
- Data **Nonaktif tidak dapat dipakai pada transaksi baru** (pembelian atau penjualan). Penolakan terjadi di endpoint transaksi (lihat bagian 4 dan 5).
- Data yang **sudah dipakai dalam transaksi tidak dapat dihapus** (HTTP 409). Gunakan status `Nonaktif` sebagai gantinya. Kriteria "sudah dipakai" per resource:

| Resource | Dianggap sudah dipakai jika memiliki relasi ke |
|---|---|
| Barang | pembelian, penjualan, atau batch stok |
| Supplier | pembelian atau batch stok |
| Pelanggan | penjualan |

- `PUT` dan `PATCH` dijalankan oleh method controller yang sama (`update`) dan berperilaku **identik**: keduanya bersifat parsial. Hanya field yang dikirim yang divalidasi dan diperbarui (aturan `sometimes`). Frontend boleh memakai salah satunya.
- Daftar (`index`) diurutkan berdasarkan ID **menurun** (data terbaru di atas) dan **tanpa pagination**.
- Nama (nama barang, nama supplier, nama toko pelanggan) dinormalisasi otomatis: spasi di awal/akhir dibuang dan spasi ganda menjadi satu spasi.
- Nilai `id` yang tidak ditemukan pada `show`, `update`, dan `destroy` menghasilkan HTTP 404 (lihat [11](#11-http-status-code-dan-error-handling)).

### 3.2 Barang

| Method | URI | Fungsi |
|---|---|---|
| GET | `/barang` | Daftar barang |
| POST | `/barang` | Tambah barang |
| GET | `/barang/{id}` | Detail barang |
| PUT / PATCH | `/barang/{id}` | Perbarui barang |
| DELETE | `/barang/{id}` | Hapus barang |

**Field Barang**

| Field | Tipe | Wajib (POST) | Validasi POST | Validasi PUT/PATCH |
|---|---|---|---|---|
| `nama_barang` | string | Ya | `required`, `string`, `max:100`, unik (tanpa membedakan huruf besar/kecil, setelah normalisasi spasi) | `sometimes`, `required`, `string`, `max:100`, unik (mengecualikan barang itu sendiri) |
| `satuan` | string | Ya | `required`, `string`, `max:20` | `sometimes`, `required`, `string`, `max:20` |
| `isi_per_dus` | integer | Ya | `required`, `integer`, `min:1` | `sometimes`, `required`, `integer`, `min:1` |
| `status` | string | Tidak | `sometimes`, `in:Aktif,Nonaktif` | `sometimes`, `required`, `in:Aktif,Nonaktif` |

Catatan: nilai default `status` bila tidak dikirim saat POST **BELUM DIVERIFIKASI** (bergantung pada default kolom database). Kirim `status` secara eksplisit jika perlu kepastian.

#### 3.2.1 GET `/barang`

**Response 200**

```json
{
    "success": true,
    "message": "Data barang berhasil ditampilkan.",
    "data": [
        {
            "id_barang": 2,
            "nama_barang": "Minyakita",
            "satuan": "dus",
            "isi_per_dus": 12,
            "status": "Aktif"
        }
    ]
}
```

#### 3.2.2 POST `/barang`

**Request**

```json
{
    "nama_barang": "Minyakita",
    "satuan": "dus",
    "isi_per_dus": 12,
    "status": "Aktif"
}
```

**Response 201**

```json
{
    "success": true,
    "message": "Barang berhasil ditambahkan.",
    "data": {
        "id_barang": 2,
        "nama_barang": "Minyakita",
        "satuan": "dus",
        "isi_per_dus": 12,
        "status": "Aktif"
    }
}
```

**Error:** 422 (validasi), contoh nama duplikat:

```json
{
    "success": false,
    "message": "Validasi gagal.",
    "errors": {
        "nama_barang": ["Nama barang sudah digunakan."]
    }
}
```

#### 3.2.3 GET `/barang/{id}`

**Response 200** (tanpa field `message`)

```json
{
    "success": true,
    "data": {
        "id_barang": 2,
        "nama_barang": "Minyakita",
        "satuan": "dus",
        "isi_per_dus": 12,
        "status": "Aktif"
    }
}
```

**Error:** 404 bila ID tidak ada.

#### 3.2.4 PUT / PATCH `/barang/{id}`

**Request** (contoh menonaktifkan barang)

```json
{
    "status": "Nonaktif"
}
```

**Response 200**

```json
{
    "success": true,
    "message": "Barang berhasil diperbarui.",
    "data": {
        "id_barang": 2,
        "nama_barang": "Minyakita",
        "satuan": "dus",
        "isi_per_dus": 12,
        "status": "Nonaktif"
    }
}
```

**Error:** 404, 422 (`Validasi gagal.`).

#### 3.2.5 DELETE `/barang/{id}`

**Response 200**

```json
{
    "success": true,
    "message": "Barang berhasil dihapus."
}
```

**Response 409** (barang sudah dipakai transaksi)

```json
{
    "success": false,
    "message": "Barang tidak dapat dihapus karena sudah digunakan dalam transaksi. Nonaktifkan barang sebagai gantinya."
}
```

**Error lain:** 404.

### 3.3 Supplier

| Method | URI | Fungsi |
|---|---|---|
| GET | `/supplier` | Daftar supplier |
| POST | `/supplier` | Tambah supplier |
| GET | `/supplier/{id}` | Detail supplier |
| PUT / PATCH | `/supplier/{id}` | Perbarui supplier |
| DELETE | `/supplier/{id}` | Hapus supplier |

**Field Supplier**

| Field | Tipe | Wajib (POST) | Validasi POST | Validasi PUT/PATCH |
|---|---|---|---|---|
| `nama_supplier` | string | Ya | `required`, `string`, `max:100`, unik (tanpa membedakan huruf besar/kecil) | `sometimes`, `required`, `string`, `max:100`, unik (mengecualikan dirinya) |
| `no_hp` | string / null | Tidak | `nullable`, `string`, `max:20` | `sometimes`, `nullable`, `string`, `max:20` |
| `alamat` | string / null | Tidak | `nullable`, `string`, `max:255` | `sometimes`, `nullable`, `string`, `max:255` |
| `catatan` | string / null | Tidak | `nullable`, `string`, `max:255` | `sometimes`, `nullable`, `string`, `max:255` |
| `status` | string | Tidak | `sometimes`, `in:Aktif,Nonaktif` | `sometimes`, `required`, `in:Aktif,Nonaktif` |

Pesan duplikat: `errors.nama_supplier = ["Nama supplier sudah digunakan."]`. Default `status` bila tidak dikirim: **BELUM DIVERIFIKASI**.

**POST `/supplier` - Request**

```json
{
    "nama_supplier": "PT Sumber Makmur Jaya",
    "no_hp": "082222222222",
    "alamat": "Jl. Sudirman, Pekanbaru",
    "catatan": "Supplier utama Minyakita",
    "status": "Aktif"
}
```

**Response 201**

```json
{
    "success": true,
    "message": "Supplier berhasil ditambahkan.",
    "data": {
        "id_supplier": 1,
        "nama_supplier": "PT Sumber Makmur Jaya",
        "no_hp": "082222222222",
        "alamat": "Jl. Sudirman, Pekanbaru",
        "catatan": "Supplier utama Minyakita",
        "status": "Aktif"
    }
}
```

| Endpoint | Status sukses | Pesan sukses | Error yang didukung |
|---|---|---|---|
| `GET /supplier` | 200 | `Data supplier berhasil ditampilkan.` | - |
| `POST /supplier` | 201 | `Supplier berhasil ditambahkan.` | 422 |
| `GET /supplier/{id}` | 200 | (tanpa `message`) | 404 |
| `PUT/PATCH /supplier/{id}` | 200 | `Supplier berhasil diperbarui.` | 404, 422 |
| `DELETE /supplier/{id}` | 200 | `Supplier berhasil dihapus.` | 404, 409 |

Pesan 409: `Supplier tidak dapat dihapus karena sudah digunakan dalam transaksi. Nonaktifkan supplier sebagai gantinya.`

Struktur `data` pada `GET /supplier` berupa array objek supplier; pada `show` dan `update` berupa satu objek supplier (seperti contoh Response 201).

### 3.4 Pelanggan

| Method | URI | Fungsi |
|---|---|---|
| GET | `/pelanggan` | Daftar pelanggan |
| POST | `/pelanggan` | Tambah pelanggan |
| GET | `/pelanggan/{id}` | Detail pelanggan |
| PUT / PATCH | `/pelanggan/{id}` | Perbarui pelanggan |
| DELETE | `/pelanggan/{id}` | Hapus pelanggan |

**Field Pelanggan**

| Field | Tipe | Wajib (POST) | Validasi POST | Validasi PUT/PATCH |
|---|---|---|---|---|
| `nama_toko` | string | Ya | `required`, `string`, `max:100` | `sometimes`, `required`, `string`, `max:100` |
| `nama_pemilik` | string / null | Tidak | `nullable`, `string`, `max:100` | `sometimes`, `nullable`, `string`, `max:100` |
| `no_hp` | string / null | Tidak | `nullable`, `string`, `max:20` | `sometimes`, `nullable`, `string`, `max:20` |
| `alamat` | string / null | Tidak | `nullable`, `string`, `max:255` | `sometimes`, `nullable`, `string`, `max:255` |
| `catatan` | string / null | Tidak | `nullable`, `string`, `max:255` | `sometimes`, `nullable`, `string`, `max:255` (lihat catatan di bawah) |
| `status` | string | Tidak | `sometimes`, `in:Aktif,Nonaktif` | `sometimes`, `required`, `in:Aktif,Nonaktif` |

> **PERHATIAN - perbedaan versi `PelangganController`:** sesuai instruksi, dokumentasi ini mengikuti versi `PelangganController` yang sudah diperbaiki, yaitu `catatan` pada `update` dapat diperbarui dan dikosongkan dengan `null`. Namun file `PelangganController.php` di dalam `Controller.zip` **belum memuat perbaikan tersebut**: aturan `alamat` tertulis dua kali pada `update` dan aturan `catatan` tidak ada. Dengan kode tersebut, `catatan` yang dikirim lewat PUT/PATCH diabaikan diam-diam (tidak divalidasi dan tidak tersimpan). Pastikan versi yang diperbaiki yang dideploy.

Perbedaan lain dengan Barang dan Supplier: **tidak ada pemeriksaan nama duplikat** untuk `nama_toko` pada POST maupun PUT/PATCH. Default `status` bila tidak dikirim: **BELUM DIVERIFIKASI**.

**POST `/pelanggan` - Request**

```json
{
    "nama_toko": "Toko Berkah Jaya Utama",
    "nama_pemilik": "Andi Saputra",
    "no_hp": "082222222222",
    "alamat": "Jl. Sudirman, Pekanbaru",
    "catatan": "Pelanggan tetap",
    "status": "Aktif"
}
```

**Response 201**

```json
{
    "success": true,
    "message": "Pelanggan berhasil ditambahkan.",
    "data": {
        "id_pelanggan": 1,
        "nama_toko": "Toko Berkah Jaya Utama",
        "nama_pemilik": "Andi Saputra",
        "no_hp": "082222222222",
        "alamat": "Jl. Sudirman, Pekanbaru",
        "catatan": "Pelanggan tetap",
        "status": "Aktif"
    }
}
```

**Contoh mengosongkan catatan (PATCH `/pelanggan/1`)**

```json
{
    "catatan": null
}
```

| Endpoint | Status sukses | Pesan sukses | Error yang didukung |
|---|---|---|---|
| `GET /pelanggan` | 200 | `Data pelanggan berhasil ditampilkan.` | - |
| `POST /pelanggan` | 201 | `Pelanggan berhasil ditambahkan.` | 422 |
| `GET /pelanggan/{id}` | 200 | (tanpa `message`) | 404 |
| `PUT/PATCH /pelanggan/{id}` | 200 | `Pelanggan berhasil diperbarui.` | 404, 422 |
| `DELETE /pelanggan/{id}` | 200 | `Pelanggan berhasil dihapus.` | 404, 409 |

Pesan 409: `Pelanggan tidak dapat dihapus karena sudah digunakan dalam transaksi. Nonaktifkan pelanggan sebagai gantinya.`

---

## 4. Pembelian dan Batch Stok

Seluruh endpoint memerlukan Bearer Token.

### 4.1 Aturan Bisnis Pembelian

- Satu transaksi pembelian menghasilkan **satu batch stok**.
- `Total Modal = (jumlah x harga_beli_per_dus) + biaya_bongkar + biaya_bahan_bakar`.
- `HPP per Dus = Total Modal / jumlah` (dibulatkan 4 desimal). `total_modal` dibulatkan 2 desimal.
- `biaya_bongkar` dan `biaya_bahan_bakar` yang kosong (tidak dikirim atau `null`) dinormalisasi menjadi `0`.
- Nomor pembelian: `PB-YYYYMM-0001`. `YYYYMM` diambil dari `tanggal` transaksi dan urutannya di-reset per periode bulan.
- Kode batch: `B001`, `B002`, dan seterusnya. Urutannya **global** (tidak di-reset per bulan).
- Pembuatan pembelian dan batch dilakukan dalam satu database transaction (atomik). Jika gagal, seluruh perubahan dibatalkan.
- Supplier dan barang harus berstatus `Aktif`.
- Batch baru dibuat dengan `qty_awal = jumlah` dan `sisa = jumlah`.

### 4.2 GET `/pembelian/form-data`

Mengambil supplier dan barang berstatus Aktif untuk mengisi formulir pembelian. Supplier diurutkan menurut nama (A-Z), barang menurut nama (A-Z).

**Response 200**

```json
{
    "success": true,
    "message": "Data form pembelian berhasil ditampilkan.",
    "data": {
        "supplier": [
            {
                "id_supplier": 1,
                "nama_supplier": "PT Sumber Makmur Jaya",
                "no_hp": "082222222222"
            }
        ],
        "barang": [
            {
                "id_barang": 2,
                "nama_barang": "Minyakita",
                "satuan": "dus",
                "isi_per_dus": 12
            }
        ]
    }
}
```

### 4.3 GET `/pembelian`

Daftar seluruh pembelian (ID menurun, tanpa pagination) beserta relasi `supplier`, `barang`, dan `batch_stok`.

> Nama key relasi pada JSON mengikuti konvensi serialisasi Laravel (snake_case dari nama relasi `batchStok`, yaitu `batch_stok`). Hal ini **BELUM DIVERIFIKASI** terhadap model. Cek hasil response sebenarnya sebelum memakai key ini di frontend. Apakah `batch_stok` berbentuk objek tunggal atau array juga bergantung pada definisi relasi pada model (**BELUM DIVERIFIKASI**).

**Response 200**

```json
{
    "success": true,
    "message": "Data pembelian berhasil ditampilkan.",
    "data": [
        {
            "id_pembelian": 1,
            "no_pembelian": "PB-202612-0001",
            "tanggal": "2026-12-16",
            "id_supplier": 1,
            "id_barang": 2,
            "jumlah": 10,
            "harga_beli_per_dus": 150000,
            "biaya_bongkar": 20000,
            "biaya_bahan_bakar": 10000,
            "total_modal": 1530000,
            "hpp_per_dus": 153000,
            "supplier": { "id_supplier": 1, "nama_supplier": "PT Sumber Makmur Jaya" },
            "barang": { "id_barang": 2, "nama_barang": "Minyakita" },
            "batch_stok": { "id_batch": 1, "kode_batch": "B001", "qty_awal": 10, "sisa": 10 }
        }
    ]
}
```

Objek `supplier`, `barang`, dan `batch_stok` pada contoh dipersingkat; response sebenarnya memuat seluruh kolom relasi tersebut.

### 4.4 POST `/pembelian`

Menyimpan pembelian dan membuat batch stok.

**Request Body**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| `tanggal` | string (tanggal) | Ya | `required`, `date` (contoh `2026-12-16`) |
| `id_supplier` | integer | Ya | `required`, `integer`, `exists:supplier,id_supplier`; status harus `Aktif` |
| `id_barang` | integer | Ya | `required`, `integer`, `exists:barang,id_barang`; status harus `Aktif` |
| `jumlah` | integer | Ya | `required`, `integer`, `min:1` (dalam dus) |
| `harga_beli_per_dus` | number | Ya | `required`, `numeric`, `gt:0` |
| `biaya_bongkar` | number / null | Tidak | `nullable`, `numeric`, `min:0`; kosong menjadi 0 |
| `biaya_bahan_bakar` | number / null | Tidak | `nullable`, `numeric`, `min:0`; kosong menjadi 0 |

```json
{
    "tanggal": "2026-12-16",
    "id_supplier": 1,
    "id_barang": 2,
    "jumlah": 10,
    "harga_beli_per_dus": 150000,
    "biaya_bongkar": 20000,
    "biaya_bahan_bakar": 10000
}
```

**Response 201**

Perhitungan contoh: (10 x 150.000) + 20.000 + 10.000 = 1.530.000; HPP per dus = 153.000.

```json
{
    "success": true,
    "message": "Pembelian berhasil disimpan dan batch stok berhasil dibuat.",
    "data": {
        "pembelian": {
            "id_pembelian": 1,
            "no_pembelian": "PB-202612-0001",
            "tanggal": "2026-12-16",
            "id_supplier": 1,
            "id_barang": 2,
            "jumlah": 10,
            "harga_beli_per_dus": 150000,
            "biaya_bongkar": 20000,
            "biaya_bahan_bakar": 10000,
            "total_modal": 1530000,
            "hpp_per_dus": 153000
        },
        "batch": {
            "id_batch": 1,
            "kode_batch": "B001",
            "id_pembelian": 1,
            "id_supplier": 1,
            "id_barang": 2,
            "tanggal": "2026-12-16",
            "qty_awal": 10,
            "hpp_per_dus": 153000,
            "sisa": 10
        }
    }
}
```

**Response error**

| Status | Kondisi | Body |
|---|---|---|
| 422 | Validasi gagal | `{"success": false, "message": "Validasi gagal.", "errors": {...}}` |
| 422 | Supplier atau barang nonaktif | `{"success": false, "message": "Supplier atau barang belum tersedia atau berstatus nonaktif."}` (tanpa field `errors`) |
| 500 | Kegagalan saat menyimpan; seluruh proses dibatalkan | `{"success": false, "message": "Pembelian gagal disimpan. Seluruh proses telah dibatalkan."}` |

### 4.5 GET `/pembelian/{id}`

Detail satu pembelian beserta `supplier`, `barang`, dan `batch_stok`.

**Response 200** memiliki struktur sama dengan satu elemen pada [4.3](#43-get-pembelian), dengan `message` = `Detail pembelian berhasil ditampilkan.` dan `data` berupa objek tunggal.

**Error:** 404 bila ID tidak ada.

---

## 5. Penjualan dan FIFO

Seluruh endpoint memerlukan Bearer Token.

### 5.1 Aturan Bisnis Penjualan

- Minimal pembelian oleh pelanggan 1 dus (`jumlah` integer `min:1`). Tidak ada penjualan satuan pcs.
- Metode pembayaran hanya `Cash` atau `Transfer` (case-sensitive). Pembayaran harus lunas: API tidak memiliki field nominal bayar maupun status piutang.
- Harga rekomendasi = HPP per dus batch tertua yang masih memiliki stok + Rp5.000. Harga dapat diubah pemilik sebelum disimpan.
- Harga jual tidak boleh menghasilkan laba negatif (`laba < 0` ditolak). Laba nol diperbolehkan.
- `Total HPP` = jumlah `subtotal_hpp` seluruh batch yang dipakai. `Omzet = jumlah x harga_jual_per_dus`. `Laba = Omzet - Total HPP`.
- Nomor nota: `NT-YYYYMM-0001`; `YYYYMM` dari `tanggal` transaksi, urutan di-reset per bulan.
- Pelanggan dan barang harus berstatus `Aktif`.
- Penyimpanan penjualan, pengurangan stok batch, dan pencatatan rincian FIFO dilakukan dalam satu database transaction dengan row lock. Jika gagal, seluruh perubahan di-rollback sehingga stok kembali.
- **HPP dan laba tidak ditampilkan pada nota pelanggan.** API tetap mengembalikan `total_hpp`, `laba`, dan `hpp_batch_snapshot` pada response penjualan (untuk pemilik). Frontend wajib **tidak merender** field tersebut pada nota/cetakan untuk pelanggan.
- Tidak ada endpoint khusus nota. Nomor nota tersedia pada field `no_nota` di response penjualan, dan cetak/ekspor dilakukan oleh fungsi generik pada aplikasi (frontend). **BELUM DIVERIFIKASI** apakah ada endpoint cetak/ekspor di backend; tidak ada pada controller yang diaudit.

### 5.2 Mekanisme FIFO

1. Batch yang masih memiliki stok (`sisa > 0`) untuk barang tersebut diurutkan berdasarkan `tanggal` paling lama, lalu `id_batch` paling kecil.
2. Stok diambil dari batch tertua terlebih dahulu.
3. Jika sisa batch tidak mencukupi, kekurangan diambil dari batch berikutnya (satu penjualan dapat memakai beberapa batch).
4. Setiap pengambilan disimpan pada tabel `penjualan_batch` dengan kolom: `id_penjualan`, `id_batch`, `qty_diambil`, `hpp_batch_snapshot`, `subtotal_hpp`.
5. `hpp_batch_snapshot` menyimpan HPP batch saat transaksi agar histori HPP tetap terjaga. `subtotal_hpp = qty_diambil x hpp_batch_snapshot` (dibulatkan 2 desimal).
6. Total stok barang = `SUM(batch_stok.sisa)`.

### 5.3 GET `/penjualan/form-data`

Mengambil pelanggan aktif (urut `nama_toko` A-Z) dan barang aktif (urut `nama_barang` A-Z) lengkap dengan info stok dan harga rekomendasi per barang.

Field tambahan pada setiap barang:

| Field | Tipe | Keterangan |
|---|---|---|
| `total_stok` | integer | `SUM(sisa)` seluruh batch barang tersebut (0 bila belum ada) |
| `hpp_batch_tertua` | number / null | HPP batch tertua yang `sisa > 0`; `null` bila tidak ada stok |
| `harga_rekomendasi` | number / null | `hpp_batch_tertua + 5000`; `null` bila tidak ada stok |

**Response 200**

```json
{
    "success": true,
    "message": "Data form penjualan berhasil ditampilkan.",
    "data": {
        "pelanggan": [
            {
                "id_pelanggan": 1,
                "nama_toko": "Toko Berkah Jaya Utama",
                "nama_pemilik": "Andi Saputra",
                "no_hp": "082222222222"
            }
        ],
        "barang": [
            {
                "id_barang": 2,
                "nama_barang": "Minyakita",
                "satuan": "dus",
                "isi_per_dus": 12,
                "total_stok": 10,
                "hpp_batch_tertua": 153000,
                "harga_rekomendasi": 158000
            }
        ]
    }
}
```

### 5.4 GET `/penjualan/rekomendasi-harga`

Menghitung harga rekomendasi untuk satu barang.

**Query Parameter**

| Parameter | Tipe | Wajib | Validasi |
|---|---|---|---|
| `id_barang` | integer | Ya | `required`, `integer`, `exists:barang,id_barang` |

Contoh: `/penjualan/rekomendasi-harga?id_barang=2`

**Response 200**

```json
{
    "success": true,
    "message": "Harga rekomendasi berhasil dihitung.",
    "data": {
        "id_barang": 2,
        "nama_barang": "Minyakita",
        "kode_batch": "B001",
        "hpp_batch_tertua": 153000,
        "margin": 5000,
        "harga_rekomendasi": 158000,
        "sisa_batch_tertua": 10
    }
}
```

**Response error**

| Status | Kondisi | Body |
|---|---|---|
| 422 | `id_barang` kosong/tidak valid/tidak ada | `{"success": false, "message": "Data tidak valid.", "errors": {...}}` |
| 422 | Barang nonaktif | `{"success": false, "message": "Barang tidak aktif atau tidak tersedia."}` |
| 422 | Tidak ada batch dengan stok | `{"success": false, "message": "Stok barang tidak tersedia."}` |

### 5.5 GET `/penjualan`

Daftar seluruh penjualan (ID menurun, tanpa pagination) beserta relasi `pelanggan`, `barang`, dan `penjualanBatch.batchStok` (rincian batch FIFO).

> Key JSON relasi (`pelanggan`, `barang`, `penjualan_batch` dengan `batch_stok` di dalamnya) mengikuti konvensi snake_case Laravel dan **BELUM DIVERIFIKASI** terhadap model. Cek response sebenarnya.

**Response 200**

```json
{
    "success": true,
    "message": "Data penjualan berhasil ditampilkan.",
    "data": [
        {
            "id_penjualan": 1,
            "no_nota": "NT-202612-0001",
            "tanggal": "2026-12-16",
            "id_pelanggan": 1,
            "id_barang": 2,
            "jumlah": 2,
            "harga_jual_per_dus": 158000,
            "metode_pembayaran": "Cash",
            "total_hpp": 306000,
            "omzet": 316000,
            "laba": 10000,
            "pelanggan": { "id_pelanggan": 1, "nama_toko": "Toko Berkah Jaya Utama" },
            "barang": { "id_barang": 2, "nama_barang": "Minyakita" },
            "penjualan_batch": [
                {
                    "id_penjualan": 1,
                    "id_batch": 1,
                    "qty_diambil": 2,
                    "hpp_batch_snapshot": 153000,
                    "subtotal_hpp": 306000,
                    "batch_stok": { "id_batch": 1, "kode_batch": "B001", "sisa": 8 }
                }
            ]
        }
    ]
}
```

Objek relasi pada contoh dipersingkat; response sebenarnya memuat seluruh kolom relasi.

### 5.6 POST `/penjualan`

Menyimpan penjualan, mengalokasikan stok dengan FIFO, dan mengurangi `sisa` batch.

**Request Body**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| `tanggal` | string (tanggal) | Ya | `required`, `date` |
| `id_pelanggan` | integer | Ya | `required`, `integer`, `exists:pelanggan,id_pelanggan`; harus `Aktif` |
| `id_barang` | integer | Ya | `required`, `integer`, `exists:barang,id_barang`; harus `Aktif` |
| `jumlah` | integer | Ya | `required`, `integer`, `min:1` (dalam dus) |
| `harga_jual_per_dus` | number | Ya | `required`, `numeric`, `gt:0`; tidak boleh menghasilkan laba negatif |
| `metode_pembayaran` | string | Ya | `required`, `in:Cash,Transfer` |

```json
{
    "tanggal": "2026-12-16",
    "id_pelanggan": 1,
    "id_barang": 2,
    "jumlah": 2,
    "harga_jual_per_dus": 158000,
    "metode_pembayaran": "Cash"
}
```

**Response 201** - `data` hanya berisi key `penjualan` (dengan relasi `pelanggan`, `barang`, `penjualanBatch.batchStok`). Strukturnya sama dengan satu elemen pada [5.5](#55-get-penjualan).

```json
{
    "success": true,
    "message": "Penjualan berhasil disimpan dan stok FIFO berhasil diperbarui.",
    "data": {
        "penjualan": {
            "id_penjualan": 1,
            "no_nota": "NT-202612-0001",
            "tanggal": "2026-12-16",
            "id_pelanggan": 1,
            "id_barang": 2,
            "jumlah": 2,
            "harga_jual_per_dus": 158000,
            "metode_pembayaran": "Cash",
            "total_hpp": 306000,
            "omzet": 316000,
            "laba": 10000,
            "pelanggan": { "id_pelanggan": 1, "nama_toko": "Toko Berkah Jaya Utama" },
            "barang": { "id_barang": 2, "nama_barang": "Minyakita" },
            "penjualan_batch": [
                {
                    "id_penjualan": 1,
                    "id_batch": 1,
                    "qty_diambil": 2,
                    "hpp_batch_snapshot": 153000,
                    "subtotal_hpp": 306000,
                    "batch_stok": { "id_batch": 1, "kode_batch": "B001", "sisa": 8 }
                }
            ]
        }
    }
}
```

**Response error**

Penjualan memakai `ValidationException` untuk aturan bisnis, sehingga error 422 dari dalam transaction berformat **bawaan Laravel** (`message` + `errors`, **tanpa** `success`). Hanya validasi awal yang berformat `success: false`.

| Status | Kondisi | Body |
|---|---|---|
| 422 | Validasi input awal gagal | `{"success": false, "message": "Data penjualan tidak valid.", "errors": {...}}` |
| 422 | Pelanggan nonaktif | `errors.id_pelanggan = ["Pelanggan tidak aktif atau tidak tersedia."]` |
| 422 | Barang nonaktif | `errors.id_barang = ["Barang tidak aktif atau tidak tersedia."]` |
| 422 | Stok tidak cukup | `errors.jumlah = ["Stok tersedia: {n} dus."]` dengan awalan `Stok tidak mencukupi.` (lengkap: `Stok tidak mencukupi. Stok tersedia: 8 dus.`) |
| 422 | Laba negatif | `errors.harga_jual_per_dus = ["Harga jual tidak boleh menghasilkan kerugian. Total HPP transaksi: Rp306.000,00."]` |
| 500 | Kegagalan lain; tidak ada perubahan tersimpan | `{"success": false, "message": "Terjadi kesalahan saat menyimpan penjualan. Tidak ada perubahan transaksi yang disimpan."}` |

Contoh 422 dari aturan bisnis (format bawaan Laravel):

```json
{
    "message": "Stok tidak mencukupi. Stok tersedia: 8 dus.",
    "errors": {
        "jumlah": [
            "Stok tidak mencukupi. Stok tersedia: 8 dus."
        ]
    }
}
```

> Teks `message` tingkat atas pada format bawaan Laravel dibentuk otomatis dari pesan error pertama (dan akan ditambah `(and N more errors)` bila ada banyak). Frontend sebaiknya membaca `errors` per field, bukan `message`.

### 5.7 GET `/penjualan/{id}`

Detail satu transaksi penjualan beserta `pelanggan`, `barang`, dan rincian batch FIFO (`penjualanBatch.batchStok`).

**Response 200** memiliki struktur sama dengan elemen pada [5.5](#55-get-penjualan), dengan `message` = `Detail penjualan berhasil ditampilkan.` dan `data` berupa objek tunggal (bukan dibungkus `penjualan`).

**Error:** 404 bila ID tidak ada.

---

## 6. Dashboard

### 6.1 GET `/dashboard`

| Item | Nilai |
|---|---|
| Method | `GET` |
| URI | `/dashboard` |
| Authentication | Diperlukan |
| Parameter | Tidak ada |
| Fungsi | Ringkasan aktivitas hari ini berdasarkan tanggal server (timezone aplikasi). |

**Isi `ringkasan`**

| Field | Tipe | Sumber |
|---|---|---|
| `omzet_hari_ini` | float | SUM `omzet` penjualan hari ini |
| `laba_hari_ini` | float | SUM `omzet` dikurangi SUM `total_hpp` penjualan hari ini |
| `jumlah_penjualan_hari_ini` | integer | Jumlah transaksi penjualan hari ini |
| `total_stok_saat_ini` | integer | `SUM(batch_stok.sisa)` seluruh batch (semua barang) |

`transaksi_terbaru`: maksimal 5 penjualan terbaru (urut `tanggal` menurun, lalu `id_penjualan` menurun), **tidak terbatas pada hari ini**, dengan relasi `pelanggan` dan `barang`. Tiap item memuat kolom penjualan termasuk `total_hpp` dan `laba` (lihat catatan nota pada 5.1).

Bila belum ada transaksi hari ini, `message` berubah menjadi `Belum ada transaksi hari ini.` dan status tetap 200.

**Response 200**

```json
{
    "success": true,
    "message": "Ringkasan dashboard berhasil ditampilkan.",
    "data": {
        "tanggal": "2026-12-16",
        "ringkasan": {
            "omzet_hari_ini": 2116000,
            "laba_hari_ini": 286000,
            "jumlah_penjualan_hari_ini": 2,
            "total_stok_saat_ini": 9
        },
        "transaksi_terbaru": [
            {
                "id_penjualan": 1,
                "no_nota": "NT-202612-0001",
                "tanggal": "2026-12-16",
                "jumlah": 2,
                "harga_jual_per_dus": 158000,
                "metode_pembayaran": "Cash",
                "omzet": 316000,
                "laba": 10000,
                "pelanggan": { "id_pelanggan": 1, "nama_toko": "Toko Berkah Jaya Utama" },
                "barang": { "id_barang": 2, "nama_barang": "Minyakita" }
            }
        ]
    }
}
```

Contoh `transaksi_terbaru` dipersingkat; response sebenarnya memuat seluruh kolom penjualan dan relasinya. Error yang didukung kode controller: tidak ada selain error autentikasi.

---

## 7. Keuangan

### 7.1 GET `/keuangan`

| Item | Nilai |
|---|---|
| Method | `GET` |
| URI | `/keuangan` |
| Authentication | Diperlukan |
| Fungsi | Ringkasan omzet, laba, uang masuk, dan nilai stok. |

**Query Parameter**

| Parameter | Tipe | Wajib | Validasi |
|---|---|---|---|
| `periode` | string | Tidak (default `bulan`) | `in:hari,minggu,bulan,custom` |
| `tanggal_awal` | date | Wajib bila `periode=custom` | `required_if:periode,custom`, `date` |
| `tanggal_akhir` | date | Wajib bila `periode=custom` | `required_if:periode,custom`, `date`; tidak boleh lebih awal dari `tanggal_awal` |

Rentang tanggal:

| Periode | Rentang |
|---|---|
| `hari` | Hari ini |
| `minggu` | Awal sampai akhir minggu berjalan (hari awal minggu mengikuti pengaturan Carbon; **BELUM DIVERIFIKASI**) |
| `bulan` | Tanggal 1 sampai akhir bulan berjalan |
| `custom` | `tanggal_awal` sampai `tanggal_akhir` (inklusif) |

Parameter `tanggal_awal`/`tanggal_akhir` diabaikan untuk periode selain `custom`.

Contoh:

```text
/keuangan?periode=hari
/keuangan?periode=minggu
/keuangan?periode=bulan
/keuangan?periode=custom&tanggal_awal=2026-12-01&tanggal_akhir=2026-12-31
```

**Perhitungan**

```text
Laba        = Omzet - Total HPP (penjualan dalam periode)
Uang Masuk  = Omzet (seluruh penjualan wajib lunas)
Nilai Stok  = SUM(sisa x hpp_per_dus) seluruh batch
```

- `uang_masuk` dihitung sama dengan `omzet` karena seluruh transaksi wajib dibayar lunas; tidak ada tabel/field pembayaran terpisah pada controller.
- `nilai_stok` selalu posisi stok **saat ini** dan **tidak mengikuti filter periode**.

**Response 200**

```json
{
    "success": true,
    "message": "Ringkasan keuangan berhasil ditampilkan.",
    "data": {
        "periode": {
            "jenis": "custom",
            "tanggal_awal": "2026-12-01",
            "tanggal_akhir": "2026-12-31"
        },
        "ringkasan": {
            "omzet": 2116000,
            "laba": 286000,
            "uang_masuk": 2116000,
            "nilai_stok": 1377000
        }
    }
}
```

**Response error**

| Status | Kondisi | Body |
|---|---|---|
| 422 | `periode` tidak valid atau tanggal custom kosong/tidak valid | `{"success": false, "message": "Data periode tidak valid.", "errors": {...}}` |
| 422 | `tanggal_akhir` lebih awal dari `tanggal_awal` | `{"success": false, "message": "Periode tidak valid.", "errors": {"tanggal_akhir": ["Tanggal akhir tidak boleh lebih awal daripada tanggal awal."]}}` |

---

## 8. Laporan

### 8.1 GET `/laporan`

| Item | Nilai |
|---|---|
| Method | `GET` |
| URI | `/laporan` |
| Authentication | Diperlukan |
| Fungsi | Laporan penjualan, pembelian, stok, atau laba. |

**Query Parameter**

| Parameter | Tipe | Wajib | Validasi |
|---|---|---|---|
| `jenis` | string | Ya | `required`, `in:penjualan,pembelian,stok,laba` |
| `tanggal_awal` | date | Wajib kecuali `jenis=stok` | `required_unless:jenis,stok`, `date` |
| `tanggal_akhir` | date | Wajib kecuali `jenis=stok` | `required_unless:jenis,stok`, `date`; tidak boleh lebih awal dari `tanggal_awal` |

Contoh:

```text
/laporan?jenis=penjualan&tanggal_awal=2026-12-01&tanggal_akhir=2026-12-31
/laporan?jenis=pembelian&tanggal_awal=2026-12-01&tanggal_akhir=2026-12-31
/laporan?jenis=stok
/laporan?jenis=laba&tanggal_awal=2026-12-01&tanggal_akhir=2026-12-31
```

### 8.2 Jenis Laporan

| Jenis | Mengikuti periode | `ringkasan` | `detail` (relasi dimuat) |
|---|---|---|---|
| `penjualan` | Ya | `jumlah_transaksi`, `total_omzet`, `total_hpp`, `total_laba` | Penjualan (`pelanggan`, `barang`), urut `tanggal` lalu `id_penjualan` naik |
| `pembelian` | Ya | `jumlah_transaksi`, `total_pembelian` (SUM `total_modal`), `total_barang_dus` (SUM `jumlah`) | Pembelian (`supplier`, `barang`), urut `tanggal` lalu `id_pembelian` naik |
| `stok` | Tidak (posisi terkini) | `total_stok_dus`, `nilai_stok` | Seluruh batch (`barang`, `supplier`), urut `tanggal` lalu `id_batch` naik |
| `laba` | Ya | `total_omzet`, `total_hpp`, `total_laba` | Penjualan (`pelanggan`, `barang`), urut `tanggal` lalu `id_penjualan` naik |

Ketentuan:

- Laporan `stok` menampilkan **seluruh batch**, termasuk yang `sisa = 0`. `total_stok_dus = SUM(sisa)`, `nilai_stok = SUM(sisa x hpp_per_dus)`. Parameter tanggal diabaikan.
- Bila tidak ada data, status tetap **200** dengan `success: true`, `message` = `Data laporan tidak ditemukan.`, dan `detail` berupa array kosong. Frontend perlu memeriksa `detail.length`, bukan mengandalkan status HTTP.
- Tidak ada endpoint cetak/ekspor pada controller. Cetak dan ekspor dilakukan oleh fungsi generik pada aplikasi, memakai data dari response ini.

**Response 200 - contoh `jenis=penjualan`**

```json
{
    "success": true,
    "message": "Laporan berhasil ditampilkan.",
    "data": {
        "jenis": "penjualan",
        "periode": {
            "tanggal_awal": "2026-12-01",
            "tanggal_akhir": "2026-12-31"
        },
        "ringkasan": {
            "jumlah_transaksi": 1,
            "total_omzet": 316000,
            "total_hpp": 306000,
            "total_laba": 10000
        },
        "detail": [
            {
                "id_penjualan": 1,
                "no_nota": "NT-202612-0001",
                "tanggal": "2026-12-16",
                "jumlah": 2,
                "omzet": 316000,
                "total_hpp": 306000,
                "laba": 10000,
                "pelanggan": { "id_pelanggan": 1, "nama_toko": "Toko Berkah Jaya Utama" },
                "barang": { "id_barang": 2, "nama_barang": "Minyakita" }
            }
        ]
    }
}
```

**Response 200 - contoh `jenis=stok`** (tidak ada key `periode`)

```json
{
    "success": true,
    "message": "Laporan stok berhasil ditampilkan.",
    "data": {
        "jenis": "stok",
        "ringkasan": {
            "total_stok_dus": 8,
            "nilai_stok": 1224000
        },
        "detail": [
            {
                "id_batch": 1,
                "kode_batch": "B001",
                "tanggal": "2026-12-16",
                "qty_awal": 10,
                "hpp_per_dus": 153000,
                "sisa": 8,
                "barang": { "id_barang": 2, "nama_barang": "Minyakita" },
                "supplier": { "id_supplier": 1, "nama_supplier": "PT Sumber Makmur Jaya" }
            }
        ]
    }
}
```

Bentuk `ringkasan` untuk `pembelian` dan `laba` mengikuti tabel 8.2. `detail` pada contoh dipersingkat.

**Response error**

| Status | Kondisi | Body |
|---|---|---|
| 422 | Parameter tidak valid | `{"success": false, "message": "Parameter laporan tidak valid.", "errors": {...}}` |
| 422 | `tanggal_akhir` lebih awal dari `tanggal_awal` | `{"success": false, "message": "Periode tidak valid.", "errors": {"tanggal_akhir": ["Tanggal akhir tidak boleh lebih awal daripada tanggal awal."]}}` |

---

## 9. Pengaturan

Seluruh endpoint memerlukan Bearer Token. Informasi toko disimpan sebagai **satu record** dengan `id_pengaturan = 1`. Pengaturan nota hanya berupa `footer_nota` (opsional).

### 9.1 GET `/pengaturan`

Menampilkan informasi toko dan akun pemilik.

**Response 200**

```json
{
    "success": true,
    "message": "Pengaturan berhasil ditampilkan.",
    "data": {
        "informasi_toko": {
            "id_pengaturan": 1,
            "nama_toko": "Toko Putra Sentosa",
            "alamat": "Pekanbaru, Riau",
            "no_hp": "081234567890",
            "footer_nota": "Terima kasih telah berbelanja."
        },
        "akun_pemilik": {
            "id_akun": 1,
            "username": "USERNAME_AKUN"
        }
    }
}
```

Jika record `id_pengaturan = 1` tidak ada, `informasi_toko` bernilai `null` (status tetap 200).

### 9.2 PUT `/pengaturan/toko`

Mengubah informasi toko dan footer nota.

**Request Body**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| `nama_toko` | string | Ya | `required`, `string`, `max:100` |
| `alamat` | string | Ya | `required`, `string`, `max:255` |
| `no_hp` | string | Ya | `required`, `string`, `max:20` |
| `footer_nota` | string / null | Tidak | `nullable`, `string`, `max:255` |

> **Perhatian:** endpoint ini bukan update parsial. Controller selalu menulis `footer_nota` dari request. Jika `footer_nota` **tidak dikirim**, nilainya akan **dikosongkan (`null`)**. Kirim ulang `footer_nota` yang ada bila tidak ingin mengubahnya.

```json
{
    "nama_toko": "Toko Putra Sentosa",
    "alamat": "Pekanbaru, Riau",
    "no_hp": "081234567890",
    "footer_nota": "Terima kasih telah berbelanja."
}
```

**Response 200**

```json
{
    "success": true,
    "message": "Informasi toko berhasil diperbarui.",
    "data": {
        "id_pengaturan": 1,
        "nama_toko": "Toko Putra Sentosa",
        "alamat": "Pekanbaru, Riau",
        "no_hp": "081234567890",
        "footer_nota": "Terima kasih telah berbelanja."
    }
}
```

**Response error**

| Status | Kondisi | Body |
|---|---|---|
| 404 | Record pengaturan toko tidak ada | `{"success": false, "message": "Data pengaturan toko tidak ditemukan."}` |
| 422 | Validasi gagal | `{"success": false, "message": "Data pengaturan toko tidak valid.", "errors": {...}}` |

### 9.3 PUT `/pengaturan/password`

Mengubah password akun pemilik.

**Request Body**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| `password_lama` | string | Ya | `required`, `string`; harus cocok dengan password saat ini |
| `password_baru` | string | Ya | `required`, `string`, `min:8`, `confirmed` |
| `password_baru_confirmation` | string | Ya | Harus sama dengan `password_baru` (aturan `confirmed`) |

```json
{
    "password_lama": "PASSWORD_LAMA",
    "password_baru": "PASSWORD_BARU",
    "password_baru_confirmation": "PASSWORD_BARU"
}
```

**Response 200**

```json
{
    "success": true,
    "message": "Password berhasil diperbarui. Silakan login kembali."
}
```

Setelah berhasil, **seluruh token** akun dihapus (termasuk token yang dipakai pada request ini). Request berikutnya dengan token lama akan ditolak (401). Pemilik harus login ulang dengan password baru.

**Response error**

| Status | Kondisi | Body |
|---|---|---|
| 422 | Validasi gagal (kosong, kurang dari 8 karakter, konfirmasi tidak sama) | `{"success": false, "message": "Data password tidak valid.", "errors": {...}}` |
| 422 | Password lama tidak sesuai | `{"success": false, "message": "Password lama tidak sesuai."}` (tanpa `errors`; status 422, bukan 401) |

---

## 10. Standar Response API

### 10.1 Format Sukses

```json
{
    "success": true,
    "message": "Pesan sukses.",
    "data": {}
}
```

- `success` selalu `true`.
- `message` ada pada hampir semua response, **kecuali** `GET /me` dan `GET /{resource}/{id}` pada Barang, Supplier, dan Pelanggan (hanya `success` dan `data`).
- `data` dapat berupa objek atau array. Pada `POST /logout`, `DELETE` master data, dan `PUT /pengaturan/password`, tidak ada field `data`.

### 10.2 Format Error Buatan Controller

```json
{
    "success": false,
    "message": "Pesan error.",
    "errors": {
        "nama_field": ["Pesan validasi."]
    }
}
```

- `errors` hanya ada pada error validasi. Pada error non-validasi (401 login, 409, 404 pengaturan, 500, serta beberapa 422 seperti password lama salah dan supplier/barang nonaktif pada pembelian) hanya ada `success` dan `message`.
- `errors` berbentuk objek: key = nama field, value = array pesan.

### 10.3 Format Error Validasi Bawaan Laravel

Beberapa error **tidak** dibuat oleh controller, melainkan oleh Laravel, dan tidak memiliki key `success`:

- `POST /login` saat `username`/`password` tidak lolos validasi (`$request->validate()`).
- `POST /penjualan` untuk aturan bisnis yang dilempar sebagai `ValidationException` (pelanggan/barang nonaktif, stok tidak cukup, laba negatif).

```json
{
    "message": "The username field is required.",
    "errors": {
        "username": ["The username field is required."]
    }
}
```

Bahasa pesan validasi bawaan bergantung pada konfigurasi locale aplikasi (**BELUM DIVERIFIKASI**; pada contoh di atas diasumsikan bahasa Inggris default Laravel). Pesan pada aturan bisnis penjualan selalu berbahasa Indonesia karena ditulis manual di controller.

### 10.4 Format Error Bawaan Laravel (di luar controller)

Error berikut dihasilkan framework, bukan controller. Format body **BELUM DIVERIFIKASI** karena konfigurasi exception handler tidak diaudit. Pada konfigurasi default Laravel dengan `Accept: application/json`, bentuknya `{"message": "..."}`:

| Kondisi | Status | Contoh body default |
|---|---|---|
| Token tidak ada, salah, atau sudah dicabut | 401 | `{"message": "Unauthenticated."}` |
| ID tidak ditemukan (`findOrFail`) | 404 | `{"message": "No query results for model [App\\Models\\Barang] 999"}` |

Karena itu frontend sebaiknya **bergantung pada status HTTP**, bukan pada isi `message`, untuk 401 dan 404.

---

## 11. HTTP Status Code dan Error Handling

| Status | Arti | Muncul pada |
|---|---|---|
| 200 | Berhasil | Semua GET, PUT/PATCH, DELETE, login, logout, serta update pengaturan |
| 201 | Berhasil membuat data | `POST /barang`, `/supplier`, `/pelanggan`, `/pembelian`, `/penjualan` |
| 401 | Tidak terautentikasi | Login gagal (username/password salah); seluruh endpoint terproteksi bila token tidak ada/tidak valid/sudah dicabut (format bawaan Laravel, lihat 10.4) |
| 403 | Dilarang | **Tidak ada** controller yang mengembalikan 403. **BELUM DIVERIFIKASI** apakah middleware/policy di luar controller dapat menghasilkannya. Frontend boleh menanganinya secara defensif. |
| 404 | Tidak ditemukan | `show`/`update`/`destroy` dengan ID tidak ada (bawaan Laravel); `PUT /pengaturan/toko` bila record pengaturan tidak ada (format controller) |
| 409 | Konflik | `DELETE` barang/supplier/pelanggan yang sudah dipakai transaksi |
| 422 | Data tidak dapat diproses | Validasi input; aturan bisnis (nonaktif, stok kurang, laba negatif, password lama salah, periode tidak valid, stok tidak tersedia pada rekomendasi harga) |
| 500 | Kesalahan server | `POST /pembelian` dan `POST /penjualan` bila transaksi database gagal (seluruh perubahan dibatalkan); error tak terduga lain **BELUM DIVERIFIKASI** |

### 11.1 Ringkasan Pesan Error per Status

| Status | Pesan (controller) |
|---|---|
| 401 | `Username atau password salah.` |
| 404 | `Data pengaturan toko tidak ditemukan.` |
| 409 | `Barang/Supplier/Pelanggan tidak dapat dihapus karena sudah digunakan dalam transaksi. Nonaktifkan ... sebagai gantinya.` |
| 422 | `Validasi gagal.`, `Data penjualan tidak valid.`, `Data tidak valid.`, `Data periode tidak valid.`, `Periode tidak valid.`, `Parameter laporan tidak valid.`, `Data pengaturan toko tidak valid.`, `Data password tidak valid.`, `Password lama tidak sesuai.`, `Supplier atau barang belum tersedia atau berstatus nonaktif.`, `Barang tidak aktif atau tidak tersedia.`, `Stok barang tidak tersedia.` |
| 500 | `Pembelian gagal disimpan. Seluruh proses telah dibatalkan.`, `Terjadi kesalahan saat menyimpan penjualan. Tidak ada perubahan transaksi yang disimpan.` |

---

## 12. Panduan Integrasi Frontend Next.js

Panduan ini hanya memakai `fetch` bawaan dan tidak menambah dependensi.

### 12.1 Konfigurasi Base URL

Simpan Base URL pada environment variable Next.js. Pada lingkungan lokal:

```bash
# .env.local
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api
```

> **BELUM DIVERIFIKASI:** konfigurasi CORS backend (`config/cors.php`). Jika frontend memanggil API langsung dari browser pada origin berbeda (misalnya `http://localhost:3000`), origin tersebut harus diizinkan oleh backend. Jika tidak, panggil API dari sisi server Next.js (Route Handler atau Server Component).

### 12.2 Menyimpan dan Mengirim Bearer Token

- Token dikirim pada header `Authorization: Bearer {token}` di setiap request selain `/login`.
- Jangan menaruh token di URL, log, atau repository.
- Penyimpanan token di `localStorage` mudah dibaca oleh skrip yang disuntikkan (XSS). Pilihan yang lebih aman adalah menyimpan token pada cookie `httpOnly` yang diatur oleh Route Handler Next.js dan memanggil API dari sisi server. Pilih salah satu sesuai kebutuhan proyek. Contoh berikut menerima token sebagai parameter sehingga tidak bergantung pada cara penyimpanan.
- Masa berlaku token **BELUM DIVERIFIKASI** (bergantung pada `config/sanctum.php`; controller tidak menetapkan kedaluwarsa). Selalu siapkan penanganan 401.

### 12.3 Helper `fetch` (TypeScript)

```typescript
// lib/api.ts
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api";

export type ValidationErrors = Record<string, string[]>;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: ValidationErrors,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
  query?: Record<string, string | number | undefined>;
};

export async function apiFetch<T>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { method = "GET", body, token, query } = opts;

  const url = new URL(`${BASE_URL}${path}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
    }
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(url.toString(), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Respons tanpa body JSON (mis. error server non-JSON)
  const json = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      res.status,
      json?.message ?? "Terjadi kesalahan.",
      json?.errors,
    );
  }

  return json as T;
}
```

### 12.4 Tipe Response Umum

```typescript
export type ApiSuccess<T> = {
  success: true;
  message?: string; // tidak ada pada GET /me dan GET /{resource}/{id} master data
  data: T;
};

export type LoginData = {
  akun: { id_akun: number; username: string };
  token: string;
  token_type: "Bearer";
};
```

### 12.5 Contoh Login

```typescript
import { apiFetch, ApiError, ApiSuccess, LoginData } from "@/lib/api";

export async function login(username: string, password: string) {
  try {
    const res = await apiFetch<ApiSuccess<LoginData>>("/login", {
      method: "POST",
      body: { username, password },
    });
    return res.data.token; // simpan sesuai strategi penyimpanan pada 12.2
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      // Pada /login, 401 berarti username/password salah, bukan sesi habis.
      throw new Error(e.message); // "Username atau password salah."
    }
    throw e;
  }
}
```

### 12.6 Contoh Memuat Data dan Membuat Penjualan

```typescript
type FormBarang = {
  id_barang: number;
  nama_barang: string;
  satuan: string;
  isi_per_dus: number;
  total_stok: number;
  hpp_batch_tertua: number | null;
  harga_rekomendasi: number | null;
};

export async function getFormPenjualan(token: string) {
  const res = await apiFetch<
    ApiSuccess<{ pelanggan: unknown[]; barang: FormBarang[] }>
  >("/penjualan/form-data", { token });
  return res.data;
}

export async function createPenjualan(
  token: string,
  payload: {
    tanggal: string; // "YYYY-MM-DD"
    id_pelanggan: number;
    id_barang: number;
    jumlah: number;
    harga_jual_per_dus: number;
    metode_pembayaran: "Cash" | "Transfer";
  },
) {
  const res = await apiFetch<ApiSuccess<{ penjualan: unknown }>>("/penjualan", {
    method: "POST",
    body: payload,
    token,
  });
  return res.data.penjualan;
}
```

### 12.7 Penanganan Error Validasi Laravel (422)

Kedua format 422 (lihat 10.2 dan 10.3) selalu menyertakan `errors` berbentuk `Record<string, string[]>` pada error validasi, sehingga satu fungsi cukup:

```typescript
export function toFieldErrors(e: unknown): Record<string, string> {
  if (e instanceof ApiError && e.status === 422 && e.errors) {
    // Ambil pesan pertama tiap field
    return Object.fromEntries(
      Object.entries(e.errors).map(([field, msgs]) => [field, msgs[0]]),
    );
  }
  return {};
}

// Pemakaian
try {
  await createPenjualan(token, payload);
} catch (e) {
  const fieldErrors = toFieldErrors(e);
  // fieldErrors.jumlah, fieldErrors.harga_jual_per_dus, dst.
  // Jika kosong, tampilkan (e as ApiError).message sebagai pesan umum
  // (mis. "Password lama tidak sesuai." tidak memiliki `errors`).
}
```

Catatan: error 422 tanpa `errors` (password lama salah, supplier/barang nonaktif pada pembelian, barang nonaktif/stok tidak tersedia pada rekomendasi harga) harus ditampilkan dari `message`.

### 12.8 Penanganan Status HTTP

| Status | Tindakan yang disarankan di frontend |
|---|---|
| 401 (endpoint terproteksi) | Hapus token tersimpan, arahkan ke halaman login |
| 401 (`/login`) | Tampilkan "Username atau password salah." Jangan redirect |
| 403 | Tampilkan pesan tidak berwenang (defensif; tidak dihasilkan controller) |
| 404 | Tampilkan "Data tidak ditemukan" |
| 409 | Tampilkan `message` dan tawarkan opsi menonaktifkan data |
| 422 | Tampilkan error per field (12.7) atau `message` bila `errors` tidak ada |
| 500 | Tampilkan pesan umum; pada pembelian/penjualan tidak ada data yang tersimpan sehingga aman untuk mencoba ulang |

```typescript
export function handleGlobalError(e: unknown, onUnauthorized: () => void) {
  if (e instanceof ApiError && e.status === 401) onUnauthorized();
}
```

### 12.9 Token Dicabut Setelah Password Berubah

`PUT /pengaturan/password` menghapus seluruh token akun, termasuk token yang sedang dipakai. Alurnya:

```typescript
export async function changePassword(
  token: string,
  payload: {
    password_lama: string;
    password_baru: string;
    password_baru_confirmation: string;
  },
  onLoggedOut: () => void,
) {
  await apiFetch<{ success: true; message: string }>("/pengaturan/password", {
    method: "PUT",
    body: payload,
    token,
  });
  // Sukses: token lama sudah tidak berlaku. Jangan memanggil endpoint lain dengannya.
  onLoggedOut(); // hapus token tersimpan, arahkan ke /login
}
```

Bila ada request lain yang masih berjalan dengan token lama, request tersebut akan menerima 401 dan sebaiknya ditangani oleh penanganan 401 pada 12.8.

### 12.10 Catatan Integrasi Lain

- Kirim `tanggal` dengan format `YYYY-MM-DD`.
- Kirim angka sebagai number JSON (bukan string berformat seperti `"150.000"`).
- Gunakan `Number(...)` saat menghitung nilai dari field tabel (lihat 1.4).
- Daftar tidak memiliki pagination; lakukan pencarian/filter di sisi klien bila perlu.
- Selalu cek `detail.length` pada `/laporan` untuk kasus data kosong (status tetap 200).
- Jangan tampilkan `total_hpp`, `laba`, dan `hpp_batch_snapshot` pada nota pelanggan.
- Gunakan `harga_rekomendasi` dari `/penjualan/form-data` atau `/penjualan/rekomendasi-harga` sebagai nilai awal input harga jual; pemilik boleh mengubahnya.
- Pada `PUT /pengaturan/toko`, selalu sertakan `footer_nota` agar tidak terhapus.

---

## Lampiran A: Daftar BELUM DIVERIFIKASI

| No | Hal | Alasan |
|---|---|---|
| 1 | Isi `routes/api.php`: daftar 36 route, middleware `auth:sanctum`, urutan route `form-data`/`rekomendasi-harga` sebelum `{id}`, terdaftarnya `PATCH`, rate limiting | File route tidak disertakan |
| 2 | Versi `PelangganController` dengan validasi `catatan` pada `update` | ZIP memuat versi lama (tanpa `catatan`, `alamat` ganda). Dokumen mengikuti versi perbaikan sesuai instruksi |
| 3 | Format error 401 dan 404 bawaan Laravel | Konfigurasi exception handler tidak diaudit |
| 4 | Dapat tidaknya status 403 muncul | Tidak ada di controller; middleware/policy tidak diaudit |
| 5 | Tipe JSON field desimal dari tabel (angka vs string), format `tanggal` dan timestamp pada response | Model/cast tidak diaudit |
| 6 | Nama key relasi pada JSON (`batch_stok`, `penjualan_batch`, dst.) dan bentuk relasi (objek vs array) | Model tidak diaudit |
| 7 | Default `status` pada POST master data bila tidak dikirim | Default kolom database tidak diaudit |
| 8 | Nama kolom primary key dan kolom lain di luar yang ditulis controller (mis. `timestamps`) | Migrasi/model tidak diaudit |
| 9 | Masa berlaku token Sanctum | `config/sanctum.php` tidak diaudit |
| 10 | Konfigurasi CORS | `config/cors.php` tidak diaudit |
| 11 | Hari awal minggu pada periode `minggu` dan timezone aplikasi | Konfigurasi Carbon/`config/app.php` tidak diaudit |
| 12 | Bahasa pesan validasi bawaan Laravel (locale) | `config/app.php` tidak diaudit |
| 13 | Perilaku bila `{id}` bukan angka pada PostgreSQL (mungkin 500 bukan 404) | Tidak dapat dipastikan dari controller |
| 14 | Keberadaan endpoint cetak/ekspor di backend | Tidak ada pada controller yang diaudit |
| 15 | Perilaku error 500 tak terduga di luar blok try/catch pembelian dan penjualan | Tergantung handler exception |
