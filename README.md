# FinTrack — Aplikasi Manajemen Keuangan Pribadi

**FinTrack** adalah aplikasi web manajemen keuangan pribadi (*Personal Finance Management*) berbasis **Unified Monorepo** dengan backend **Laravel 13** (REST API + Sanctum) dan frontend **React 18 + Vite + Tailwind CSS v4** yang di-build langsung ke `backend/public/` untuk deployment satu domain.

---

## Ringkasan Evolusi & Fitur yang Telah Dibangun

Dari fondasi awal hingga kondisi siap hosting saat ini, pengembangan FinTrack mencakup modul dan peningkatan berikut:

### 1. Autentikasi, Onboarding, & Keamanan Akun
- **Login & Registrasi Multi-Langkah**: Login via email atau username, serta wizard pendaftaran 3 langkah. Keunikan username/email divalidasi server saat submit (`POST /api/register`).
- **Pemulihan Akun**: Alur Lupa Password (`/api/forgot-password`) dan Reset Password (`/api/reset-password`).
- **Keamanan & Infrastruktur API**:
  - Autentikasi **Laravel Sanctum** berbasis *HttpOnly session cookie* + CSRF (`statefulApi()`, `GET /sanctum/csrf-cookie`, `config/sanctum.php`).
  - Rate limiting per endpoint sensitif pada `routes/api.php`.
  - Middleware `SecurityHeaders` (`backend/app/Http/Middleware/SecurityHeaders.php`) untuk `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, Content Security Policy ketat (`script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), dan HSTS pada koneksi HTTPS (termasuk deteksi `APP_URL` HTTPS di produksi).
  - Konfigurasi `statefulApi()` dan `trustHosts()` di `backend/bootstrap/app.php`, `TrustProxies::at(...)` serta `session.secure` otomatis di `backend/app/Providers/AppServiceProvider.php`, serta CORS dengan `supports_credentials => true` berbasis `FRONTEND_URL` di `backend/config/cors.php`.
  - PIN 6-digit ter-hash hanya untuk Mode Privasi dan aksi destruktif (hapus akun, reset data, pulihkan cadangan).

### 2. Fitur Inti Pasca-Login
- **Dashboard Analitik (`Dashboard.jsx`)**: Ringkasan saldo total, arus kas pemasukan dan pengeluaran, siklus gajian (*payday cycle*), visualisasi grafik interaktif menggunakan **Recharts**, serta peringatan anggaran dan saldo rendah.
- **Manajemen Transaksi (`TransactionForm.jsx`, `TransactionTable.jsx`)**: Pencatatan pemasukan, pengeluaran, dan transfer antar-dompet (`POST /api/wallets/transfer`, dicatat sebagai 2 transaksi bertaut `transfer_group_id`) beserta pencarian, filter tipe, dan paginasi.
- **Multi-Dompet (`Wallets.jsx`)**: Pengelolaan banyak akun (rekening bank, e-wallet, dan uang tunai) dengan saldo berjalan dihitung dari saldo awal + transaksi.
- **Anggaran & Target Tabungan**: Batas anggaran per kategori dengan pelacakan persentase realisasi, serta pengelolaan target tabungan (*goals*) dan progres pencapaiannya.
- **Laporan Keuangan & Mode Cetak PDF**: Ringkasan laporan periodik dengan tampilan cetak bersih melalui `window.print()` / ekspor PDF peramban.
- **Pengaturan (4 Tab)**:
  1. Profil & Akun
  2. Preferensi Finansial (bahasa & wilayah, mata uang utama `IDR`/`USD`/`CNY`/`JPY`/`EUR`, siklus gajian, format pemisah ribuan, alokasi 50/30/20, peringatan kuota anggaran ≥80% dan saldo rendah).
  3. Keamanan & Privasi (ubah password, PIN 6-digit, Mode Privasi Saldo)
  4. Cadangkan & Pulihkan (ekspor/impor JSON, impor transaksi CSV, Reset Data, serta Hapus Akun permanen)
- **Pusat Bantuan (2 Tab)**: FAQ interaktif dan panduan alur kerja sistem.

### 3. Sinkronisasi Atomik & Resolusi Konflik
- Endpoint `GET /api/state` dan `PUT /api/state` menggunakan mekanisme *optimistic locking* melalui kolom `state_version` pada tabel `users` (termasuk deteksi ketidakcocokan/lompatan versi).
- Batas payload sinkronisasi: maksimal **5.000 transaksi** dan 500 dompet/anggaran/target (diselaraskan dengan validasi impor JSON/CSV di frontend, serta penolakan duplikat kategori anggaran).
- Aturan validasi transaksi (termasuk nominal minimum sesuai mata uang melalui `MoneyAmount::minPositive()`) dipusatkan di `backend/app/Support/TransactionValidation.php` dan dipakai bersama oleh `StateController` serta `TransactionController`.
- Apabila terjadi pembaruan paralel dari dua sesi berbeda (`409 Conflict`), aplikasi menampilkan dialog resolusi konflik sehingga pengguna dapat memilih versi data yang dipertahankan.

### 4. Multi-Bahasa (7 Bahasa / 7 Wilayah)
- Antarmuka **Pra-Login** (`frontend/src/i18n/locales/*.json`) dan **Pasca-Login** (`frontend/src/i18n/appLocales/*.json`) tersedia dalam:
  - Bahasa Indonesia (`id` — bawaan), English US (`en`), 简体中文 (`zh`), Français (`fr`), Español (`es`), Deutsch (`de`), dan 日本語 (`ja`).
