#!/bin/sh
set -eu

if [ -z "${APP_URL:-}" ] && [ -n "${RENDER_EXTERNAL_URL:-}" ]; then
    export APP_URL="$RENDER_EXTERNAL_URL"
fi

if [ -z "${FRONTEND_URL:-}" ] && [ -n "${APP_URL:-}" ]; then
    export FRONTEND_URL="$APP_URL"
fi

mkdir -p /run/nginx resources/views storage/framework/sessions storage/framework/views storage/framework/cache/data storage/logs bootstrap/cache

if [ "${DB_CONNECTION:-sqlite}" = "sqlite" ]; then
    touch database/database.sqlite
    chown www-data:www-data database database/database.sqlite
fi

php artisan config:clear
php artisan route:clear
php artisan view:clear
php artisan migrate --force
php artisan config:cache
php artisan route:cache
php artisan view:cache

chown -R www-data:www-data storage bootstrap/cache

sed "s/__PORT__/${PORT:-10000}/g" /etc/nginx/http.d/default.conf.template > /etc/nginx/http.d/default.conf

php-fpm -D
exec nginx -g "daemon off;"
