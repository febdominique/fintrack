<?php

namespace App\Http\Middleware;

use App\Support\ApiMessages;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetApiLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $explicitLocale = $request->header('X-Locale');
        $acceptLanguage = $request->header('Accept-Language');

        // Abaikan fallback sintetis Symfony Request::create ('en-us,en;q=0.5') bila tidak ada X-Locale
        if (is_string($explicitLocale) && trim($explicitLocale) !== '') {
            $locale = ApiMessages::resolveLocale($explicitLocale);
        } elseif (is_string($acceptLanguage) && strtolower(trim($acceptLanguage)) !== 'en-us,en;q=0.5') {
            $locale = ApiMessages::resolveLocale($acceptLanguage);
        } else {
            $locale = 'id';
        }

        app()->setLocale($locale);

        return $next($request);
    }
}
