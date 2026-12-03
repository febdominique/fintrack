<?php

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

// Sajikan Single Page Application (React) dari public/index.html
// Semua rute non-API dilayani oleh frontend React router
Route::get('/{any?}', function () {
    $indexPath = public_path('index.html');
    if (File::exists($indexPath)) {
        return response(File::get($indexPath), 200, [
            'Content-Type' => 'text/html; charset=utf-8',
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }

    return response(
        'FinTrack Backend API berjalan dengan sukses. Jalankan `npm run build` di folder frontend untuk merender aplikasi.',
        200,
        ['Content-Type' => 'text/plain; charset=utf-8']
    );
})->where('any', '^(?!api|sanctum).*$');
