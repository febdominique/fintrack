# Panduan Deployment FinTrack (Siap Hosting)

Proyek ini menggunakan arsitektur **Unified Monorepo**:
- **Backend**: Laravel 13 (REST API + Pengelola SPA)
- **Frontend**: React 18 + Vite (di-build langsung ke `backend/public`)
- **Database**: SQLite (Bawaan siap pakai tanpa konfigurasi server) atau MySQL

Ketika `npm run build` dijalankan di folder `frontend`, aset bundle React langsung masuk ke `backend/public/index.html` dan `backend/public/assets`. Dengan demikian, Laravel melayani baik Web UI maupun `/api` di **satu domain yang sama**, tanpa kendala CORS dan cukup menggunakan **1 akun hosting**.

---

## 1. Menjalankan di Lokal (Development)

Di folder root proyek:

```bash
# Opsi 1: Menjalankan Frontend & Backend bersamaan (Hot-Reload)
npm run dev

# Opsi 2: Menjalankan via Server Laravel (Setelah build frontend)
npm run build
npm run serve
# Akses di peramban: http://localhost:8000
```

---

## 2. Deployment ke Shared Hosting (cPanel)

### Langkah A: Siapkan File Produksi
1. Jalankan build frontend di lokal:
   ```bash
   npm run build
   ```
2. Siapkan dependensi produksi backend (hindari membawa cache dev Windows ke server Linux):
   - **Jangan** ikut meng-upload file `.env` lokal, `database/database.sqlite` lokal, folder `node_modules`, atau file cache lama di `backend/bootstrap/cache/*.php` (hapus semua `*.php` di `bootstrap/cache/` sebelum upload agar tidak memuat paket dev seperti `Pail`/`Collision`).
   - Pastikan `vendor/` di server diinstal dengan `composer install --no-dev --optimize-autoloader` (atau jalankan ulang di terminal cPanel).
3. Struktur di File Manager cPanel:
   - Buat folder di luar `public_html`, misal: `/home/username/fintrack_core`
   - Upload dan ekstrak file `backend/` ke dalam `/home/username/fintrack_core`
   - Pindahkan seluruh isi folder `backend/public/` (termasuk `.htaccess` yang sudah mengatur `DirectoryIndex index.php`) ke dalam `/home/username/public_html/`
4. Edit file `public_html/index.php`:
   Ubah baris path maintenance, autoload, app bootstrap, dan `publicPath` agar mengarah ke folder core serta mengenali `public_html` sebagai direktori publik (penting agar `public_path('index.html')` di `routes/web.php` memuat SPA):
   ```php
   if (file_exists($maintenance = __DIR__.'/../fintrack_core/storage/framework/maintenance.php')) {
       require $maintenance;
   }

   require __DIR__.'/../fintrack_core/vendor/autoload.php';
   $app = require_once __DIR__.'/../fintrack_core/bootstrap/app.php';
   $app->usePublicPath(__DIR__);
   ```

### Langkah B: Konfigurasi Database & Lingkungan (.env)
Buka file `/home/username/fintrack_core/.env`:
```env
APP_NAME=FinTrack
APP_ENV=production
APP_KEY=
APP_DEBUG=false
# Harus persis cocok dengan domain + skema HTTPS publik (mis. pilih salah satu: www atau non-www, lalu redirect yang lain di web server)
APP_URL=https://domainanda.com
FRONTEND_URL=https://domainanda.com
# Opsional: isi jika domain/port SPA berbeda dari APP_URL / FRONTEND_URL
# SANCTUM_STATEFUL_DOMAINS=domainanda.com
# Otomatis true saat APP_ENV=production & APP_URL=https://...
SESSION_SECURE_COOKIE=true
SESSION_HTTP_ONLY=true
SESSION_SAME_SITE=lax

# Wajib diisi jika server berada di balik Reverse Proxy / Cloudflare / Load Balancer SSL
# agar deteksi skema HTTPS (HSTS) dan IP klien (rate limiter) akurat.
# Isi IP/CIDR proxy (dipisah koma); JANGAN pakai '*' bila origin bisa diakses langsung dari internet
# karena klien bisa memalsukan header X-Forwarded-For dan membypass rate limiter IP:
TRUSTED_PROXIES=127.0.0.1

# Di shared hosting cPanel tanpa Supervisor, gunakan 'sync':
QUEUE_CONNECTION=sync

# Jika menggunakan MySQL di cPanel:
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=nama_cpanel_fintrack
DB_USERNAME=nama_cpanel_user
DB_PASSWORD=password_db_anda

# Atau jika ingin tetap pakai SQLite (WAL & busy_timeout 5000ms sudah aktif default):
# DB_CONNECTION=sqlite
# DB_BUSY_TIMEOUT=5000
# DB_JOURNAL_MODE=WAL

# Konfigurasi SMTP untuk pengiriman email reset password produksi:
MAIL_MAILER=smtp
MAIL_HOST=smtp.domainanda.com
MAIL_PORT=587
MAIL_USERNAME=username_smtp
MAIL_PASSWORD=password_smtp
MAIL_FROM_ADDRESS=no-reply@domainanda.com
MAIL_FROM_NAME="${APP_NAME}"
```
Buat `APP_KEY` baru di server (jangan pernah gunakan ulang key dari dokumentasi atau repo lain), jalankan migrasi, lalu optimasi cache via terminal cPanel atau SSH:
```bash
php artisan key:generate
php artisan migrate --force
php artisan optimize
```

