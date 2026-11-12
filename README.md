# FinTrack — Personal Finance & Cash Flow Ecosystem

Aplikasi web pengelolaan keuangan pribadi fullstack berbasis **Laravel 13 (REST API & Sanctum)** dan **React 18 (Vite, Tailwind CSS, Recharts)** yang disatukan dalam satu repositori terpadu (monorepo).

---

## 📌 Fitur Utama

- **Autentikasi Aman**: Login berbasis email atau username, registrasi multi-step wizard, dan token Bearer (Laravel Sanctum).
- **Lupa Password Nyata**: Request token reset via email (`/api/forgot-password`) dengan formulir pembaruan kata sandi aman.
- **Sinkronisasi Otomatis (State Sync)**: Debounce auto-sync dari peramban ke basis data server secara atomik (DB Transaction).
- **Dashboard & Analitik**: Saldo kas riil, ringkasan pemasukan/pengeluaran, grafik arus kas, dan komposisi pengeluaran per kategori.
- **Manajemen Transaksi**: Tambah, ubah, hapus, filter kategori, dan pencarian cepat.
- **Multi-Dompet (Wallets)**: Dukungan rekening bank (BCA, Mandiri), e-wallet (GoPay, OVO), dan uang tunai.
- **Anggaran (Budgeting)**: Batasan pengeluaran bulanan per kategori dan persentase realisasi.
- **Target Tabungan (Savings Goals)**: Pemantauan progress tabungan dengan kalkulasi persentase dan nominal sisa.
- **Laporan & Ekspor**: Ringkasan finansial dan ekspor data ke format CSV / JSON.
- **Multi-Bahasa (i18n)**: Dukungan Bahasa Indonesia, English, Español, Deutsch, Français, dan 日本語.

---

## 🏗️ Arsitektur Proyek

```
fintrack/
├── backend/                  # REST API Server (Laravel 13)
│   ├── app/
│   │   ├── Http/Controllers/Api/  # Auth, State, Wallet, Transaction, Budget, Goal
│   │   └── Models/                # User, Wallet, Transaction, Budget, Goal
│   ├── database/
│   │   ├── migrations/            # Skema tabel database
│   │   └── seeders/               # Akun demo & data awal
│   ├── routes/
│   │   ├── api.php                # Endpoint REST API
│   │   └── web.php                # Catch-all route menyajikan React SPA
│   └── public/                    # Root publik web server (HTML + bundle JS/CSS)
│
├── frontend/                 # Client SPA (React 18 + Vite)
│   ├── src/
│   │   ├── components/            # Sidebar, TransactionForm, Table, dsb.
│   │   ├── pages/                 # Login, AppPage, Dashboard, Wallets
│   │   ├── services/              # api.js, authService.js, stateService.js
│   │   └── utils/                 # Formatters, konstanta, helpers
│   ├── package.json
│   └── vite.config.js             # Build target langsung ke ../backend/public
│
├── package.json              # Runner skrip monorepo utama
├── DEPLOY.md                 # Panduan deployment ke cPanel & VPS
└── README.md
```

---

## ⚙️ Prasyarat Sistem

- **PHP**: Versi 8.2 atau lebih baru (ekstensi `pdo_sqlite` / `pdo_mysql`, `zip`, `openssl`, `mbstring` aktif).
- **Composer**: Versi 2.x
- **Node.js**: Versi 18.x atau lebih baru (beserta `npm`)
- **Database**: SQLite (default, zero configuration) atau MySQL (Laragon / XAMPP)

---

## 🚀 Panduan Instalasi Lokal

### 1. Instal Dependensi

```bash
# Di folder root fintrack:
npm install

# Instal dependensi backend (Laravel):
cd backend
composer install
cp .env.example .env
php artisan key:generate
cd ..

# Instal dependensi frontend (React):
cd frontend
npm install
cd ..
```

### 2. Migrasi & Data Demo (Seeder)

```bash
cd backend
php artisan migrate:fresh --seed
cd ..
```

### 3. Jalankan Aplikasi

**Opsi A — Mode Terpadu (Direkomendasikan):**
Frontend di-build ke public backend, dilayani di 1 port:
```bash
npm run build
npm run serve
```
Akses di browser: `http://localhost:8000`

**Opsi B — Mode Development (Hot-Reload Bersamaan):**
```bash
npm run dev
```
- Frontend berjalan di: `http://localhost:5173`
- Backend API berjalan di: `http://localhost:8000` (request `/api` diteruskan via Vite proxy).

---

## 🔑 Kredensial Akun Demo

| Field | Nilai |
|---|---|
| **Email** | `demo@fintrack.local` |
| **Username** | `yogamays` |
| **Password** | `fintrack123` |

---

## 📡 Ringkasan Endpoint REST API

| Method | Endpoint | Deskripsi | Autentikasi |
|---|---|---|---|
| `POST` | `/api/register` | Pendaftaran akun baru | Publik |
| `POST` | `/api/login` | Masuk akun (email/username + password) | Publik |
| `GET` | `/api/check-availability` | Validasi realtime ketersediaan username & email | Publik |
| `POST` | `/api/forgot-password` | Kirim token instruksi reset password | Publik |
| `POST` | `/api/reset-password` | Simpan password baru via token valid | Publik |
| `GET` | `/api/me` | Ambil profil pengguna aktif | Bearer Token |
| `PUT` | `/api/profile` | Perbarui nama, email, nomor HP | Bearer Token |
| `PUT` | `/api/password` | Perbarui kata sandi pengguna | Bearer Token |
| `GET` | `/api/state` | Muat seluruh transaksi, dompet, anggaran, target | Bearer Token |
| `PUT` | `/api/state` | Sinkronisasi atomik seluruh data dari frontend | Bearer Token |
| `POST` | `/api/reset-data` | Reset data pengguna ke kondisi awal default | Bearer Token |
| `POST` | `/api/logout` | Cabut token sesi aktif | Bearer Token |

---

## 🧪 Pengujian (Unit & Feature Test)

Untuk menjalankan seluruh rangkaian pengujian integrasi otomatis:

```bash
cd backend
php artisan test
```

---

## 🌐 Deployment Produksi

Panduan lengkap deployment ke **Shared Hosting (cPanel)** dan **VPS (Nginx/Ubuntu)** dapat dibaca pada file [DEPLOY.md](file:///c:/laragon/www/fintrack/DEPLOY.md).
