# Dashboard Store & POS

Aplikasi manajemen toko dan terminal kasir (Point of Sale) dengan katalog produk interior/furniture.

## Tech Stack

* **Frontend:** Next.js (TypeScript, Tailwind CSS, Recharts)
* **Backend:** Node.js (Express, mysql2, dotenv)
* **Database:** MySQL (XAMPP)

---

## Panduan Instalasi & Setup

### 1. Database Setup
1. Aktifkan **MySQL** di XAMPP Control Panel.
2. Buat database baru bernama `store_db` via phpMyAdmin (`http://localhost/phpmyadmin`) atau CLI MySQL:
   ```sql
   CREATE DATABASE store_db;
   ```

### 2. Backend Setup
1. Masuk ke direktori backend:
   ```bash
   cd backend
   ```
2. Salin template environment variables:
   ```bash
   cp .env.example .env
   ```
3. Sesuaikan konfigurasi database Anda di dalam file `.env` (misal user, password, port, atau socket path MySQL XAMPP jika di macOS).
4. Install dependensi:
   ```bash
   npm install
   ```
5. Jalankan migrasi tabel database:
   ```bash
   node migrate.js
   ```
6. Jalankan seeder untuk mengisi data dummy awal:
   ```bash
   node seed.js
   ```
7. Jalankan server backend (aktif di port `4000`):
   ```bash
   node app.js
   ```

### 3. Frontend Setup
1. Masuk ke direktori frontend:
   ```bash
   cd frontend
   ```
2. Salin template environment variables:
   ```bash
   cp .env.example .env.local
   ```
3. Buka file `.env.local` dan pastikan `NEXT_PUBLIC_API_URL` mengarah ke URL backend Anda (default: `http://localhost:4000`).
4. Install dependensi:
   ```bash
   npm install
   ```
5. Jalankan development server (aktif di port `3000`):
   ```bash
   npm run dev
   ```

Setelah semua server berjalan, buka browser di alamat `http://localhost:3000`.
