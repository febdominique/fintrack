<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Guard environment production: jangan pernah menimpa akun demo publik di server live
        if (app()->isProduction()) {
            $this->command?->warn('DatabaseSeeder dilewati karena lingkungan terdeteksi sebagai PRODUCTION.');
            return;
        }

        $today = now()->toDateString();

        $user = User::updateOrCreate(
            ['email' => 'demo@fintrack.local'],
            [
                'name' => 'Yoga May Suhendra',
                'username' => 'yogamays',
                'phone' => '+62 812 3456 7890',
                'currency' => 'IDR',
                'payday_cycle' => 25,
                'pin' => '123456',
                'two_factor' => true,
                'privacy_mode' => false,
                'password' => 'fintrack123',
            ]
        );

        // Hapus data lama demo untuk re-seed bersih
        $user->transactions()->delete();
        $user->budgets()->delete();
        $user->goals()->delete();
        $user->wallets()->delete();

        // 1. Wallets
        $w1 = $user->wallets()->create(['name' => 'BCA Utama', 'balance' => 14500000]);
        $w2 = $user->wallets()->create(['name' => 'Mandiri Prioritas', 'balance' => 8200000]);
        $w3 = $user->wallets()->create(['name' => 'GoPay / E-Wallet', 'balance' => 1650000]);
        $w4 = $user->wallets()->create(['name' => 'Uang Tunai (Cash)', 'balance' => 850000]);

        // 2. Transactions
        $user->transactions()->createMany([
            ['wallet_id' => $w1->id, 'title' => 'Gaji Bulanan Software Engineer', 'type' => 'income', 'category' => 'Gaji', 'amount' => 18500000, 'date' => $today],
            ['wallet_id' => $w2->id, 'title' => 'Bonus Project Freelance UI/UX', 'type' => 'income', 'category' => 'Freelance', 'amount' => 4500000, 'date' => $today],
            ['wallet_id' => $w1->id, 'title' => 'Belanja Bulanan & Kebutuhan Rumah', 'type' => 'expense', 'category' => 'Belanja', 'amount' => 1250000, 'date' => $today],
            ['wallet_id' => $w3->id, 'title' => 'Makan Siang & Kopi Mingguan', 'type' => 'expense', 'category' => 'Makanan', 'amount' => 420000, 'date' => $today],
            ['wallet_id' => $w2->id, 'title' => 'Tagihan Listrik & WiFi Internet', 'type' => 'expense', 'category' => 'Tagihan', 'amount' => 850000, 'date' => $today],
            ['wallet_id' => $w3->id, 'title' => 'Bensin & Transportasi', 'type' => 'expense', 'category' => 'Transportasi', 'amount' => 350000, 'date' => $today],
        ]);

        // 3. Budgets
        $user->budgets()->createMany([
            ['category' => 'Makanan', 'limit_amount' => 3000000],
            ['category' => 'Belanja', 'limit_amount' => 2500000],
            ['category' => 'Tagihan', 'limit_amount' => 1500000],
            ['category' => 'Transportasi', 'limit_amount' => 1000000],
        ]);

        // 4. Goals
        $user->goals()->createMany([
            ['title' => 'MacBook Pro M3 Max', 'target' => 35000000, 'current' => 22000000],
            ['title' => 'Dana Darurat 6 Bulan', 'target' => 50000000, 'current' => 31500000],
            ['title' => 'Liburan Akhir Tahun Jepang', 'target' => 25000000, 'current' => 14000000],
        ]);
    }
}