### Langkah C: Cron Scheduler (Pembersihan Token Kedaluwarsa)
Tambahkan Cron Job di cPanel (frekuensi setiap menit `* * * * *`) agar penjadwalan `sanctum:prune-expired` berjalan rutin:
```bash
* * * * * cd /home/username/fintrack_core && /usr/local/bin/php artisan schedule:run >> /dev/null 2>&1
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
   Pastikan `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://fintrack.domainanda.com`, `FRONTEND_URL=https://fintrack.domainanda.com`, `SESSION_SECURE_COOKIE=true`, dan `TRUSTED_PROXIES` (IP Nginx/Cloudflare) sudah dikonfigurasi pada `backend/.env` (jika reverse proxy meneruskan ke backend via HTTP, pastikan `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` dan `proxy_set_header X-Forwarded-Proto $scheme;` aktif).
3. Setel izin folder storage & bootstrap/cache:
   ```bash
   chown -R www-data:www-data /var/www/fintrack/backend/storage /var/www/fintrack/backend/bootstrap/cache
   chmod -R 775 /var/www/fintrack/backend/storage /var/www/fintrack/backend/bootstrap/cache
   ```
4. Jalankan migrasi, optimasi, dan daftarkan Cron Scheduler:
   ```bash
   php artisan migrate --force
   php artisan optimize
   ```
   Tambahkan ke `crontab -e` milik user `www-data`:
   ```bash
   * * * * * cd /var/www/fintrack/backend && php artisan schedule:run >> /dev/null 2>&1
   ```
5. Konfigurasi Nginx: Arahkan `root` ke direktori public backend, utamakan `index.php` (jangan layani `index.html` secara statis agar `SecurityHeaders` & `Cache-Control: no-store` selalu terkirim), cache panjang khusus `/assets/`, dan tolak `Host` header yang tidak dikenal:
   ```nginx
   server {
       listen 80 default_server;
       server_name _;
       return 444;
   }

   server {
       listen 80;
       server_name fintrack.domainanda.com;
       root /var/www/fintrack/backend/public;

       index index.php;

       location = /index.html {
           rewrite ^ /index.php last;
       }

       location ~ /\.(?!well-known).* {
           deny all;
       }

       location ^~ /assets/ {
           expires 1y;
           add_header Cache-Control "public, immutable";
           try_files $uri =404;
       }

       location / {
           try_files $uri $uri/ /index.php?$query_string;
       }

       location ~ \.php$ {
           include snippets/fastcgi-php.conf;
           fastcgi_pass unix:/var/run/php/php8.3-fpm.sock;
       }
   }
   ```


---

## 4. Deployment Gratis ke Render + Neon / Supabase (Docker)

Repositori sudah dilengkapi `Dockerfile`, `.dockerignore`, `docker/nginx.conf`, dan `docker/entrypoint.sh` untuk deploy full-stack (React SPA + Laravel API) di **Render Free** tanpa kartu kredit.

> **Penting:** Jangan gunakan `DB_CONNECTION=sqlite` di Render Free karena disk container bersifat *ephemeral* (terhapus saat container *sleep* atau redeploy). Gunakan PostgreSQL gratis dari **Neon** atau **Supabase**.

### Langkah A: Siapkan Database PostgreSQL (Pilih Salah Satu)
1. **Neon (Disarankan):** Buat project baru di Neon, lalu salin connection string `postgresql://...` (pastikan ada `?sslmode=require`).
2. **Supabase:** Buat project baru, buka **Connect → Session pooling (port `5432`)**, lalu salin connection string `postgresql://...` (jangan pakai *Direct connection* karena Render membutuhkan koneksi IPv4).

### Langkah B: Deploy Web Service di Render
1. Push repositori ini ke GitHub.
2. Buka dashboard Render → **New + → Web Service** → pilih repo GitHub Anda.
3. Atur konfigurasi:
   - **Language / Runtime:** `Docker` (Render otomatis mendeteksi `Dockerfile` di root repo)
   - **Instance Type:** `Free`
   - **Health Check Path:** `/up`
4. Tambahkan **Environment Variables** berikut di Render:
   ```env
   APP_NAME=FinTrack
   APP_ENV=production
   APP_DEBUG=false
   APP_KEY=base64:ISI_DENGAN_HASIL_php_artisan_key_generate_--show
   SESSION_SECURE_COOKIE=true
   SESSION_HTTP_ONLY=true
   SESSION_SAME_SITE=lax
   TRUSTED_PROXIES=*
   LOG_CHANNEL=stderr
   QUEUE_CONNECTION=sync
   DB_CONNECTION=pgsql
   DB_URL=postgresql://USER:PASSWORD@HOST:5432/DB_NAME?sslmode=require
   DB_SSLMODE=require
   ```
   *(Opsional: setelah layanan Render aktif dan mendapat domain `https://nama-app.onrender.com`, isi `APP_URL` dan `FRONTEND_URL` secara eksplisit; jika dibiarkan kosong, `docker/entrypoint.sh` otomatis memakai `RENDER_EXTERNAL_URL` bawaan Render).*
5. Klik **Deploy Web Service**. Container otomatis mem-build `frontend`, menjalankan `php artisan migrate --force`, meng-cache konfigurasi, dan menjalankan Nginx + PHP-FPM.
