# FinTrack — Aplikasi Manajemen Keuangan Pribadi

**FinTrack** adalah aplikasi web manajemen keuangan pribadi (*Personal Finance Management*) berbasis **Unified Monorepo** dengan backend **Laravel 13** (REST API + Sanctum) dan frontend **React 18 + Vite + Tailwind CSS v4** yang di-build langsung ke `backend/public/` untuk deployment satu domain.

---

## Ringkasan Evolusi & Fitur yang Telah Dibangun

Dari fondasi awal hingga kondisi siap hosting saat ini, pengembangan FinTrack mencakup modul dan peningkatan berikut:

### 1. Autentikasi, Onboarding, & Keamanan Akun
- **Login & Registrasi Multi-Langkah**: Login via email atau username, serta wizard pendaftaran 3 langkah dengan pengecekan ketersediaan email/username secara real-time (`/api/check-availability`).
- **Pemulihan & Verifikasi Akun**: Alur Lupa Password (`/api/forgot-password`), Reset Password (`/api/reset-password`), verifikasi email bertanda tangan (`/api/email/verify/{id}/{hash}`), kirim ulang tautan verifikasi (`/api/email/verification-notification`), serta banner pengingat di dalam aplikasi.
- **Keamanan & Infrastruktur API**:
  - Autentikasi **Laravel Sanctum** berbasis *Bearer token* dengan masa berlaku token 7 hari (`config/sanctum.php`).
  - Rate limiting per endpoint sensitif pada `routes/api.php`.
  - Middleware `SecurityHeaders` (`backend/app/Http/Middleware/SecurityHeaders.php`) untuk `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, Content Security Policy (CSP), dan HSTS pada koneksi HTTPS.
  - Konfigurasi `trustHosts()` dan `trustProxies()` di `backend/bootstrap/app.php` serta CORS berbasis `FRONTEND_URL` di `backend/config/cors.php`.

### 2. Fitur Inti Pasca-Login
- **Dashboard Analitik (`Dashboard.jsx`)**: Ringkasan saldo total, arus kas pemasukan dan pengeluaran, siklus gajian (*payday cycle*), visualisasi grafik interaktif menggunakan **Recharts**, serta ringkasan status anggaran dan target tabungan.
- **Manajemen Transaksi (`TransactionForm.jsx`, `TransactionTable.jsx`)**: Pencatatan pemasukan, pengeluaran, dan transfer antar-dompet (`POST /api/wallets/transfer`) beserta pencarian, filter tipe, pengurutan tanggal terbaru, paginasi, dan validasi saldo.
- **Multi-Dompet (`Wallets.jsx`)**: Pengelolaan banyak akun (rekening bank, e-wallet, dan uang tunai) lengkap dengan dukungan ikon/logo di `backend/public/logos/` serta pembaruan saldo otomatis.
- **Anggaran & Target Tabungan**: Batas anggaran per kategori dengan pelacakan persentase realisasi, serta pengelolaan target tabungan (*goals*) dan progres pencapaiannya.
- **Laporan Keuangan & Mode Cetak PDF**: Ringkasan laporan periodik dengan tampilan cetak bersih melalui `window.print()` / ekspor PDF peramban.
- **Pengaturan Lengkap (5 Tab)**:
  1. Profil & Akun
  2. Preferensi Finansial (bahasa, negara/wilayah, mata uang, zona waktu, tanggal siklus gajian, alokasi aturan 50/30/20)
  3. Keamanan & Privasi (ubah password, PIN 6-digit ter-hash, Mode Privasi Saldo untuk menyamarkan nominal)
  4. Notifikasi & Peringatan (peringatan kuota anggaran ≥80% dan peringatan saldo kritis di bawah batas aman)
  5. Cadangkan & Pulihkan (ekspor/impor JSON, impor transaksi CSV, Reset Data, serta Hapus Akun permanen)
- **Pusat Bantuan (3 Tab)**: FAQ interaktif, panduan alur kerja sistem, dan Pusat Unduhan dokumen panduan (`.txt` / `.csv`) yang mengikuti bahasa aktif.

### 3. Sinkronisasi Atomik & Resolusi Konflik
- Endpoint `GET /api/state` dan `PUT /api/state` menggunakan mekanisme *optimistic locking* melalui kolom `state_version` pada tabel `users`.
- Apabila terjadi pembaruan paralel dari dua sesi berbeda (`409 Conflict`), aplikasi menampilkan dialog resolusi konflik sehingga pengguna dapat memilih versi data yang dipertahankan.

### 4. Sistem Multi-Bahasa Penuh (11 Bahasa / 16 Wilayah)
- Seluruh antarmuka **Pra-Login** (`frontend/src/i18n/locales/*.json`), **Pasca-Login** (`frontend/src/i18n/appLocales/*.json`), serta dokumen unduhan di Pusat Bantuan mendukung **11 bahasa** lintas **16 kombinasi negara/wilayah** (`frontend/src/i18n/locationOptions.json`):
  - Bahasa Indonesia (`id`) — bawaan
  - English (`en` — US & UK)
  - Bahasa Melayu (`ms` — SG)
  - Deutsch (`de`)
  - Español (`es` — MX, CO, AR, CL, ES)
  - Français (`fr`)
  - Nederlands (`nl`)
  - Português (`pt` — BR)
  - 日本語 (`ja`)
  - 中文 (`zh`)
  - हिन्दी (`hi`)
- Dikelola melalui `I18nContext.jsx` dengan pemuatan chunk bahasa secara *lazy-loading*, sinkronisasi atribut `<html lang>`, pemformatan tanggal sesuai zona waktu/lokal pengguna, serta pemisahan label UI dari *canonical key* database.

### 5. Optimasi Build, Font Lokal, & Audit Kualitas
- Bundling font **Inter** secara lokal menggunakan `@fontsource/inter` sehingga tidak bergantung pada CDN eksternal saat produksi maupun kondisi CSP ketat.
- Konfigurasi Vite di `frontend/vite.config.js` mem-build seluruh aset produksi langsung ke `backend/public/` tanpa peringatan ukuran chunk berlebih.
- Terverifikasi melalui audit Lighthouse (Desktop & Mobile) pada halaman login dengan skor **100** untuk kategori *Accessibility*, *Best Practices*, *SEO*, dan *Agentic Browsing*, serta 0 *console error*.

---

## Tumpukan Teknologi

| Lapisan | Teknologi & Versi (Terverifikasi) |
| :--- | :--- |
| **Backend** | PHP `^8.3`, Laravel `^13.17`, Laravel Sanctum `^4.4` |
| **Frontend** | React `^18.3.1`, Vite `^6.0.5`, Tailwind CSS `^4.0.0` |
| **Visualisasi & UI** | Recharts `^2.15.0`, Lucide React `^0.468.0`, `@fontsource/inter` `^5.3.0` |
| **HTTP Client** | Axios `^1.21.0` |
| **Pengujian** | PHPUnit `^12.5.12` (via `php artisan test`) |
| **Database** | SQLite (bawaan pengembangan lokal) atau MySQL / MariaDB (siap produksi) |

---

## Struktur Proyek & Skema Database

```text
fintrack/
├── backend/
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/Api/
│   │   │   │   ├── AuthController.php
│   │   │   │   ├── BudgetController.php
│   │   │   │   ├── GoalController.php
│   │   │   │   ├── ResetDataController.php
│   │   │   │   ├── StateController.php
│   │   │   │   ├── TransactionController.php
│   │   │   │   └── WalletController.php
│   │   │   ├── Middleware/SecurityHeaders.php
│   │   │   └── Resources/
│   │   │       ├── BudgetResource.php
│   │   │       └── TransactionResource.php
│   │   └── Models/ (User, Wallet, Transaction, Budget, Goal)
│   ├── database/
│   │   ├── migrations/ (11 file migrasi: users, wallets, transactions,
│   │   │                budgets, goals, state_version, personal_access_tokens,
│   │   │                ekspansi pin, preferences, cache, jobs)
│   │   └── seeders/DatabaseSeeder.php
│   ├── public/ (hasil build produksi frontend + logo dompet + robots.txt + llms.txt)
│   ├── routes/
│   │   ├── api.php (36 route REST API)
│   │   └── web.php (SPA catch-all ke public/index.html)
│   └── tests/Feature/FinTrackIntegrationTest.php
├── frontend/
│   └── src/
│       ├── components/ (Sidebar, TransactionForm, TransactionTable)
│       ├── i18n/ (I18nContext.jsx, locationOptions.json, locales/, appLocales/)
│       ├── pages/ (Login, AppPage, Dashboard, Wallets, Transactions, Budgets, Goals, Reports, Help)
│       ├── services/ (api.js, authService.js, stateService.js)
│       └── utils/ (constants.js, helpers.js)
├── dev.js
├── package.json
└── DEPLOY.md
```

---

## Prasyarat Sistem

- **PHP** `>= 8.3` beserta ekstensi standar Laravel (`sqlite3`/`pdo_sqlite`, `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`)
- **Composer**
- **Node.js** & **npm**

---

## Panduan Instalasi & Pengembangan Lokal

### 1. Setup Backend (`backend/`)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
```
> **Catatan:** `DatabaseSeeder.php` sengaja tidak menyertakan akun demo bawaan. Pengguna baru didaftarkan langsung melalui alur registrasi di aplikasi, dan pada mode pengembangan (`npm run dev`) tersedia tombol **Isi Data Contoh Sekarang** di halaman **Pengaturan**.

### 2. Setup Frontend (`frontend/`)
```bash
cd frontend
npm install
```

### 3. Menjalankan Aplikasi
Dari root folder proyek (`package.json`):
```bash
# Mode development (menjalankan backend Laravel & Vite HMR bersamaan via dev.js)
npm run dev

# Build bundle produksi frontend ke backend/public/
npm run build

# Menjalankan server Laravel di http://localhost:8000 (melayani API + aset produksi)
npm run serve
```
Pada mode `npm run dev`, Vite melakukan proxy request `/api` ke `http://127.0.0.1:8000` (`frontend/vite.config.js`).

---

## Ringkasan Endpoint REST API (`backend/routes/api.php`)

Seluruh endpoint berada di bawah prefix `/api` (total 36 route aktif):

- **Publik (dengan rate limiting)**:
  - `POST /api/register`, `POST /api/login`, `GET /api/check-availability`
  - `POST /api/forgot-password`, `POST /api/reset-password`
  - `GET /api/email/verify/{id}/{hash}`
- **Terproteksi (`auth:sanctum`)**:
  - Sesi & Akun: `POST /api/logout`, `GET /api/me`, `PUT /api/profile`, `PUT /api/password`, `PUT /api/pin`, `DELETE /api/pin`, `POST /api/verify-pin`, `PUT /api/preferences`, `DELETE /api/account`, `POST /api/email/verification-notification`
  - Sinkronisasi State & Reset: `GET /api/state`, `PUT /api/state`, `POST /api/reset-data`
  - Resource CRUD (`apiResource`): `/api/wallets`, `/api/transactions`, `/api/budgets`, `/api/goals`

---

## Pengujian & Verifikasi

Jalankan suite pengujian backend dari root proyek atau folder `backend/`:
```bash
npm test
# atau langsung di dalam backend/:
php artisan test
```
Hasil verifikasi terakhir sebelum pembaruan dokumentasi:
- **PHPUnit**: `67 passed` (`411 assertions`).
- **Build Produksi (`npm run build`)**: Sukses (`2103 modules transformed`, output di `backend/public/`, 0 warning).
- **Audit Peramban & Lighthouse**: Skor `100` (*Accessibility*, *Best Practices*, *SEO*, *Agentic Browsing* — `51 passed, 0 failed`) pada Desktop.

---

## Deployment Produksi

Aplikasi siap di-deploy ke shared hosting (cPanel) maupun VPS menggunakan panduan lengkap pada [DEPLOY.md](DEPLOY.md):
1. Jalankan `npm run build` agar `backend/public/` berisi bundle frontend terbaru.
2. Konfigurasikan variabel `.env` produksi (`APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, `FRONTEND_URL`, serta koneksi database & SMTP).
3. Jalankan `php artisan migrate --force` dan `php artisan config:cache`.
