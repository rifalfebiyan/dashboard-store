# Dashboard Store & POS

Aplikasi dashboard manajemen toko dan kasir (Point of Sale) sederhana dengan katalog produk ala toko furniture/interior.

## Fitur Utama

* **POS / Kasir:** Halaman input belanja dengan pencarian produk, filter kategori, kalkulator pembayaran (Cash, QRIS, Card), kembalian uang, dan cetak struk belanja digital.
* **Grafik Pendapatan:** Grafik visualisasi omset harian menggunakan chart area recharts dengan opsi filter hari menggunakan dropdown browser bawaan.
* **Manajemen Produk & Kategori:** Halaman untuk menambahkan, mengedit, dan menghapus produk serta kategori produk.
* **Manajemen Stok:** Pemantauan status inventori (stok aman, menipis, kosong), form tambah stok (restok), dan penyesuaian stok langsung (edit stok secara absolut).
* **Riwayat Transaksi:** Riwayat belanja di kasir yang otomatis terkelompok berdasarkan ID Transaksi. Transaksi yang dibatalkan akan mengembalikan stok produk yang dibeli.

## Tech Stack

* **Frontend:** Next.js (React, TypeScript, Tailwind CSS, Recharts)
* **Backend:** Node.js (Express.js, mysql2)
* **Database:** MySQL / MariaDB (XAMPP)

## Instalasi dan Konfigurasi

### 1. Database Setup
1. Pastikan server MySQL di **XAMPP Control Panel** sudah aktif.
2. Buat database baru bernama `store_dashboard` (melalui phpMyAdmin di `http://localhost/phpmyadmin` atau CLI):
   ```sql
   CREATE DATABASE store_dashboard;
   ```

### 2. Backend Setup
1. Masuk ke folder backend dan pasang dependensi:
   ```bash
   cd backend
   npm install
   ```
2. Jalankan skrip migrasi untuk membuat tabel database:
   ```bash
   node migrate.js
   ```
3. Lakukan seeding data awal (produk interior & kategori dummy):
   ```bash
   node seed.js
   ```
4. Jalankan server backend (berjalan di port `4000`):
   ```bash
   node app.js
   ```

### 3. Frontend Setup
1. Buka tab terminal baru, masuk ke folder frontend, dan pasang dependensi:
   ```bash
   cd frontend
   npm install
   ```
2. Jalankan server development frontend (berjalan di port `3000`):
   ```bash
   npm run dev
   ```

Aplikasi dapat diakses langsung melalui browser di alamat `http://localhost:3000`.
