# 🛋️ XIONCO Store Dashboard & POS (Point of Sale)

XIONCO adalah aplikasi Dashboard Manajemen Toko & Terminal Kasir (POS) modern, dinamis, dan premium yang dirancang khusus untuk toko interior rumah dan furniture (seperti IKEA). Sistem ini memadukan visual analytics yang indah dengan sistem transaksi POS kasir yang responsif dan andal.

---

## 🚀 Fitur Utama

- **🖥️ Terminal Kasir (POS) Interaktif:**
  - Desain UI kasir layaknya aplikasi POS modern.
  - Cari produk instan dan filter kategori horizontal secara cepat.
  - Kelola keranjang belanja dengan penyesuaian kuantitas realtime.
  - Kalkulator Pembayaran & Kembalian (Cash, QRIS, Card).
  - Struk Pembelian Sukses (*Digital Receipt*) yang muncul otomatis setelah checkout.
- **📊 Analisis Grafik Pendapatan:**
  - Grafik tren pendapatan interaktif (Area Chart) dengan visualisasi gradient yang dinamis.
  - Rentang waktu filter (Last 7, 14, 30, 60, 90 days) menggunakan select native browser yang andal dan cepat.
- **📦 Manajemen Katalog & Stok Produk:**
  - CRUD Produk dan Kategori Produk dengan layout modern.
  - Riwayat stok realtime dengan indikator visual stok menipis (*Low Stock*) dan habis (*Out of Stock*).
  - Fitur **Restok** (penambahan stok relatif) serta **Edit Level Stok** (overriding stok absolut).
- **🧾 Transaksi Atomik & Pengelompokan ID Transaksi:**
  - Riwayat pembelian di riwayat kasir dikelompokkan secara rapi di bawah satu **ID Transaksi** (Receipt ID) yang unik.
  - Pembatalan transaksi mengembalikan stok semua produk terkait secara atomic (rollbacks otomatis).

---

## 🛠️ Tech Stack

- **Frontend:** Next.js (React, TypeScript, Tailwind CSS, Recharts, Lucide Icons, Shadcn components)
- **Backend:** Node.js, Express.js
- **Database:** MySQL / MariaDB (melalui XAMPP)

---

## 📋 Prasyarat Instalasi

Pastikan Anda telah menginstal software berikut di komputer Anda:
1. **Node.js** (versi 18 ke atas)
2. **NPM** (bawaan dari Node.js)
3. **XAMPP** (untuk menjalankan server database MySQL)
4. **Git** (untuk version control)

---

## ⚙️ Cara Instalasi & Setup

### 1. Jalankan Database MySQL (XAMPP)
1. Buka **XAMPP Control Panel**.
2. Klik tombol **Start** pada modul **MySQL** (dan Apache jika diperlukan).
3. Buat database baru bernama `store_dashboard` melalui phpMyAdmin (`http://localhost/phpmyadmin`) atau terminal MySQL Anda:
   ```sql
   CREATE DATABASE store_dashboard;
   ```

### 2. Setup Backend API
1. Buka folder `backend` di terminal Anda.
2. Instal dependensi Node.js:
   ```bash
   cd backend
   npm install
   ```
3. Lakukan migrasi database untuk membuat tabel yang diperlukan:
   ```bash
   node migrate.js
   ```
4. Isi database dengan data dummy awal furniture/interior (seeding):
   ```bash
   node seed.js
   ```

### 3. Setup Frontend
1. Buka folder `frontend` di terminal Anda.
2. Instal dependensi frontend:
   ```bash
   cd ../frontend
   npm install
   ```

---

## 🏃‍♂️ Cara Menjalankan Aplikasi

Aplikasi berjalan pada dua port terpisah (Backend di port `4000` dan Frontend di port `3000`).

### 1. Jalankan Backend Server
Dari folder `backend`, jalankan perintah:
```bash
node app.js
```
Server backend akan aktif di `http://localhost:4000`.

### 2. Jalankan Frontend Dev Server
Dari folder `frontend`, jalankan perintah:
```bash
npm run dev
```
Aplikasi frontend akan aktif di `http://localhost:3000`. Buka alamat tersebut di browser Anda untuk menggunakan aplikasi.

---

## 📁 Struktur Folder Proyek

```text
dashboard-store/
├── backend/            # Express.js REST API Server
│   ├── app.js          # Entrypoint server backend
│   ├── migrate.js      # Pembuatan tabel database
│   ├── seed.js         # Seeding dummy data (IKEA-style)
│   └── package.json
│
├── frontend/           # Next.js App Router (User Interface)
│   ├── app/            # Halaman utama aplikasi
│   ├── components/     # Komponen UI dan Dashboard Widget
│   ├── lib/            # Fungsi utilitas
│   └── package.json
│
└── README.md           # Panduan penggunaan proyek (Dokumentasi)
```
