<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('pin', 255)->nullable()->change();
        });

        // Hash any legacy plaintext PINs already stored in the database
        DB::table('users')
            ->whereNotNull('pin')
            ->where('pin', '!=', '')
            ->orderBy('id')
            ->chunkById(100, function ($users) {
                foreach ($users as $user) {
                    if (! str_starts_with((string) $user->pin, '$2')) {
                        DB::table('users')
                            ->where('id', $user->id)
                            ->update(['pin' => Hash::make((string) $user->pin)]);
                    }
                }
            });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('pin', 10)->nullable()->change();
        });
    }
};
