<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('users', 'two_factor')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('two_factor');
            });
        }
    }

    public function down(): void
    {
        if (! Schema::hasColumn('users', 'two_factor')) {
            Schema::table('users', function (Blueprint $table) {
                $table->boolean('two_factor')->default(false)->after('pin');
            });
        }
    }
};
