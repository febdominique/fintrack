<?php

namespace App\Providers;

use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        DB::prohibitDestructiveCommands(app()->isProduction());

        $trustedProxies = config('app.trusted_proxies');
        if (is_string($trustedProxies) && trim($trustedProxies) !== '') {
            $proxies = trim($trustedProxies) === '*'
                ? '*'
                : array_values(array_filter(array_map('trim', explode(',', $trustedProxies))));
            TrustProxies::at($proxies);
        }

        if (
            app()->isProduction()
            && str_starts_with(strtolower((string) config('app.url')), 'https://')
            && config('session.secure') === null
        ) {
            config(['session.secure' => true]);
        }
    }
}
