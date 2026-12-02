# FinTrack Front-End

Antarmuka SPA **FinTrack** yang dibangun dengan React 18, Vite 6, Tailwind CSS v4, Axios, Lucide React, Recharts, dan `@fontsource/inter`. Terhubung ke REST API backend Laravel 13 (Sanctum) dalam arsitektur Unified Monorepo.

Untuk dokumentasi lengkap proyek, arsitektur, dan daftar endpoint API, lihat [README.md](../README.md) di root repositori.

## Prasyarat & Instalasi

```bash
npm install
```

Konfigurasi lingkungan opsional (salin dari `.env.example` jika API berada di domain terpisah):

- `VITE_API_URL`: kosongkan (default) agar memakai `/api` di domain yang sama dengan Laravel.
- `VITE_BACKEND_URL`: target proxy dev Vite untuk `/api` (default `http://127.0.0.1:8000` di `vite.config.js`).

## Perintah

```bash
# Development server (Vite HMR di http://localhost:5173, proxy /api ke Laravel)
npm run dev

# Cek paritas key i18n (7 bahasa) & pemanggilan service
npm run check

# Jalankan unit test utilitas frontend
npm test

# Build produksi langsung ke ../backend/public/
npm run build

# Preview hasil build lokal
npm run preview
```

> Untuk menjalankan frontend dan backend Laravel bersamaan saat pengembangan, gunakan `npm run dev` dari folder root proyek.

## Struktur Utama (`src/`)

- `pages/`: `Login`, `AppPage`, `Dashboard`, `Wallets`, `Transactions`, `Budgets`, `Goals`, `Reports`, `Settings`, `Help`
- `components/`: `CinemaHeroBanner`, `ErrorBoundary`, `Sidebar`, `TransactionForm`, `TransactionTable`, `auth/`, `settings/`
- `services/`: `api.js` (Axios + Bearer token Sanctum), `authService.js`, `stateService.js` (sinkronisasi state + optimistic locking `state_version`)
- `i18n/`: `I18nContext.jsx`, `locationOptions.json`, `locales/` (pra-login), `appLocales/` (pasca-login) — 7 bahasa (`id`, `en`, `zh`, `fr`, `es`, `de`, `ja`)
- `utils/`: `constants.js`, `helpers.js`, `backupValidation.js`, `csvImport.js`, `pageLoaders.js`
