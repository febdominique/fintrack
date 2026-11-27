<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('wallets', function (Blueprint $table) {
            $table->decimal('balance', 15, 2)->default(0)->change();
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->decimal('amount', 15, 2)->change();
        });

        Schema::table('budgets', function (Blueprint $table) {
            $table->decimal('limit_amount', 15, 2)->change();
        });

        Schema::table('goals', function (Blueprint $table) {
            $table->decimal('target', 15, 2)->change();
            $table->decimal('current', 15, 2)->default(0)->change();
        });
    }

    public function down(): void
    {
        Schema::table('wallets', function (Blueprint $table) {
            $table->bigInteger('balance')->default(0)->change();
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->unsignedBigInteger('amount')->change();
        });

        Schema::table('budgets', function (Blueprint $table) {
            $table->unsignedBigInteger('limit_amount')->change();
        });

        Schema::table('goals', function (Blueprint $table) {
            $table->unsignedBigInteger('target')->change();
            $table->unsignedBigInteger('current')->default(0)->change();
        });
    }
};
