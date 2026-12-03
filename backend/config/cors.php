<?php

// Izinkan hanya domain front-end dengan kredensial cookie Sanctum SPA + CSRF.
$defaultFrontendUrl = env('APP_ENV', 'production') === 'local' ? 'http://localhost:5173' : '';

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => array_values(array_filter(array_map('trim', explode(',', (string) env('FRONTEND_URL', $defaultFrontendUrl))))),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => ['X-State-Version'],
    'max_age' => 0,
    'supports_credentials' => true,
];