- Dikelola melalui `I18nContext.jsx` dengan pemuatan chunk bahasa secara *lazy-loading*, sinkronisasi atribut `<html lang>`, pemformatan tanggal sesuai zona waktu/lokal pengguna, serta pemisahan label UI dari *canonical key* database.

### 5. Optimasi Build & Font Lokal
- Bundling font **Inter** secara lokal menggunakan `@fontsource/inter` sehingga tidak bergantung pada CDN eksternal saat produksi maupun kondisi CSP ketat.
- Konfigurasi Vite di `frontend/vite.config.js` mem-build seluruh aset produksi langsung ke `backend/public/`.

---

## Tumpukan Teknologi

| Lapisan | Teknologi & Versi (Terverifikasi) |
| :--- | :--- |
| **Backend** | PHP `^8.3`, Laravel `^13.17`, Laravel Sanctum `^4.4` |
| **Frontend** | React `^18.3.1`, Vite `^6.0.5`, Tailwind CSS `^4.0.0` |
| **Visualisasi & UI** | Recharts `^2.15.0`, Lucide React `^0.468.0`, `@fontsource/inter` `^5.3.0` |
| **HTTP Client** | Axios `^1.21.0` |
| **Pengujian** | PHPUnit `^12.5.12` (via `php artisan test`), `node --test` (frontend utils) |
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
│   │   │   ├── Middleware/ (SecurityHeaders, SetApiLocale)
│   │   │   └── Resources/ (BudgetResource, TransactionResource)
│   │   ├── Models/ (User, Wallet, Transaction, Budget, Goal)
│   │   └── Support/ (ApiMessages, MoneyAmount, SecretRateLimiter, TransactionValidation)
│   ├── database/
│   │   ├── migrations/ (16 file migrasi: users, cache, jobs, wallets, transactions,
│   │   │                budgets, goals, state_version, personal_access_tokens,
│   │   │                ekspansi pin, preferences, kolom moneter desimal,
│   │   │                transfer_group_id, drop two_factor, index wallet_id transaksi,
│   │   │                index user_id goals)
│   │   └── seeders/DatabaseSeeder.php
│   ├── public/ (hasil build produksi frontend + logo dompet + robots.txt + llms.txt)
│   ├── routes/
│   │   ├── api.php (REST API)
│   │   └── web.php (SPA catch-all ke public/index.html)
│   └── tests/Feature/FinTrackIntegrationTest.php
├── frontend/
│   ├── scripts/ (check.mjs, test.mjs)
│   └── src/
│       ├── components/ (CinemaHeroBanner, ErrorBoundary, Sidebar, TransactionForm, TransactionTable, auth/, settings/)
│       ├── i18n/ (I18nContext.jsx, locationOptions.json, locales/, appLocales/)
│       ├── pages/ (Login, AppPage, Dashboard, Wallets, Transactions, Budgets, Goals, Reports, Settings, Help)
│       ├── services/ (api.js, authService.js, stateService.js)
│       └── utils/ (constants.js, helpers.js, backupValidation.js, csvImport.js, pageLoaders.js)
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
> **Catatan:** `.env.example` berisi nilai aman produksi (`APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=warning`). Untuk pengembangan lokal, ubah ke `APP_ENV=local` dan `APP_DEBUG=true` di `.env`. `DatabaseSeeder.php` sengaja tidak menyertakan akun demo; pengguna didaftarkan melalui alur registrasi aplikasi.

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
Pada mode `npm run dev`, Vite melakukan proxy request `/api` dan `/sanctum` ke `http://127.0.0.1:8000` (`frontend/vite.config.js`).

---

## Ringkasan Endpoint REST API (`backend/routes/api.php`)

Seluruh endpoint berada di bawah prefix `/api`:

- **Publik (dengan rate limiting)**:
  - `POST /api/register`, `POST /api/login`
  - `POST /api/forgot-password`, `POST /api/reset-password`
- **Terproteksi (`auth:sanctum`)**:
  - Sesi & Akun: `POST /api/logout`, `GET /api/me`, `PUT /api/profile`, `PUT /api/password`, `PUT /api/pin`, `DELETE /api/pin`, `PUT /api/preferences`, `DELETE /api/account`
  - Sinkronisasi State & Reset: `GET /api/state`, `PUT /api/state`, `POST /api/reset-data`
  - Transfer: `POST /api/wallets/transfer`
  - Resource CRUD (`apiResource`): `/api/wallets`, `/api/transactions`, `/api/budgets`, `/api/goals`

---

## Pengujian & Verifikasi

Jalankan suite pengujian backend dari root proyek atau folder `backend/`:
```bash
npm test
# atau langsung di dalam backend/:
php artisan test
```
Verifikasi frontend (di folder `frontend/`):
```bash
node scripts/check.mjs      # paritas key locale id/en & validasi pemanggilan service
node --test scripts/test.mjs
npm run build
```
Hasil verifikasi terakhir:
- **PHPUnit**: `122 passed` (`991 assertions`).
- **Frontend**: `check.mjs` lulus (`7 locales + 7 appLocales`), `test.mjs` `33/33` lulus.
- **Build Produksi (`npm run build`)**: Sukses (`2105 modules transformed`, output di `backend/public/`).

---

## Deployment Produksi

Aplikasi siap di-deploy ke shared hosting (cPanel) maupun VPS menggunakan panduan lengkap pada [DEPLOY.md](DEPLOY.md):
1. Jalankan `npm run build` agar `backend/public/` berisi bundle frontend terbaru.
2. Konfigurasikan variabel `.env` produksi (`APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=warning`, `APP_URL`, `FRONTEND_URL`, serta koneksi database & SMTP).
3. Jalankan `php artisan migrate --force` dan `php artisan config:cache`.
