<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        if (
            app()->isProduction()
            && trim((string) config('app.trusted_proxies')) === ''
            && ($request->headers->has('X-Forwarded-For') || $request->headers->has('X-Forwarded-Proto'))
            && Cache::add('fintrack:warn:untrusted-proxy-headers', true, 3600)
        ) {
            Log::warning('FinTrack menerima header X-Forwarded-For / X-Forwarded-Proto di produksi tanpa TRUSTED_PROXIES. Setel TRUSTED_PROXIES pada .env agar deteksi HTTPS dan rate limit per IP akurat.');
        }

        $response = $next($request);

        $isHttps = $request->isSecure()
            || (app()->isProduction() && str_starts_with(strtolower((string) config('app.url')), 'https://'));

        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        $csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
        if ($isHttps) {
            $csp .= '; upgrade-insecure-requests';
        }
        $response->headers->set('Content-Security-Policy', $csp);

        if ($isHttps) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        if ($request->user()) {
            $response->headers->set('X-State-Version', (string) ($request->user()->state_version ?? 1));
        }

        return $response;
    }
}
