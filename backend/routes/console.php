<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;

Schedule::command('sanctum:prune-expired --hours=24')->daily();
Schedule::command('auth:clear-resets')->daily();
Schedule::call(function () {
    if (config('cache.default') !== 'database') {
        return;
    }

    DB::connection(config('cache.stores.database.connection'))
        ->table(config('cache.stores.database.table', 'cache'))
        ->where('expiration', '<=', time())
        ->delete();
})->name('cache:prune-expired-database')->daily();
