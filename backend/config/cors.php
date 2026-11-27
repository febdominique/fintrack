<?php

// Izinkan hanya domain front-end (token Bearer, tanpa cookie).
return [
    'paths' => ['api/*'],
    'allowed_methods' => ['*'],
    'allowed_origins' => array_values(array_filter(array_map('trim', explode(',', env('FRONTEND_URL', 'http://localhost:5173'))))),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => ['X-State-Version'],
    'max_age' => 0,
    'supports_credentials' => false,
];
