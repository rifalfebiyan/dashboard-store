# Dashboard Store & POS

Aplikasi dashboard manajemen toko dan kasir (Point of Sale) sederhana dengan katalog produk ala toko furniture/interior.

## Fitur Utama

* **POS / Kasir:** Halaman input belanja dengan pencarian produk, filter kategori, pilihan pembayaran (Cash, QRIS, Card), kembalian, dan cetak struk.
* **Grafik Pendapatan:** Grafik omset harian dengan filter hari bawaan browser.
* **Manajemen Produk & Kategori:** Fitur tambah, edit, dan hapus produk serta kategori.
* **Manajemen Stok:** Monitor status inventori, form tambah stok (restok), dan edit level stok (absolut).
* **Riwayat Transaksi:** Riwayat transaksi dikelompokkan per ID Transaksi. Tombol batalkan transaksi akan otomatis mengembalikan stok produk terkait.

## Tech Stack

* **Frontend:** Next.js (React, TypeScript, Tailwind CSS, Recharts)
* **Backend:** Node.js (Express.js, mysql2, dotenv)
* **Database:** MySQL / MariaDB (XAMPP)

## Cara Setup

1. **Konfigurasi Database**
   * Pastikan server MySQL di XAMPP sudah aktif.
   * Buat database baru bernama `store_db` (bisa diatur lewat phpMyAdmin).
   
2. **Setup Backend**
   * Salin file `.env.example` di folder `backend` menjadi `.env` dan sesuaikan konfigurasinya (user, password, nama database, dan socket path MySQL jika diperlukan).
   * Jalankan install dependencies di folder `backend`.
   * Jalankan migrasi tabel database dengan perintah `node migrate.js`.
   * Jalankan seeding data awal produk & transaksi dummy dengan perintah `node seed.js`.
   * Jalankan server API dengan perintah `node app.js` (berjalan di port 4000).

3. **Setup Frontend**
   * Jalankan install dependencies di folder `frontend`.
   * Jalankan aplikasi dev server dengan perintah `npm run dev` (berjalan di port 3000).
   * Buka browser di alamat `http://localhost:3000`.
