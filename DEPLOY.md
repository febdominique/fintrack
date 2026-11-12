# Panduan Deployment FinTrack (Siap Hosting)

Proyek ini menggunakan arsitektur **Unified Monorepo**:
- **Backend**: Laravel 13 (REST API + Pengelola SPA)
- **Frontend**: React 18 + Vite (di-build langsung ke `backend/public`)
- **Database**: SQLite (Bawaan siap pakai tanpa konfigurasi server) atau MySQL

Ketika `npm run build` dijalankan di folder `frontend`, aset bundle React langsung masuk ke `backend/public/index.html` dan `backend/public/assets`. Dengan demikian, Laravel melayani baik Web UI maupun `/api` di **satu domain yang sama**, tanpa kendala CORS dan cukup menggunakan **1 akun hosting**.

---

## 1. Menjalankan di Lokal (Development)

Di folder utama `c:\laragon\www\fintrack`:

```bash
# Opsi 1: Menjalankan Frontend & Backend bersamaan (Hot-Reload)
npm run dev

# Opsi 2: Menjalankan via Server Laravel (Setelah build frontend)
npm run build
npm run serve
# Akses di peramban: http://localhost:8000
```

Akun Demo bawaan:
- **Email / Username**: `demo@fintrack.local` atau `yogamays`
- **Password**: `fintrack123`

---

## 2. Deployment ke Shared Hosting (cPanel)

### Langkah A: Siapkan File Produksi
1. Jalankan build di lokal:
   ```bash
   npm run build
   ```
2. Salin seluruh isi folder `backend/` (kecuali folder `node_modules` jika ada).
3. Struktur di File Manager cPanel:
   - Buat folder di luar `public_html`, misal: `/home/username/fintrack_core`
   - Upload dan ekstrak semua file `backend/` ke dalam `/home/username/fintrack_core`
   - Pindahkan seluruh isi folder `backend/public/` ke dalam `/home/username/public_html/`
4. Edit file `public_html/index.php`:
   Ubah baris path autoload dan app bootstrap agar mengarah ke folder core:
   ```php
   require __DIR__.'/../fintrack_core/vendor/autoload.php';
   $app = require_once __DIR__.'/../fintrack_core/bootstrap/app.php';
   ```

### Langkah B: Konfigurasi Database & Lingkungan (.env)
Buka file `/home/username/fintrack_core/.env`:
```env
APP_NAME=FinTrack
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://domainanda.com

# Jika menggunakan MySQL di cPanel:
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=nama_cpanel_fintrack
DB_USERNAME=nama_cpanel_user
DB_PASSWORD=password_db_anda

# Atau jika ingin tetap pakai SQLite:
# DB_CONNECTION=sqlite
```
Jalankan migrasi via terminal cPanel atau SSH:
```bash
php artisan migrate --force --seed
```

---

## 3. Deployment ke VPS (Ubuntu / Nginx)

1. Clone repositori ke server:
   ```bash
   git clone <repo_url> /var/www/fintrack
   cd /var/www/fintrack
   ```
2. Build frontend & instal dependensi backend:
   ```bash
   cd frontend && npm install && npm run build && cd ..
   cd backend && composer install --optimize-autoloader --no-dev
   cp .env.example .env
   php artisan key:generate
   ```
3. Setel izin folder storage & bootstrap/cache:
   ```bash
   chown -R www-data:www-data /var/www/fintrack/backend/storage /var/www/fintrack/backend/bootstrap/cache
   chmod -R 775 /var/www/fintrack/backend/storage /var/www/fintrack/backend/bootstrap/cache
   ```
4. Jalankan migrasi:
   ```bash
   php artisan migrate --force --seed
   ```
5. Konfigurasi Nginx: Arahkan `root` web server langsung ke direktori public backend:
   ```nginx
   server {
       listen 80;
       server_name fintrack.domainanda.com;
       root /var/www/fintrack/backend/public;

       index index.php index.html;

       location / {
           try_files $uri $uri/ /index.php?$query_string;
       }

       location ~ \.php$ {
           include snippets/fastcgi-php.conf;
           fastcgi_pass unix:/var/run/php/php8.2-fpm.sock;
       }
   }
   ```
