<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            // restrictOnDelete: dompet yang masih punya transaksi tidak boleh terhapus diam-diam.
            $table->foreignId('wallet_id')->constrained()->restrictOnDelete();
            $table->string('title', 150);
            $table->enum('type', ['income', 'expense']);
            $table->string('category', 80);
            $table->unsignedBigInteger('amount');
            $table->date('date');
            $table->timestamps();

            $table->index(['user_id', 'date']);
            $table->index(['user_id', 'type', 'category']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transactions');
    }
};
