<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FinTrackIntegrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedTestFixture();
    }

    private function seedTestFixture(): void
    {
        $today = now()->toDateString();

        $user = User::create([
            'name' => 'Yoga May Suhendra',
            'username' => 'yogamays',
            'email' => 'demo@fintrack.local',
            'phone' => '+62 812 3456 7890',
            'currency' => 'IDR',
            'payday_cycle' => 25,
            'pin' => '123456',
            'privacy_mode' => false,
            'password' => 'fintrack123',
        ]);

        $w1 = $user->wallets()->create(['name' => 'BCA Utama', 'balance' => 14500000]);
        $w2 = $user->wallets()->create(['name' => 'Mandiri Prioritas', 'balance' => 8200000]);
        $w3 = $user->wallets()->create(['name' => 'GoPay / E-Wallet', 'balance' => 1650000]);
        $user->wallets()->create(['name' => 'Uang Tunai (Cash)', 'balance' => 850000]);

        $user->transactions()->createMany([
            ['wallet_id' => $w1->id, 'title' => 'Gaji Bulanan Software Engineer', 'type' => 'income', 'category' => 'Gaji', 'amount' => 18500000, 'date' => $today],
            ['wallet_id' => $w2->id, 'title' => 'Bonus Project Freelance UI/UX', 'type' => 'income', 'category' => 'Freelance', 'amount' => 4500000, 'date' => $today],
            ['wallet_id' => $w1->id, 'title' => 'Belanja Bulanan & Kebutuhan Rumah', 'type' => 'expense', 'category' => 'Belanja', 'amount' => 1250000, 'date' => $today],
            ['wallet_id' => $w3->id, 'title' => 'Makan Siang & Kopi Mingguan', 'type' => 'expense', 'category' => 'Makanan', 'amount' => 420000, 'date' => $today],
            ['wallet_id' => $w2->id, 'title' => 'Tagihan Listrik & WiFi Internet', 'type' => 'expense', 'category' => 'Tagihan', 'amount' => 850000, 'date' => $today],
            ['wallet_id' => $w3->id, 'title' => 'Bensin & Transportasi', 'type' => 'expense', 'category' => 'Transportasi', 'amount' => 350000, 'date' => $today],
        ]);

        $user->budgets()->createMany([
            ['category' => 'Makanan', 'limit_amount' => 3000000],
            ['category' => 'Belanja', 'limit_amount' => 2500000],
            ['category' => 'Tagihan', 'limit_amount' => 1500000],
            ['category' => 'Transportasi', 'limit_amount' => 1000000],
        ]);

        $user->goals()->createMany([
            ['title' => 'MacBook Pro M3 Max', 'target' => 35000000, 'current' => 22000000],
            ['title' => 'Dana Darurat 6 Bulan', 'target' => 50000000, 'current' => 31500000],
            ['title' => 'Liburan Akhir Tahun Jepang', 'target' => 25000000, 'current' => 14000000],
        ]);
    }

    public function test_can_login_with_demo_email(): void
    {
        $response = $this->postJson('/api/login', [
            'login' => 'demo@fintrack.local',
            'password' => 'fintrack123',
        ]);

        $response->assertOk()
            ->assertJsonStructure([
                'user' => ['id', 'name', 'username', 'email'],
                'token',
            ]);
    }

    public function test_can_login_with_username(): void
    {
        $response = $this->postJson('/api/login', [
            'login' => 'yogamays',
            'password' => 'fintrack123',
        ]);

        $response->assertOk();
    }

    public function test_can_register_new_user(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Budi Santoso',
            'username' => 'budisantoso',
            'email' => 'budi@example.com',
            'phone' => '+62 812 9999 8888',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'wallet_name' => 'BCA Utama',
            'initial_balance' => 5000000,
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.username', 'budisantoso');

        $this->assertDatabaseHas('users', ['email' => 'budi@example.com']);
        $this->assertDatabaseHas('wallets', ['name' => 'BCA Utama', 'balance' => 5000000]);
    }

    public function test_can_load_and_sync_state(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();

        // 1. Load state
        $res = $this->actingAs($user)->getJson('/api/state');
        $res->assertOk()
            ->assertJsonStructure(['wallets', 'transactions', 'budgets', 'goals']);

        $this->assertNotEmpty($res->json('wallets'));
        $this->assertNotEmpty($res->json('transactions'));

        // 2. Put state (atomic sync)
        $newState = [
            'base_version' => $res->json('state_version'),
            'pin' => '123456',
            'wallets' => [
                ['name' => 'BCA Utama', 'balance' => 20000000],
                ['name' => 'Jago Savings', 'balance' => 5000000],
            ],
            'transactions' => [
                [
                    'title' => 'Dividen Saham BBCA',
                    'type' => 'income',
                    'category' => 'Investasi',
                    'amount' => 1500000,
                    'wallet' => 'BCA Utama',
                    'date' => '2026-11-12',
                ],
            ],
            'budgets' => [
                ['category' => 'Investasi', 'limit' => 5000000],
            ],
            'goals' => [
                ['title' => 'Rumah Impian', 'target' => 500000000, 'current' => 75000000],
            ],
        ];

        $syncRes = $this->actingAs($user)->putJson('/api/state', $newState);
        $syncRes->assertOk();

        $this->assertDatabaseHas('wallets', ['user_id' => $user->id, 'name' => 'Jago Savings', 'balance' => 5000000]);
        $this->assertDatabaseHas('transactions', ['user_id' => $user->id, 'title' => 'Dividen Saham BBCA']);
        $this->assertDatabaseHas('budgets', ['user_id' => $user->id, 'category' => 'Investasi']);
        $this->assertDatabaseHas('goals', ['user_id' => $user->id, 'title' => 'Rumah Impian']);
    }

    public function test_state_sync_requires_base_version(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();

        $payload = [
            // 'base_version' sengaja dihilangkan
            'wallets' => [
                ['name' => 'BCA Utama', 'balance' => 1000000],
            ],
            'transactions' => [
                [
                    'title' => 'Transaksi Tes',
                    'type' => 'income',
                    'category' => 'Gaji',
                    'amount' => 100000,
                    'wallet' => 'BCA Utama',
                    'date' => '2026-11-12',
                ],
            ],
        ];

        $res = $this->actingAs($user)->putJson('/api/state', $payload);
        $res->assertStatus(422)
            ->assertJsonValidationErrors(['base_version']);
    }

    public function test_state_sync_rejects_foreign_wallet_id_idor(): void
    {
        $userA = User::where('email', 'demo@fintrack.local')->first();
        $userB = User::create([
            'name' => 'Korban IDOR',
            'username' => 'korban',
            'email' => 'korban@example.com',
            'password' => 'secret123',
        ]);
        $walletB = $userB->wallets()->create(['name' => 'Dompet Rahasia B', 'balance' => 99999999]);

        $payload = [
            'base_version' => $userA->state_version,
            'pin' => '123456',
            'wallets' => [
                ['name' => 'BCA Utama', 'balance' => 1000000],
            ],
            'transactions' => [
                [
                    'title' => 'Transaksi Menyusup',
                    'type' => 'expense',
                    'category' => 'Belanja',
                    'amount' => 50000,
                    'wallet_id' => $walletB->id,
                    'wallet' => '',
                    'date' => '2026-11-12',
                ],
            ],
        ];

        $res = $this->actingAs($userA)->putJson('/api/state', $payload);
        $res->assertStatus(422)
            ->assertJsonValidationErrors(['transactions']);
    }

    public function test_state_sync_rejects_empty_transactions_without_confirmation(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();
        $this->assertGreaterThan(0, $user->transactions()->count());

        $payload = [
            'base_version' => $user->state_version,
            'pin' => '123456',
            'wallets' => [
                ['name' => 'BCA Utama', 'balance' => 1000000],
            ],
            'transactions' => [], // sengaja dikosongkan tanpa konfirmasi
            'allow_empty' => false,
        ];

        $res = $this->actingAs($user)->putJson('/api/state', $payload);
        $res->assertStatus(422)
            ->assertJsonValidationErrors(['transactions']);
    }

    public function test_state_sync_version_conflict_returns_409(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();

        $payload = [
            'base_version' => 999, // versi usang / tidak cocok
            'pin' => '123456',
            'wallets' => [
                ['name' => 'BCA Utama', 'balance' => 1000000],
            ],
            'transactions' => [
                [
                    'title' => 'Transaksi Tes',
                    'type' => 'income',
                    'category' => 'Gaji',
                    'amount' => 100000,
                    'wallet' => 'BCA Utama',
                    'date' => '2026-11-12',
                ],
            ],
        ];

        $res = $this->actingAs($user)->putJson('/api/state', $payload);
        $res->assertStatus(409)
            ->assertJsonStructure(['error', 'message', 'current_version', 'state']);
    }

    public function test_resource_wallet_update_rejects_foreign_user_with_403(): void
    {
        $userA = User::where('email', 'demo@fintrack.local')->first();
        $userB = User::create([
            'name' => 'Target Korban B',
            'username' => 'targetb',
            'email' => 'targetb@example.com',
            'password' => 'secret123',
        ]);
        $walletB = $userB->wallets()->create(['name' => 'Dompet B', 'balance' => 500000]);

        // User A mencoba mengubah dompet milik User B
        $res = $this->actingAs($userA)->putJson("/api/wallets/{$walletB->id}", [
            'name' => 'Nama Dompet Dibajak',
        ]);

        $res->assertStatus(403);
    }

    public function test_resource_transaction_update_rejects_foreign_user_with_403(): void
    {
        $userA = User::where('email', 'demo@fintrack.local')->first();
        $userB = User::create([
            'name' => 'Target Korban Tx',
            'username' => 'targettx',
            'email' => 'targettx@example.com',
            'password' => 'secret123',
        ]);
        $walletB = $userB->wallets()->create(['name' => 'Dompet B', 'balance' => 500000]);
        $txB = $userB->transactions()->create([
            'wallet_id' => $walletB->id,
            'title' => 'Transaksi Rahasia B',
            'type' => 'expense',
            'category' => 'Belanja',
            'amount' => 50000,
            'date' => '2026-11-12',
        ]);

        $res = $this->actingAs($userA)->putJson("/api/transactions/{$txB->id}", [
            'wallet_id' => $userA->wallets()->first()->id,
            'title' => 'Coba Bajak Transaksi',
            'type' => 'expense',
            'category' => 'Belanja',
            'amount' => 10000,
            'date' => '2026-11-12',
        ]);

        $res->assertStatus(403);
    }

    public function test_resource_budget_update_rejects_foreign_user_with_403(): void
    {
        $userA = User::where('email', 'demo@fintrack.local')->first();
        $userB = User::create([
            'name' => 'Target Korban Budget',
            'username' => 'targetbudget',
            'email' => 'targetbudget@example.com',
            'password' => 'secret123',
        ]);
        $budgetB = $userB->budgets()->create([
            'category' => 'Kategori Rahasia B',
            'limit_amount' => 1000000,
        ]);

        $res = $this->actingAs($userA)->putJson("/api/budgets/{$budgetB->id}", [
            'category' => 'Kategori Baru',
            'limit' => 2000000,
        ]);

        $res->assertStatus(403);
    }

    public function test_resource_goal_update_rejects_foreign_user_with_403(): void
    {
        $userA = User::where('email', 'demo@fintrack.local')->first();
        $userB = User::create([
            'name' => 'Target Korban Goal',
            'username' => 'targetgoal',
            'email' => 'targetgoal@example.com',
            'password' => 'secret123',
        ]);
        $goalB = $userB->goals()->create([
            'title' => 'Target Rahasia B',
            'target' => 10000000,
            'current' => 2000000,
        ]);

        $res = $this->actingAs($userA)->putJson("/api/goals/{$goalB->id}", [
            'title' => 'Coba Bajak Goal',
            'target' => 5000000,
            'current' => 1000000,
        ]);

        $res->assertStatus(403);
    }

    public function test_resource_wallet_update_succeeds_for_owner(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();
        $wallet = $user->wallets()->first();

        $res = $this->actingAs($user)->putJson("/api/wallets/{$wallet->id}", [
            'name' => 'Nama Dompet Diperbarui',
        ]);

        $res->assertOk()
            ->assertJsonPath('name', 'Nama Dompet Diperbarui');
    }

    public function test_updating_password_revokes_other_tokens(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();

        // Buat 2 token: tokenA (sesi lain) dan tokenB (sesi saat ini)
        $tokenA = $user->createToken('device-a')->plainTextToken;
        $tokenB = $user->createToken('device-b')->plainTextToken;

        $this->assertEquals(2, $user->tokens()->count());

        // Mengganti password menggunakan tokenB
        $res = $this->withHeader('Authorization', "Bearer {$tokenB}")
            ->putJson('/api/password', [
                'current_password' => 'fintrack123',
                'password' => 'passwordbaru123',
                'password_confirmation' => 'passwordbaru123',
            ]);
        $res->assertOk();

        // TokenA harus sudah terhapus, tokenB tetap aktif
        $this->assertEquals(1, $user->tokens()->count());
        $this->assertFalse($user->tokens()->where('name', 'device-a')->exists());
        $this->assertTrue($user->tokens()->where('name', 'device-b')->exists());
    }

    public function test_throttle_login_returns_429_when_limit_exceeded(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', [
                'login' => 'demo@fintrack.local',
                'password' => 'wrong-pass',
            ]);
        }

        // Request ke-6 harus 429
        $res = $this->postJson('/api/login', [
            'login' => 'demo@fintrack.local',
            'password' => 'wrong-pass',
        ]);
        $res->assertStatus(429);
    }

    public function test_throttle_register_returns_429_when_limit_exceeded(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/register', [
                'name' => 'User ' . $i,
                'username' => 'user' . $i,
                'email' => "user{$i}@example.com",
                'password' => 'rahasia123',
                'password_confirmation' => 'rahasia123',
            ]);
        }

        // Request ke-6 harus 429
        $res = $this->postJson('/api/register', [
            'name' => 'User 6',
            'username' => 'user6',
            'email' => 'user6@example.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ]);
        $res->assertStatus(429);
    }

    public function test_throttle_forgot_password_returns_429_when_limit_exceeded(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/forgot-password', [
                'email' => 'demo@fintrack.local',
            ]);
        }

        // Request ke-6 harus 429
        $res = $this->postJson('/api/forgot-password', [
            'email' => 'demo@fintrack.local',
        ]);
        $res->assertStatus(429);
    }

    public function test_throttle_reset_password_returns_429_when_limit_exceeded(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/reset-password', [
                'token' => 'invalid-token',
                'email' => 'demo@fintrack.local',
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
            ]);
        }

        // Request ke-6 harus 429
        $res = $this->postJson('/api/reset-password', [
            'token' => 'invalid-token',
            'email' => 'demo@fintrack.local',
            'password' => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ]);
        $res->assertStatus(429);
    }

    public function test_forgot_password_writes_reset_link_to_log_when_log_mailer(): void
    {
        $logFile = storage_path('logs/laravel.log');
        if (file_exists($logFile)) {
            unlink($logFile);
        }

        \Illuminate\Support\Facades\Config::set('mail.default', 'log');

        $res = $this->postJson('/api/forgot-password', [
            'email' => 'demo@fintrack.local',
        ]);

        $res->assertOk()
            ->assertJsonPath('message', 'Jika email Anda terdaftar di sistem kami, instruksi reset kata sandi telah dikirimkan.');

        $this->assertFileExists($logFile);
        $logContent = file_get_contents($logFile);
        $this->assertStringContainsString('Reset Password - FinTrack Financial Management', $logContent);
        $this->assertStringContainsString('reset_token=', $logContent);
    }

    public function test_forgot_password_unregistered_email_returns_identical_message(): void
    {
        $res = $this->postJson('/api/forgot-password', [
            'email' => 'tidakada@example.com',
        ]);

        $res->assertOk()
            ->assertJsonPath('message', 'Jika email Anda terdaftar di sistem kami, instruksi reset kata sandi telah dikirimkan.');
    }

    public function test_forgot_and_reset_password_flow(): void
    {
        $forgotRes = $this->postJson('/api/forgot-password', [
            'email' => 'demo@fintrack.local',
        ]);
        $forgotRes->assertOk();
        $forgotRes->assertJsonMissing(['token', 'reset_url']);
        $forgotRes->assertJsonPath('message', 'Jika email Anda terdaftar di sistem kami, instruksi reset kata sandi telah dikirimkan.');

        // Untuk uji reset password: buat token valid di database
        $plainToken = 'test-secure-reset-token-1234567890';
        \Illuminate\Support\Facades\DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => 'demo@fintrack.local'],
            [
                'token' => \Illuminate\Support\Facades\Hash::make($plainToken),
                'created_at' => now(),
            ]
        );

        $resetRes = $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => 'demo@fintrack.local',
            'password' => 'passwordbaru123',
            'password_confirmation' => 'passwordbaru123',
        ]);
        $resetRes->assertOk();

        // Coba login dengan password baru
        $loginRes = $this->postJson('/api/login', [
            'login' => 'demo@fintrack.local',
            'password' => 'passwordbaru123',
        ]);
        $loginRes->assertOk();
    }

    public function test_reset_password_rejects_expired_token(): void
    {
        $plainToken = 'expired-token-1234567890';
        \Illuminate\Support\Facades\DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => 'demo@fintrack.local'],
            [
                'token' => \Illuminate\Support\Facades\Hash::make($plainToken),
                'created_at' => now()->subMinutes(65), // kedaluwarsa (>60 menit)
            ]
        );

        $res = $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => 'demo@fintrack.local',
            'password' => 'passwordbaru123',
            'password_confirmation' => 'passwordbaru123',
        ]);

        $res->assertStatus(422)
            ->assertJsonValidationErrors(['token']);
    }

    public function test_reset_password_token_cannot_be_used_twice(): void
    {
        $plainToken = 'single-use-token-1234567890';
        \Illuminate\Support\Facades\DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => 'demo@fintrack.local'],
            [
                'token' => \Illuminate\Support\Facades\Hash::make($plainToken),
                'created_at' => now(),
            ]
        );

        // Penggunaan pertama: sukses
        $first = $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => 'demo@fintrack.local',
            'password' => 'passwordbaru123',
            'password_confirmation' => 'passwordbaru123',
        ]);
        $first->assertOk();

        // Penggunaan kedua: harus ditolak (422) karena token sudah dihapus
        $second = $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => 'demo@fintrack.local',
            'password' => 'passwordbaru456',
            'password_confirmation' => 'passwordbaru456',
        ]);
        $second->assertStatus(422)
            ->assertJsonValidationErrors(['token']);
    }

    public function test_state_sync_concurrency_two_puts_with_same_base_version_only_one_succeeds(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();
        $baseVersion = (int) $user->state_version;

        $payload = [
            'base_version' => $baseVersion,
            'pin' => '123456',
            'wallets' => [
                ['name' => 'BCA Utama', 'balance' => 15000000],
            ],
            'transactions' => [
                [
                    'title' => 'Gaji Pokok',
                    'type' => 'income',
                    'category' => 'Gaji',
                    'amount' => 10000000,
                    'wallet' => 'BCA Utama',
                    'date' => '2026-11-12',
                ],
            ],
        ];

        // Request 1 dengan base_version awal -> sukses 200
        $res1 = $this->actingAs($user)->putJson('/api/state', $payload);
        $res1->assertOk();

        // Request 2 dengan base_version yang sama -> gagal 409
        $res2 = $this->actingAs($user)->putJson('/api/state', $payload);
        $res2->assertStatus(409)
            ->assertJsonPath('error', 'VERSION_CONFLICT');
    }

    public function test_state_sync_validates_loose_max_limits_on_wallets(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();

        // 501 dompet melebihi batas max:500
        $oversizedWallets = array_map(fn ($i) => ['name' => "Dompet {$i}", 'balance' => 1000], range(1, 501));

        $payload = [
            'base_version' => (int) $user->state_version,
            'wallets' => $oversizedWallets,
            'transactions' => [],
            'allow_empty' => true,
        ];

        $res = $this->actingAs($user)->putJson('/api/state', $payload);
        $res->assertStatus(422)
            ->assertJsonValidationErrors(['wallets']);
    }

    public function test_destructive_commands_are_prohibited_in_production(): void
    {
        \Illuminate\Support\Facades\DB::prohibitDestructiveCommands(true);

        $this->artisan('migrate:fresh')
            ->expectsOutputToContain('This command is prohibited from running in this environment.')
            ->assertExitCode(\Illuminate\Console\Command::FAILURE);

        \Illuminate\Support\Facades\DB::prohibitDestructiveCommands(false);
    }

    public function test_pin_is_hashed_and_hidden_on_user_serialization(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();

        $this->assertNotEquals('123456', $user->pin);
        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('123456', $user->pin));
        $this->assertArrayNotHasKey('pin', $user->toArray());
    }

    public function test_new_user_without_wallets_gets_zero_balance_utama_wallet(): void
    {
        $user = User::create([
            'name' => 'Tanpa Dompet',
            'username' => 'tanpadompet',
            'email' => 'tanpa@example.com',
            'password' => 'secret123',
        ]);

        $res = $this->actingAs($user)->getJson('/api/state');
        $res->assertOk();
        $wallets = $res->json('wallets');
        $this->assertCount(1, $wallets);
        $this->assertSame('Utama', $wallets[0]['name']);
        $this->assertSame(0, $wallets[0]['balance']);
    }

    public function test_reset_data_requires_valid_password_and_resets_without_dummy_balances(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();

        $missing = $this->actingAs($user)->postJson('/api/reset-data', []);
        $missing->assertStatus(422)->assertJsonValidationErrors(['password']);

        $wrong = $this->actingAs($user)->postJson('/api/reset-data', ['password' => 'salah']);
        $wrong->assertStatus(422)->assertJsonValidationErrors(['password']);

        // Akun memiliki PIN aktif ('123456') -> wajib kirim PIN valid
        $missingPin = $this->actingAs($user)->postJson('/api/reset-data', ['password' => 'fintrack123']);
        $missingPin->assertStatus(422)->assertJsonValidationErrors(['pin']);

        $wrongPin = $this->actingAs($user)->postJson('/api/reset-data', [
            'password' => 'fintrack123',
            'pin' => '000000',
        ]);
        $wrongPin->assertStatus(422)->assertJsonValidationErrors(['pin']);

        $ok = $this->actingAs($user)->postJson('/api/reset-data', [
            'password' => 'fintrack123',
            'pin' => '123456',
        ]);
        $ok->assertOk();
        $this->assertCount(1, $ok->json('wallets'));
        $this->assertSame('Utama', $ok->json('wallets.0.name'));
        $this->assertSame(0, $ok->json('wallets.0.balance'));
        $this->assertEmpty($ok->json('transactions'));

        // Akun tanpa PIN tetap bisa reset hanya dengan password
        $noPinUser = User::create([
            'name' => 'No Pin User',
            'username' => 'nopinuser',
            'email' => 'nopin@example.com',
            'password' => 'secret123',
        ]);
        $noPinUser->wallets()->create(['name' => 'Dompet Lama', 'balance' => 500000]);
        $this->actingAs($noPinUser)->postJson('/api/reset-data', ['password' => 'secret123'])
            ->assertOk()
            ->assertJsonPath('wallets.0.name', 'Utama');
    }

    public function test_transaction_crud_keeps_wallet_initial_balance_unchanged_and_bumps_state_version(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();
        $wallet = $user->wallets()->first();
        $initialBalance = (int) $wallet->balance;
        $initialVersion = (int) $user->state_version;

        $res = $this->actingAs($user)->postJson('/api/transactions', [
            'title' => 'Bonus Proyek',
            'type' => 'income',
            'category' => 'Gaji',
            'amount' => 1000000,
            'wallet_id' => $wallet->id,
            'date' => '2026-11-13',
        ]);

        $res->assertCreated();
        $this->assertSame($initialBalance, (int) $wallet->fresh()->balance);
        $this->assertGreaterThan($initialVersion, (int) $user->fresh()->state_version);
    }

    public function test_state_sync_can_rename_wallet_by_id_without_duplication(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();
        $wallet = $user->wallets()->first();

        $res = $this->actingAs($user)->putJson('/api/state', [
            'base_version' => (int) $user->state_version,
            'pin' => '123456',
            'wallets' => [
                ['id' => $wallet->id, 'name' => 'BCA Renamed', 'balance' => 123456],
            ],
            'transactions' => [
                [
                    'title' => 'Transaksi Tetap Terhubung',
                    'type' => 'expense',
                    'category' => 'Belanja',
                    'amount' => 50000,
                    'wallet' => 'BCA Renamed',
                    'date' => '2026-11-13',
                ],
            ],
        ]);

        $res->assertOk();
        $this->assertDatabaseHas('wallets', [
            'id' => $wallet->id,
            'user_id' => $user->id,
            'name' => 'BCA Renamed',
            'balance' => 123456,
        ]);
    }

    public function test_forgot_password_ignores_untrusted_host_header_and_uses_app_url(): void
    {
        $logFile = storage_path('logs/laravel.log');
        if (file_exists($logFile)) {
            unlink($logFile);
        }

        \Illuminate\Support\Facades\Config::set('app.url', 'https://fintrack.example.com/');
        \Illuminate\Support\Facades\Config::set('mail.default', 'log');

        $res = $this->withHeaders([
            'Host' => 'evil.example',
        ])->postJson('/api/forgot-password', [
            'email' => 'demo@fintrack.local',
        ]);

        $res->assertOk();
        $this->assertFileExists($logFile);

        $logContent = file_get_contents($logFile);
        $this->assertStringContainsString('https://fintrack.example.com/#reset_token=', $logContent);
        $this->assertStringNotContainsString('evil.example', $logContent);
    }

    public function test_users_table_does_not_have_two_factor_column(): void
    {
        $this->assertFalse(\Illuminate\Support\Facades\Schema::hasColumn('users', 'two_factor'));

        $res = $this->postJson('/api/register', [
            'name' => 'Siti Aminah',
            'username' => 'sitiaminah',
            'email' => 'siti@example.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'two_factor' => true,
        ]);

        $res->assertCreated();
        $user = User::where('email', 'siti@example.com')->firstOrFail();
        $this->assertArrayNotHasKey('two_factor', $user->getAttributes());
    }

    public function test_register_requires_exact_six_digit_pin(): void
    {
        foreach (['12345', 'abcdef', '1234567'] as $idx => $invalidPin) {
            $res = $this->postJson('/api/register', [
                'name' => 'Test Pin',
                'username' => "testpin{$idx}",
                'email' => "testpin{$idx}@example.com",
                'password' => 'rahasia123',
                'password_confirmation' => 'rahasia123',
                'pin' => $invalidPin,
            ]);

            $res->assertStatus(422)->assertJsonValidationErrors(['pin']);
        }

        $ok = $this->postJson('/api/register', [
            'name' => 'Valid Pin',
            'username' => 'validpinuser',
            'email' => 'validpin@example.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'pin' => '654321',
        ]);

        $ok->assertCreated();
    }

    public function test_state_sync_rejects_non_ymd_transaction_date(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();

        foreach (['tomorrow', '13-11-2026', '2026/11/13'] as $badDate) {
            $res = $this->actingAs($user)->putJson('/api/state', [
                'base_version' => (int) $user->state_version,
                'wallets' => [['name' => 'BCA Utama', 'balance' => 1000]],
                'transactions' => [[
                    'title' => 'Test',
                    'type' => 'expense',
                    'category' => 'Makan',
                    'amount' => 10000,
                    'date' => $badDate,
                ]],
            ]);

            $res->assertStatus(422)->assertJsonValidationErrors(['transactions.0.date']);
        }
    }

    public function test_monetary_amounts_above_max_are_rejected(): void
    {
        $tooBig = 1000000000000;

        $this->postJson('/api/register', [
            'name' => 'Overflow User',
            'username' => 'overflowuser',
            'email' => 'overflow@example.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'initial_balance' => $tooBig,
        ])->assertStatus(422)->assertJsonValidationErrors(['initial_balance']);

        $user = User::where('email', 'demo@fintrack.local')->first();

        $this->actingAs($user)->putJson('/api/state', [
            'base_version' => (int) $user->state_version,
            'wallets' => [['name' => 'BCA Utama', 'balance' => $tooBig]],
            'transactions' => [[
                'title' => 'Big Tx',
                'type' => 'expense',
                'category' => 'Lainnya',
                'amount' => $tooBig,
                'date' => '2026-11-13',
            ]],
            'budgets' => [['category' => 'Lainnya', 'limit' => $tooBig]],
            'goals' => [['title' => 'Big Goal', 'target' => $tooBig, 'current' => $tooBig]],
        ])->assertStatus(422)->assertJsonValidationErrors([
            'wallets.0.balance',
            'transactions.0.amount',
            'budgets.0.limit',
            'goals.0.target',
            'goals.0.current',
        ]);

        $this->actingAs($user)->postJson('/api/wallets', [
            'name' => 'Big Wallet',
            'balance' => $tooBig,
        ])->assertStatus(422)->assertJsonValidationErrors(['balance']);

        $this->actingAs($user)->postJson('/api/budgets', [
            'category' => 'BigBudget',
            'limit' => $tooBig,
        ])->assertStatus(422)->assertJsonValidationErrors(['limit']);

        $this->actingAs($user)->postJson('/api/goals', [
            'title' => 'BigGoal',
            'target' => $tooBig,
            'current' => $tooBig,
        ])->assertStatus(422)->assertJsonValidationErrors(['target', 'current']);
    }

    public function test_update_profile_requires_current_password_when_email_changes(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();

        // Update nama/telepon tanpa mengubah email -> tidak perlu current_password
        $this->actingAs($user)->putJson('/api/profile', [
            'name' => 'Yoga Updated',
            'email' => 'demo@fintrack.local',
            'phone' => '+62 811 0000 1111',
        ])->assertOk()->assertJsonPath('name', 'Yoga Updated');

        // Ubah email tanpa current_password -> 422
        $this->actingAs($user)->putJson('/api/profile', [
            'name' => 'Yoga Updated',
            'email' => 'new@example.com',
        ])->assertStatus(422)->assertJsonValidationErrors(['current_password']);

        // Ubah email dengan current_password salah -> 422
        $this->actingAs($user)->putJson('/api/profile', [
            'name' => 'Yoga Updated',
            'email' => 'new@example.com',
            'current_password' => 'salah123',
        ])->assertStatus(422)->assertJsonValidationErrors(['current_password']);

        // Ubah email dengan current_password benar -> 200 & tersimpan lowercase
        $this->actingAs($user)->putJson('/api/profile', [
            'name' => 'Yoga Updated',
            'email' => 'NEW@EXAMPLE.COM',
            'current_password' => 'fintrack123',
        ])->assertOk()->assertJsonPath('email', 'new@example.com');
    }

    public function test_authenticated_endpoints_and_state_sync_are_rate_limited(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();

        // /reset-data dibatasi 5 per menit
        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($user)->postJson('/api/reset-data', ['password' => 'salah']);
        }
        $this->actingAs($user)->postJson('/api/reset-data', ['password' => 'salah'])
            ->assertStatus(429);

        // PUT /state dibatasi 20 per menit
        for ($i = 0; $i < 20; $i++) {
            $this->actingAs($user)->putJson('/api/state', ['base_version' => 999, 'wallets' => []]);
        }
        $this->actingAs($user)->putJson('/api/state', ['base_version' => 999, 'wallets' => []])
            ->assertStatus(429);

        // Group auth:sanctum dibatasi 60 per menit (sudah terpakai 26 dari request di atas)
        for ($i = 0; $i < 34; $i++) {
            $this->actingAs($user)->getJson('/api/me');
        }
        $this->actingAs($user)->getJson('/api/me')->assertStatus(429);
    }

    public function test_sanctum_spa_cookie_auth_flow_and_csrf_endpoint(): void
    {
        $this->assertTrue((bool) config('cors.supports_credentials'));
        $this->assertContains('sanctum/csrf-cookie', config('cors.paths'));

        $statefulHeaders = [
            'Origin' => 'http://localhost:8000',
            'Referer' => 'http://localhost:8000/',
        ];

        $csrfRes = $this->withHeaders($statefulHeaders)->getJson('/sanctum/csrf-cookie');
        $csrfRes->assertNoContent()->assertCookie('XSRF-TOKEN');

        $loginRes = $this->withHeaders($statefulHeaders)->postJson('/api/login', [
            'login' => 'demo@fintrack.local',
            'password' => 'fintrack123',
        ]);

        $loginRes->assertOk()
            ->assertJsonPath('user.email', 'demo@fintrack.local')
            ->assertJsonMissingPath('token');

        $sessionCookieName = (string) config('session.cookie');
        $rawSessionCookie = $loginRes->getCookie($sessionCookieName, false);
        $this->assertNotNull($rawSessionCookie);
        $this->assertTrue($rawSessionCookie->isHttpOnly());
        $this->assertSame('lax', strtolower((string) $rawSessionCookie->getSameSite()));

        // Autentikasi permintaan berikutnya murni lewat cookie sesi tanpa header Authorization
        $this->withUnencryptedCookie($sessionCookieName, $rawSessionCookie->getValue())
            ->withHeaders($statefulHeaders)
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('email', 'demo@fintrack.local');

        // Ubah kata sandi pada sesi stateful -> PAT dicabut, sesi aktif tetap bertahan
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $pat = $user->createToken('other-device')->plainTextToken;

        $pwRes = $this->withUnencryptedCookie($sessionCookieName, $rawSessionCookie->getValue())
            ->withHeaders($statefulHeaders)
            ->putJson('/api/password', [
                'current_password' => 'fintrack123',
                'password' => 'passwordbaru123',
                'password_confirmation' => 'passwordbaru123',
            ]);
        $pwRes->assertOk();
        $this->assertDatabaseMissing('personal_access_tokens', ['name' => 'other-device']);
        unset($pat);

        $rotatedCookie = $pwRes->getCookie($sessionCookieName, false) ?? $rawSessionCookie;
        $this->app['auth']->forgetGuards();
        $this->withUnencryptedCookie($sessionCookieName, $rotatedCookie->getValue())
            ->withHeaders($statefulHeaders)
            ->getJson('/api/me')
            ->assertOk();

        // Logout membatalkan sesi cookie
        $logoutRes = $this->withUnencryptedCookie($sessionCookieName, $rotatedCookie->getValue())
            ->withHeaders($statefulHeaders)
            ->postJson('/api/logout');
        $logoutRes->assertOk();

        $afterLogoutCookie = $logoutRes->getCookie($sessionCookieName, false) ?? $rotatedCookie;
        $this->app['auth']->forgetGuards();
        $this->withUnencryptedCookie($sessionCookieName, $afterLogoutCookie->getValue())
            ->withHeaders($statefulHeaders)
            ->getJson('/api/me')
            ->assertStatus(401);
    }

    public function test_security_headers_and_trusted_proxy_warning_in_production(): void
    {
        $prevEnv = app()->environment();
        $prevTrusted = config('app.trusted_proxies');
        $prevUrl = config('app.url');

        try {
            app()->detectEnvironment(fn () => 'production');
            config([
                'app.trusted_proxies' => '',
                'app.url' => 'https://fintrack.example.com',
            ]);
            \Illuminate\Support\Facades\Cache::forget('fintrack:warn:untrusted-proxy-headers');
            \Illuminate\Support\Facades\Log::spy();

            $res = $this->withHeaders([
                'X-Forwarded-For' => '203.0.113.10',
                'X-Forwarded-Proto' => 'https',
            ])->getJson('http://fintrack.example.com/up');

            $res->assertOk()
                ->assertHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
            $this->assertStringContainsString(
                'upgrade-insecure-requests',
                (string) $res->headers->get('Content-Security-Policy')
            );

            \Illuminate\Support\Facades\Log::shouldHaveReceived('warning')->once();
        } finally {
            app()->detectEnvironment(fn () => $prevEnv);
            config([
                'app.trusted_proxies' => $prevTrusted,
                'app.url' => $prevUrl,
            ]);
            \Illuminate\Http\Request::setTrustedHosts([]);
            \Illuminate\Http\Middleware\TrustHosts::flushState();
        }
    }

    public function test_security_headers_are_present_on_responses(): void
    {
        $res = $this->getJson('/up');

        $res->assertOk()
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

        $csp = (string) $res->headers->get('Content-Security-Policy');
        $this->assertStringContainsString("default-src 'self'", $csp);
        $this->assertStringContainsString("script-src 'self'", $csp);
        $this->assertStringContainsString("object-src 'none'", $csp);
        $this->assertStringContainsString("frame-src 'none'", $csp);
        $this->assertStringContainsString("frame-ancestors 'none'", $csp);
        $this->assertStringNotContainsString('fonts.googleapis.com', $csp);
        $this->assertStringNotContainsString('fonts.gstatic.com', $csp);
    }

    public function test_sanctum_prune_expired_command_is_scheduled(): void
    {
        $schedule = app(\Illuminate\Console\Scheduling\Schedule::class);
        $events = collect($schedule->events())->map(fn ($event) => $event->command);

        $this->assertTrue(
            $events->contains(fn ($cmd) => is_string($cmd) && str_contains($cmd, 'sanctum:prune-expired'))
        );
    }

    public function test_trust_proxies_middleware_is_registered(): void
    {
        $router = app(\Illuminate\Contracts\Http\Kernel::class);
        $this->assertTrue($router->hasMiddleware(\Illuminate\Http\Middleware\TrustProxies::class));
    }

    public function test_login_rate_limiter_locks_per_account_and_ip_without_blocking_other_users(): void
    {
        $other = User::create([
            'name' => 'Other User',
            'username' => 'otheruser',
            'email' => 'other@example.com',
            'password' => 'rahasia123',
        ]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', [
                'login' => 'demo@fintrack.local',
                'password' => 'wrong-pass',
            ])->assertStatus(422);
        }

        $this->postJson('/api/login', [
            'login' => 'demo@fintrack.local',
            'password' => 'fintrack123',
        ])->assertStatus(429);

        $this->postJson('/api/login', [
            'login' => $other->email,
            'password' => 'rahasia123',
        ])->assertOk();
    }

    public function test_email_verification_is_removed_and_register_sends_no_verification_email(): void
    {
        \Illuminate\Support\Facades\Notification::fake();

        $res = $this->postJson('/api/register', [
            'name' => 'No Verif User',
            'username' => 'noverifuser',
            'email' => 'noverif@example.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ]);

        $res->assertCreated();
        $user = User::where('email', 'noverif@example.com')->firstOrFail();

        \Illuminate\Support\Facades\Notification::assertNotSentTo(
            $user,
            \Illuminate\Auth\Notifications\VerifyEmail::class
        );

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/email/verification-notification')
            ->assertNotFound();

        $this->getJson('/api/email/verify/' . $user->id . '/' . sha1($user->email))
            ->assertNotFound();
    }

    public function test_delete_account_requires_valid_password_and_removes_all_user_data(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $userId = $user->id;
        $token = $user->createToken('test-delete')->plainTextToken;

        $this->withToken($token)->deleteJson('/api/account', [
            'password' => 'salah-password',
        ])->assertStatus(422)->assertJsonValidationErrors(['password']);

        // Akun memiliki PIN aktif ('123456') -> wajib kirim PIN valid
        $this->withToken($token)->deleteJson('/api/account', [
            'password' => 'fintrack123',
        ])->assertStatus(422)->assertJsonValidationErrors(['pin']);

        $this->withToken($token)->deleteJson('/api/account', [
            'password' => 'fintrack123',
            'pin' => '999999',
        ])->assertStatus(422)->assertJsonValidationErrors(['pin']);

        $this->withToken($token)->deleteJson('/api/account', [
            'password' => 'fintrack123',
            'pin' => '123456',
        ])->assertOk();

        $this->assertDatabaseMissing('users', ['id' => $userId]);
        $this->assertDatabaseMissing('wallets', ['user_id' => $userId]);
        $this->assertDatabaseMissing('transactions', ['user_id' => $userId]);
        $this->assertDatabaseMissing('budgets', ['user_id' => $userId]);
        $this->assertDatabaseMissing('goals', ['user_id' => $userId]);
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $userId]);
    }

    public function test_preferences_endpoint_persists_user_preferences_and_validates_ratio_sum(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', [
                'preferences' => [
                    'ratio_needs' => 60,
                    'ratio_wants' => 30,
                    'ratio_savings' => 20,
                ],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['preferences.ratio_needs']);

        $res = $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', [
                'currency' => 'IDR',
                'payday_cycle' => 1,
                'privacy_mode' => true,
                'preferences' => [
                    'number_format' => 'comma',
                    'ratio_needs' => 55,
                    'ratio_wants' => 25,
                    'ratio_savings' => 20,
                    'notify_budget_80' => false,
                    'notify_low_balance' => true,
                ],
            ]);

        $res->assertOk()
            ->assertJsonPath('currency', 'IDR')
            ->assertJsonPath('payday_cycle', 1)
            ->assertJsonPath('privacy_mode', true)
            ->assertJsonPath('preferences.number_format', 'comma')
            ->assertJsonPath('preferences.ratio_needs', 55)
            ->assertJsonPath('preferences.notify_budget_80', false)
            ->assertJsonPath('preferences.notify_low_balance', true);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('preferences.ratio_savings', 20)
            ->assertJsonPath('privacy_mode', true);
    }

    public function test_goal_rejects_current_exceeding_target_in_crud_and_state_sync(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/goals', [
                'title' => 'Over Target Goal',
                'target' => 1000000,
                'current' => 1500000,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['current']);

        $state = $this->actingAs($user, 'sanctum')->getJson('/api/state')->json();

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => $state['state_version'],
                'wallets' => $state['wallets'],
                'transactions' => $state['transactions'],
                'budgets' => $state['budgets'],
                'goals' => [
                    ['title' => 'Over Target Sync', 'target' => 500000, 'current' => 700000],
                ],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['goals.0.current']);
    }

    public function test_transactions_endpoint_paginates_and_escapes_like_wildcards(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $wallet = $user->wallets()->firstOrFail();

        $user->transactions()->create([
            'wallet_id' => $wallet->id,
            'title' => '100% Bonus',
            'type' => 'income',
            'category' => 'Bonus',
            'amount' => 100000,
            'date' => '2026-05-01',
        ]);
        $user->transactions()->create([
            'wallet_id' => $wallet->id,
            'title' => 'Normal Lunch',
            'type' => 'expense',
            'category' => 'Makan',
            'amount' => 25000,
            'date' => '2026-05-02',
        ]);
        $user->transactions()->create([
            'wallet_id' => $wallet->id,
            'title' => 'Underscore_Item',
            'type' => 'expense',
            'category' => 'Belanja',
            'amount' => 30000,
            'date' => '2026-05-03',
        ]);

        $paged = $this->actingAs($user, 'sanctum')
            ->getJson('/api/transactions?per_page=2')
            ->assertOk()
            ->assertJsonStructure([
                'data',
                'links',
                'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            ]);
        $this->assertCount(2, $paged->json('data'));

        $percentSearch = $this->actingAs($user, 'sanctum')
            ->getJson('/api/transactions?q=' . urlencode('%'))
            ->assertOk();
        $titlesPercent = array_column($percentSearch->json('data'), 'title');
        $this->assertEquals(['100% Bonus'], $titlesPercent);

        $underscoreSearch = $this->actingAs($user, 'sanctum')
            ->getJson('/api/transactions?q=_')
            ->assertOk();
        $titlesUnderscore = array_column($underscoreSearch->json('data'), 'title');
        $this->assertEquals(['Underscore_Item'], $titlesUnderscore);

        $caseInsensitiveSearch = $this->actingAs($user, 'sanctum')
            ->getJson('/api/transactions?q=' . urlencode('normal lunch'))
            ->assertOk();
        $titlesCase = array_column($caseInsensitiveSearch->json('data'), 'title');
        $this->assertEquals(['Normal Lunch'], $titlesCase);
    }

    public function test_state_sync_allows_empty_transactions_with_allow_empty_true(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $this->assertGreaterThan(0, $user->transactions()->count());

        $state = $this->actingAs($user, 'sanctum')->getJson('/api/state')->json();

        $res = $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => $state['state_version'],
                'allow_empty' => true,
                'pin' => '123456',
                'wallets' => $state['wallets'],
                'transactions' => [],
                'budgets' => $state['budgets'],
                'goals' => $state['goals'],
            ]);

        $res->assertOk();
        $this->assertCount(0, $res->json('transactions'));
        $this->assertSame(0, $user->transactions()->count());
    }

    public function test_state_sync_rejects_duplicate_wallet_names_and_handles_wallet_rename(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $state = $this->actingAs($user, 'sanctum')->getJson('/api/state')->json();
        $wallets = $state['wallets'];

        // 1. Duplikasi nama dompet (case-insensitive) ditolak 422 bukan 500
        $dupWallets = $wallets;
        $dupWallets[1]['name'] = strtolower($dupWallets[0]['name']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => $state['state_version'],
                'pin' => '123456',
                'wallets' => $dupWallets,
                'transactions' => $state['transactions'],
                'budgets' => $state['budgets'],
                'goals' => $state['goals'],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['wallets.1.name']);

        // 2. Rename dompet yang sudah ada ke nama baru berhasil tanpa error
        $freshState = $this->actingAs($user, 'sanctum')->getJson('/api/state')->json();
        $renamedWallets = $freshState['wallets'];
        $oldName = $renamedWallets[0]['name'];
        $renamedWallets[0]['name'] = 'BCA Baru Renamed';
        $updatedTx = array_map(
            fn ($t) => $t['wallet'] === $oldName ? array_merge($t, ['wallet' => 'BCA Baru Renamed']) : $t,
            $freshState['transactions']
        );

        $renameRes = $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => $freshState['state_version'],
                'pin' => '123456',
                'wallets' => $renamedWallets,
                'transactions' => $updatedTx,
                'budgets' => $freshState['budgets'],
                'goals' => $freshState['goals'],
            ]);

        $renameRes->assertOk();
        $this->assertDatabaseHas('wallets', [
            'id' => $renamedWallets[0]['id'],
            'user_id' => $user->id,
            'name' => 'BCA Baru Renamed',
        ]);
    }

    public function test_state_sync_matches_wallet_names_case_insensitively(): void
    {
        $user = User::create([
            'name' => 'Case Wallet User',
            'username' => 'casewalletuser',
            'email' => 'casewallet@example.com',
            'password' => 'rahasia123',
        ]);
        $bcaWallet = $user->wallets()->create(['name' => 'BCA Utama', 'balance' => 100000]);
        $mandiriWallet = $user->wallets()->create(['name' => 'Mandiri Prioritas', 'balance' => 200000]);

        $res = $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => (int) ($user->state_version ?? 1),
                'wallets' => [
                    ['name' => 'bca utama', 'balance' => 999000],
                    ['id' => $mandiriWallet->id, 'name' => 'Mandiri Prioritas', 'balance' => 500000],
                ],
                'transactions' => [
                    [
                        'title' => 'Kopi Pagi',
                        'type' => 'expense',
                        'category' => 'Makanan',
                        'amount' => 25000,
                        'wallet' => 'mandiri prioritas',
                        'date' => '2026-11-22',
                    ],
                ],
            ]);

        $res->assertOk();

        $this->assertSame(2, $user->wallets()->count());
        $this->assertDatabaseHas('wallets', [
            'id' => $bcaWallet->id,
            'user_id' => $user->id,
            'name' => 'bca utama',
            'balance' => 999000,
        ]);

        $tx = $user->transactions()->where('title', 'Kopi Pagi')->firstOrFail();
        $this->assertSame($mandiriWallet->id, $tx->wallet_id);
    }

    public function test_disabling_privacy_mode_requires_valid_pin_when_user_has_pin(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();

        // Aktifkan privacy_mode terlebih dahulu
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', ['privacy_mode' => true])
            ->assertOk()
            ->assertJsonPath('privacy_mode', true);

        // Nonaktifkan tanpa PIN -> harus ditolak 422 pada field pin
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', ['privacy_mode' => false])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['pin']);
        $this->assertTrue((bool) $user->fresh()->privacy_mode);

        // Nonaktifkan dengan PIN salah -> harus ditolak 422 pada field pin
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', ['privacy_mode' => false, 'pin' => '000000'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['pin']);
        $this->assertTrue((bool) $user->fresh()->privacy_mode);

        // Nonaktifkan dengan PIN valid ('123456') -> berhasil 200
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', ['privacy_mode' => false, 'pin' => '123456'])
            ->assertOk()
            ->assertJsonPath('privacy_mode', false);
        $this->assertFalse((bool) $user->fresh()->privacy_mode);
    }

    public function test_public_auth_routes_use_isolated_rate_limit_buckets(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/forgot-password', [
                'email' => 'demo@fintrack.local',
            ])->assertOk();
        }

        // Request ke-6 pada bucket forgot-password kena 429
        $this->postJson('/api/forgot-password', [
            'email' => 'demo@fintrack.local',
        ])->assertStatus(429);

        // Bucket reset-password dan register tetap independen (tidak kena 429)
        $this->postJson('/api/reset-password', [
            'token' => 'invalid-token',
            'email' => 'demo@fintrack.local',
            'password' => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ])->assertStatus(422);

        $this->postJson('/api/register', [
            'name' => 'Bucket User',
            'username' => 'bucketuser1',
            'email' => 'bucketuser1@example.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ])->assertCreated();
    }

    public function test_can_disable_pin_with_valid_current_password(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $this->assertNotEmpty($user->pin);

        // Password salah -> ditolak 422
        $this->actingAs($user, 'sanctum')
            ->deleteJson('/api/pin', ['current_password' => 'salah123'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['current_password']);
        $this->assertNotEmpty($user->fresh()->pin);

        // Password benar -> PIN dihapus & has_pin false
        $this->actingAs($user, 'sanctum')
            ->deleteJson('/api/pin', ['current_password' => 'fintrack123'])
            ->assertOk()
            ->assertJsonPath('has_pin', false);
        $this->assertNull($user->fresh()->pin);
    }

    public function test_state_sync_removes_deleted_wallets_whose_transactions_were_removed_in_same_sync(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $bca = $user->wallets()->where('name', 'BCA Utama')->firstOrFail();
        $mandiri = $user->wallets()->where('name', 'Mandiri Prioritas')->firstOrFail();

        $res = $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => (int) $user->state_version,
                'pin' => '123456',
                'wallets' => [
                    ['id' => $bca->id, 'name' => 'BCA Utama', 'balance' => 14500000],
                    ['id' => $mandiri->id, 'name' => 'Mandiri Prioritas', 'balance' => 8200000],
                ],
                'transactions' => [
                    [
                        'title' => 'Saldo Tersisa',
                        'type' => 'income',
                        'category' => 'Gaji',
                        'amount' => 1000000,
                        'wallet' => 'BCA Utama',
                        'date' => '2026-11-22',
                    ],
                ],
            ]);

        $res->assertOk();
        $this->assertCount(2, $res->json('wallets'));
        $this->assertSame(2, $user->wallets()->count());
        $this->assertDatabaseMissing('wallets', [
            'user_id' => $user->id,
            'name' => 'GoPay / E-Wallet',
        ]);
        $this->assertDatabaseMissing('wallets', [
            'user_id' => $user->id,
            'name' => 'Uang Tunai (Cash)',
        ]);
    }

    public function test_granular_crud_endpoints_expose_x_state_version_and_resolve_wallet_name(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $initialVersion = (int) $user->state_version;

        // 1. Create transaction via wallet name (case-insensitive)
        $txRes = $this->actingAs($user, 'sanctum')->postJson('/api/transactions', [
            'title' => 'Granular Kopi',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 35000,
            'wallet' => 'mandiri prioritas',
            'date' => '2026-11-22',
        ]);
        $txRes->assertCreated();
        $txVersion = (int) $txRes->headers->get('X-State-Version');
        $this->assertSame($initialVersion + 1, $txVersion);
        $this->assertSame('Mandiri Prioritas', $txRes->json('data.wallet'));

        $txId = $txRes->json('data.id');

        // 2. Update transaction bumps X-State-Version
        $txUpdate = $this->actingAs($user, 'sanctum')->putJson("/api/transactions/{$txId}", [
            'title' => 'Granular Kopi Update',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 45000,
            'wallet' => 'bca utama',
            'date' => '2026-11-22',
        ]);
        $txUpdate->assertOk();
        $this->assertSame($txVersion + 1, (int) $txUpdate->headers->get('X-State-Version'));

        // 3. Create wallet, budget, and goal bump X-State-Version
        $wRes = $this->actingAs($user, 'sanctum')->postJson('/api/wallets', [
            'name' => 'Tabungan Baru',
            'balance' => 100000,
        ]);
        $wRes->assertCreated();
        $wVersion = (int) $wRes->headers->get('X-State-Version');
        $this->assertSame($txVersion + 2, $wVersion);

        $bRes = $this->actingAs($user, 'sanctum')->postJson('/api/budgets', [
            'category' => 'Hiburan',
            'limit' => 500000,
        ]);
        $bRes->assertCreated();
        $bVersion = (int) $bRes->headers->get('X-State-Version');
        $this->assertSame($wVersion + 1, $bVersion);

        $gRes = $this->actingAs($user, 'sanctum')->postJson('/api/goals', [
            'title' => 'Kamera Mirrorless',
            'target' => 12000000,
            'current' => 2000000,
        ]);
        $gRes->assertCreated();
        $this->assertSame($bVersion + 1, (int) $gRes->headers->get('X-State-Version'));

        // 4. Delete transaction bumps X-State-Version
        $delRes = $this->actingAs($user, 'sanctum')->deleteJson("/api/transactions/{$txId}");
        $delRes->assertNoContent();
        $this->assertSame($bVersion + 2, (int) $delRes->headers->get('X-State-Version'));
    }

    public function test_logout_revokes_current_token_only(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $tokenA = $user->createToken('device-a')->plainTextToken;
        $tokenB = $user->createToken('device-b')->plainTextToken;

        $this->withToken($tokenA)
            ->postJson('/api/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Berhasil keluar.');

        $this->assertEquals(1, $user->tokens()->count());
        $this->assertFalse($user->tokens()->where('name', 'device-a')->exists());
        $this->assertTrue($user->tokens()->where('name', 'device-b')->exists());

        app('auth')->forgetGuards();
        $this->withToken($tokenA)->getJson('/api/me')->assertStatus(401);

        app('auth')->forgetGuards();
        $this->withToken($tokenB)->getJson('/api/me')->assertOk();
    }

    public function test_can_update_and_verify_pin_with_validation(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/pin', [
                'current_password' => 'salah123',
                'pin' => '654321',
                'pin_confirmation' => '654321',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['current_password']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/pin', [
                'current_password' => 'fintrack123',
                'pin' => '12345',
                'pin_confirmation' => '12345',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['pin']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/pin', [
                'current_password' => 'fintrack123',
                'pin' => '654321',
                'pin_confirmation' => '654321',
            ])
            ->assertOk()
            ->assertJsonPath('has_pin', true);

        $freshPin = $user->fresh()->pin;
        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('654321', $freshPin));
        $this->assertFalse(\Illuminate\Support\Facades\Hash::check('123456', $freshPin));

        $user->update(['privacy_mode' => true]);

        $this->actingAs($user->fresh(), 'sanctum')
            ->putJson('/api/preferences', ['privacy_mode' => false, 'pin' => '000000'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['pin']);

        $this->actingAs($user->fresh(), 'sanctum')
            ->putJson('/api/preferences', ['privacy_mode' => false, 'pin' => '654321'])
            ->assertOk()
            ->assertJsonPath('privacy_mode', false);

        // Endpoint legacy /api/verify-pin sudah dihapus
        $this->actingAs($user->fresh(), 'sanctum')
            ->postJson('/api/verify-pin', ['pin' => '654321'])
            ->assertNotFound();
    }

    public function test_verify_pin_is_rate_limited_after_5_attempts_across_pin_endpoints(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $user->update(['privacy_mode' => true]);

        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($user, 'sanctum')
                ->putJson('/api/preferences', ['privacy_mode' => false, 'pin' => '000000'])
                ->assertStatus(422)
                ->assertJsonValidationErrors(['pin']);
        }

        // Percobaan ke-6 pada /api/preferences terkunci 429
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', ['privacy_mode' => false, 'pin' => '123456'])
            ->assertStatus(429)
            ->assertJsonStructure(['message', 'retry_after']);

        // Kunci PIN terpusat juga berlaku pada /api/reset-data meski password & PIN benar
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/reset-data', ['password' => 'fintrack123', 'pin' => '123456'])
            ->assertStatus(429)
            ->assertJsonStructure(['message', 'retry_after']);
    }

    public function test_reset_password_revokes_tokens_and_clears_password_lockout(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $oldToken = $user->createToken('old-device')->plainTextToken;

        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($user, 'sanctum')
                ->putJson('/api/pin', [
                    'current_password' => 'salah123',
                    'pin' => '654321',
                    'pin_confirmation' => '654321',
                ])
                ->assertStatus(422);
        }

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/pin', [
                'current_password' => 'fintrack123',
                'pin' => '654321',
                'pin_confirmation' => '654321',
            ])
            ->assertStatus(429)
            ->assertJsonStructure(['message', 'retry_after']);

        $plainToken = 'reset-clears-lockout-token-1234567890';
        \Illuminate\Support\Facades\DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $user->email],
            [
                'token' => \Illuminate\Support\Facades\Hash::make($plainToken),
                'created_at' => now(),
            ]
        );

        $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => $user->email,
            'password' => 'passwordbaru123',
            'password_confirmation' => 'passwordbaru123',
        ])->assertOk();

        // Token lama harus tercabut dan baris reset token terhapus
        $this->assertSame(0, $user->tokens()->count());
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $user->email]);
        app('auth')->forgetGuards();
        $this->withToken($oldToken)->getJson('/api/me')->assertStatus(401);

        // Lockout password-attempt:{user_id} ikut dibersihkan setelah reset berhasil
        $this->actingAs($user->fresh(), 'sanctum')
            ->putJson('/api/pin', [
                'current_password' => 'passwordbaru123',
                'pin' => '654321',
                'pin_confirmation' => '654321',
            ])
            ->assertOk()
            ->assertJsonPath('has_pin', true);
    }

    public function test_wallet_crud_index_and_delete_rules_including_idor(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/wallets')
            ->assertOk()
            ->assertJsonCount(4)
            ->assertJsonStructure([['id', 'name', 'balance']]);

        $walletWithTx = $user->wallets()->where('name', 'BCA Utama')->firstOrFail();
        $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/wallets/{$walletWithTx->id}")
            ->assertStatus(422);
        $this->assertDatabaseHas('wallets', ['id' => $walletWithTx->id]);

        $emptyWallet = $user->wallets()->where('name', 'Uang Tunai (Cash)')->firstOrFail();
        $version = (int) $user->state_version;
        $delRes = $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/wallets/{$emptyWallet->id}");
        $delRes->assertNoContent();
        $this->assertSame($version + 1, (int) $delRes->headers->get('X-State-Version'));
        $this->assertDatabaseMissing('wallets', ['id' => $emptyWallet->id]);

        $userB = User::create([
            'name' => 'Korban Wallet Delete',
            'username' => 'walletkorban',
            'email' => 'walletkorban@example.com',
            'password' => 'secret123',
        ]);
        $walletB = $userB->wallets()->create(['name' => 'Dompet B', 'balance' => 500000]);

        $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/wallets/{$walletB->id}")
            ->assertStatus(403);
        $this->assertDatabaseHas('wallets', ['id' => $walletB->id]);
    }

    public function test_transaction_show_and_delete_enforce_ownership(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $txA = $user->transactions()->firstOrFail();

        $this->actingAs($user, 'sanctum')
            ->getJson("/api/transactions/{$txA->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $txA->id)
            ->assertJsonStructure(['data' => ['id', 'title', 'type', 'category', 'amount', 'wallet_id', 'wallet', 'date']]);

        $userB = User::create([
            'name' => 'Korban Tx Show Delete',
            'username' => 'txkorban',
            'email' => 'txkorban@example.com',
            'password' => 'secret123',
        ]);
        $walletB = $userB->wallets()->create(['name' => 'Dompet Tx B', 'balance' => 500000]);
        $txB = $userB->transactions()->create([
            'wallet_id' => $walletB->id,
            'title' => 'Transaksi Rahasia B',
            'type' => 'expense',
            'category' => 'Belanja',
            'amount' => 50000,
            'date' => '2026-11-22',
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson("/api/transactions/{$txB->id}")
            ->assertStatus(403);

        $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/transactions/{$txB->id}")
            ->assertStatus(403);
        $this->assertDatabaseHas('transactions', ['id' => $txB->id]);
    }

    public function test_budget_crud_index_update_delete_and_idor(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $budgetA = $user->budgets()->firstOrFail();

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/budgets')
            ->assertOk()
            ->assertJsonCount(4, 'data');

        $v0 = (int) $user->state_version;
        $updateRes = $this->actingAs($user, 'sanctum')
            ->putJson("/api/budgets/{$budgetA->id}", [
                'category' => 'Makanan & Minuman',
                'limit' => 3500000,
            ]);
        $updateRes->assertOk()
            ->assertJsonPath('data.category', 'Makanan & Minuman')
            ->assertJsonPath('data.limit', 3500000);
        $this->assertSame($v0 + 1, (int) $updateRes->headers->get('X-State-Version'));

        $delRes = $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/budgets/{$budgetA->id}");
        $delRes->assertNoContent();
        $this->assertSame($v0 + 2, (int) $delRes->headers->get('X-State-Version'));
        $this->assertDatabaseMissing('budgets', ['id' => $budgetA->id]);

        $userB = User::create([
            'name' => 'Korban Budget Delete',
            'username' => 'budgetkorban',
            'email' => 'budgetkorban@example.com',
            'password' => 'secret123',
        ]);
        $budgetB = $userB->budgets()->create([
            'category' => 'Kategori Rahasia B',
            'limit_amount' => 1000000,
        ]);

        $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/budgets/{$budgetB->id}")
            ->assertStatus(403);
        $this->assertDatabaseHas('budgets', ['id' => $budgetB->id]);
    }

    public function test_goal_crud_index_update_delete_and_idor(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $goalA = $user->goals()->firstOrFail();

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/goals')
            ->assertOk()
            ->assertJsonCount(3)
            ->assertJsonStructure([['id', 'title', 'target', 'current']]);

        $v0 = (int) $user->state_version;
        $updateRes = $this->actingAs($user, 'sanctum')
            ->putJson("/api/goals/{$goalA->id}", [
                'title' => 'MacBook Pro M4',
                'target' => 40000000,
                'current' => 25000000,
            ]);
        $updateRes->assertOk()
            ->assertJsonPath('title', 'MacBook Pro M4')
            ->assertJsonPath('current', 25000000);
        $this->assertSame($v0 + 1, (int) $updateRes->headers->get('X-State-Version'));

        $delRes = $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/goals/{$goalA->id}");
        $delRes->assertNoContent();
        $this->assertSame($v0 + 2, (int) $delRes->headers->get('X-State-Version'));
        $this->assertDatabaseMissing('goals', ['id' => $goalA->id]);

        $userB = User::create([
            'name' => 'Korban Goal Delete',
            'username' => 'goalkorban',
            'email' => 'goalkorban@example.com',
            'password' => 'secret123',
        ]);
        $goalB = $userB->goals()->create([
            'title' => 'Target Rahasia B',
            'target' => 10000000,
            'current' => 2000000,
        ]);

        $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/goals/{$goalB->id}")
            ->assertStatus(403);
        $this->assertDatabaseHas('goals', ['id' => $goalB->id]);
    }

    public function test_budget_update_rejects_changing_category_to_existing_other_budget_case_insensitively(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $makanan = $user->budgets()->where('category', 'Makanan')->firstOrFail();
        $belanja = $user->budgets()->where('category', 'Belanja')->firstOrFail();

        $res = $this->actingAs($user, 'sanctum')
            ->putJson("/api/budgets/{$belanja->id}", [
                'category' => '  makanan  ',
                'limit' => 9999999,
            ]);

        $res->assertStatus(422)
            ->assertJsonValidationErrors(['category']);

        $this->assertSame(3000000, (int) $makanan->fresh()->limit_amount);
        $this->assertSame('Belanja', $belanja->fresh()->category);
        $this->assertSame(2500000, (int) $belanja->fresh()->limit_amount);
    }

    public function test_register_profile_wallet_and_budget_normalize_case_and_trim_before_unique_check(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Duplikat Case User',
            'username' => '  YOGAMAYS  ',
            'email' => '  DEMO@FINTRACK.LOCAL  ',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['username', 'email']);

        $other = User::create([
            'name' => 'Other Profile User',
            'username' => 'otherprofile',
            'email' => 'otherprofile@example.com',
            'password' => 'rahasia123',
        ]);

        $this->actingAs($other, 'sanctum')
            ->putJson('/api/profile', [
                'name' => 'Other Profile User',
                'email' => '  DEMO@FINTRACK.LOCAL  ',
                'current_password' => 'rahasia123',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email']);

        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $mandiri = $user->wallets()->where('name', 'Mandiri Prioritas')->firstOrFail();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets', [
                'name' => '  bca utama  ',
                'balance' => 100000,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/wallets/{$mandiri->id}", [
                'name' => '  bca utama  ',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/budgets', [
                'category' => '  makanan  ',
                'limit' => 1000000,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['category']);
    }

    public function test_state_sync_put_returns_fresh_x_state_version_header_matching_body(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $state = $this->actingAs($user, 'sanctum')->getJson('/api/state')->json();
        $v0 = (int) $state['state_version'];

        $res = $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => $v0,
                'pin' => '123456',
                'wallets' => $state['wallets'],
                'transactions' => $state['transactions'],
                'budgets' => $state['budgets'],
                'goals' => $state['goals'],
            ]);

        $res->assertOk()
            ->assertJsonPath('state_version', $v0 + 1);
        $this->assertSame($v0 + 1, (int) $res->headers->get('X-State-Version'));

        // Konflik versi (409) juga mengembalikan X-State-Version terbaru
        $conflictRes = $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => $v0,
                'pin' => '123456',
                'wallets' => $state['wallets'],
                'transactions' => $state['transactions'],
                'budgets' => $state['budgets'],
                'goals' => $state['goals'],
            ]);

        $conflictRes->assertStatus(409)
            ->assertJsonPath('current_version', $v0 + 1);
        $this->assertSame($v0 + 1, (int) $conflictRes->headers->get('X-State-Version'));
    }

    public function test_check_availability_endpoint_is_removed_and_register_enforces_unique(): void
    {
        $this->getJson('/api/check-availability?username=yogamays')->assertNotFound();

        $this->postJson('/api/register', [
            'name' => 'Duplicate User',
            'username' => 'YOGAMAYS',
            'email' => 'DEMO@fintrack.local',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['username', 'email']);
    }

    public function test_register_and_preferences_reject_unsupported_currency_codes(): void
    {
        foreach (['GBP', 'SGD', 'INVALID'] as $badCurrency) {
            $this->postJson('/api/register', [
                'name' => 'Invalid Currency User',
                'username' => 'invalidcurr_' . strtolower($badCurrency),
                'email' => 'invalidcurr_' . strtolower($badCurrency) . '@example.com',
                'password' => 'rahasia123',
                'password_confirmation' => 'rahasia123',
                'currency' => $badCurrency,
            ])->assertStatus(422)
                ->assertJsonValidationErrors(['currency']);
        }

        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        foreach (['GBP', 'SGD', 'INVALID', 'XYZ'] as $badCurrency) {
            $this->actingAs($user, 'sanctum')->putJson('/api/preferences', [
                'currency' => $badCurrency,
            ])->assertStatus(422)
                ->assertJsonValidationErrors(['currency']);
        }

        foreach (['USD', 'CNY', 'JPY', 'EUR', 'IDR'] as $validCurrency) {
            $this->actingAs($user, 'sanctum')->putJson('/api/preferences', [
                'currency' => $validCurrency,
            ])->assertOk()
                ->assertJsonPath('currency', $validCurrency);
        }

        $this->assertFalse(\App\Support\MoneyAmount::allowsDecimals('IDR'));
        $this->assertFalse(\App\Support\MoneyAmount::allowsDecimals('JPY'));
        $this->assertTrue(\App\Support\MoneyAmount::allowsDecimals('USD'));
        $this->assertTrue(\App\Support\MoneyAmount::allowsDecimals('CNY'));
        $this->assertTrue(\App\Support\MoneyAmount::allowsDecimals('EUR'));
        $this->assertSame(1235, \App\Support\MoneyAmount::round(1234.6, 'JPY'));
        $this->assertSame(12.35, \App\Support\MoneyAmount::round(12.346, 'CNY'));
    }

    public function test_state_sync_remaps_old_backup_wallet_ids_and_stale_ids_safely(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();

        // Reset akun terlebih dahulu sehingga ID dompet lama sudah terhapus
        $reset = $this->actingAs($user, 'sanctum')->postJson('/api/reset-data', [
            'password' => 'fintrack123',
            'pin' => '123456',
        ]);
        $reset->assertOk();

        $freshState = $this->actingAs($user, 'sanctum')->getJson('/api/state')->json();

        // Simulasi impor backup JSON dengan wallet_id lama (9991, 9992) dan transaksi tanpa nama wallet + 1 stale ID (88888)
        $res = $this->actingAs($user, 'sanctum')->putJson('/api/state', [
            'base_version' => (int) $freshState['state_version'],
            'pin' => '123456',
            'wallets' => [
                ['id' => 9991, 'name' => 'Dompet Backup A', 'balance' => 1000000],
                ['id' => 9992, 'name' => 'Dompet Backup B', 'balance' => 250000],
            ],
            'transactions' => [
                [
                    'title' => 'Tx via old payload wallet_id',
                    'type' => 'expense',
                    'category' => 'Makanan',
                    'amount' => 45000,
                    'wallet_id' => 9992,
                    'wallet' => '',
                    'date' => '2026-11-20',
                ],
                [
                    'title' => 'Tx via stale orphan wallet_id',
                    'type' => 'income',
                    'category' => 'Gaji',
                    'amount' => 500000,
                    'wallet_id' => 88888,
                    'wallet' => '',
                    'date' => '2026-11-21',
                ],
            ],
            'budgets' => [],
            'goals' => [],
        ]);

        $res->assertOk();

        $walletA = $user->wallets()->where('name', 'Dompet Backup A')->firstOrFail();
        $walletB = $user->wallets()->where('name', 'Dompet Backup B')->firstOrFail();

        $txMapped = $user->transactions()->where('title', 'Tx via old payload wallet_id')->firstOrFail();
        $this->assertSame($walletB->id, $txMapped->wallet_id);

        $txFallback = $user->transactions()->where('title', 'Tx via stale orphan wallet_id')->firstOrFail();
        $this->assertSame($walletA->id, $txFallback->wallet_id);
    }

    public function test_spa_entry_route_sends_no_cache_and_security_headers(): void
    {
        $res = $this->get('/');
        $res->assertOk();
        $res->assertHeader('X-Frame-Options', 'DENY');
        if (file_exists(public_path('index.html'))) {
            $cacheControl = (string) $res->headers->get('Cache-Control');
            $this->assertStringContainsString('no-cache', $cacheControl);
            $this->assertStringContainsString('no-store', $cacheControl);
        }
    }

    public function test_state_sync_rejects_zero_amount_limit_and_goal_target(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $state = $this->actingAs($user, 'sanctum')->getJson('/api/state')->json();
        $v0 = (int) $state['state_version'];

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => $v0,
                'wallets' => [['name' => 'BCA Utama', 'balance' => 1000]],
                'transactions' => [[
                    'title' => 'Nol',
                    'type' => 'expense',
                    'category' => 'Makanan',
                    'amount' => 0,
                    'wallet' => 'BCA Utama',
                    'date' => '2026-11-25',
                ]],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['transactions.0.amount']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => $v0,
                'wallets' => [['name' => 'BCA Utama', 'balance' => 1000]],
                'transactions' => [],
                'allow_empty' => true,
                'budgets' => [['category' => 'Makanan', 'limit' => 0]],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['budgets.0.limit']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => $v0,
                'wallets' => [['name' => 'BCA Utama', 'balance' => 1000]],
                'transactions' => [],
                'allow_empty' => true,
                'goals' => [['title' => 'Target Nol', 'target' => 0, 'current' => 0]],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['goals.0.target']);
    }

    public function test_granular_transaction_rejects_unknown_wallet_name_and_returns_fresh_state_version_header(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $v0 = (int) $user->state_version;

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/transactions', [
                'title' => 'Dompet Tidak Ada',
                'type' => 'expense',
                'category' => 'Makanan',
                'amount' => 15000,
                'wallet' => 'Dompet Fiktif XYZ',
                'date' => '2026-11-25',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['wallet']);

        $wallet = $user->wallets()->firstOrFail();
        $created = $this->actingAs($user, 'sanctum')
            ->postJson('/api/transactions', [
                'title' => 'Dompet Valid',
                'type' => 'expense',
                'category' => 'Makanan',
                'amount' => 15000,
                'wallet_id' => $wallet->id,
                'date' => '2026-11-25',
            ]);
        $created->assertCreated();
        $this->assertSame($v0 + 1, (int) $created->headers->get('X-State-Version'));
    }

    public function test_usd_user_can_store_and_retrieve_decimal_cents_across_resources(): void
    {
        $usdUser = User::create([
            'name' => 'USD Tester',
            'username' => 'usdtester',
            'email' => 'usd@example.com',
            'currency' => 'USD',
            'password' => 'secret123',
        ]);

        $walletRes = $this->actingAs($usdUser, 'sanctum')->postJson('/api/wallets', [
            'name' => 'Chase Checking',
            'balance' => 1250.75,
        ]);
        $walletRes->assertCreated()->assertJsonPath('balance', 1250.75);
        $walletId = $walletRes->json('id');

        $txRes = $this->actingAs($usdUser, 'sanctum')->postJson('/api/transactions', [
            'title' => 'Coffee & Bagel',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 12.45,
            'wallet_id' => $walletId,
            'date' => '2026-11-25',
        ]);
        $txRes->assertCreated()->assertJsonPath('data.amount', 12.45);

        $budgetRes = $this->actingAs($usdUser, 'sanctum')->postJson('/api/budgets', [
            'category' => 'Makanan',
            'limit' => 300.5,
        ]);
        $budgetRes->assertCreated()->assertJsonPath('data.limit', 300.5);

        $goalRes = $this->actingAs($usdUser, 'sanctum')->postJson('/api/goals', [
            'title' => 'Emergency Fund',
            'target' => 5000.25,
            'current' => 1500.1,
        ]);
        $goalRes->assertCreated()
            ->assertJsonPath('target', 5000.25)
            ->assertJsonPath('current', 1500.1);

        $stateRes = $this->actingAs($usdUser, 'sanctum')->getJson('/api/state');
        $stateRes->assertOk()
            ->assertJsonPath('wallets.0.balance', 1250.75)
            ->assertJsonPath('transactions.0.amount', 12.45)
            ->assertJsonPath('budgets.0.limit', 300.5)
            ->assertJsonPath('goals.0.target', 5000.25)
            ->assertJsonPath('goals.0.current', 1500.1);
    }

    public function test_backend_localizes_default_wallet_and_error_messages_via_accept_language(): void
    {
        $enUser = User::create([
            'name' => 'English User',
            'username' => 'enuser',
            'email' => 'en@example.com',
            'password' => 'secret123',
        ]);

        // Default wallet follows Accept-Language: en
        $this->actingAs($enUser, 'sanctum')
            ->withHeader('Accept-Language', 'en-US')
            ->getJson('/api/state')
            ->assertOk()
            ->assertJsonPath('wallets.0.name', 'Main');

        // Login error localized via Accept-Language & falls back cleanly for unsupported locale
        $this->withHeader('Accept-Language', 'en')
            ->postJson('/api/login', ['login' => 'en@example.com', 'password' => 'wrong'])
            ->assertStatus(422)
            ->assertJsonPath('errors.login.0', 'Email/Username or password is incorrect.');

        $this->withHeader('Accept-Language', 'ja')
            ->postJson('/api/login', ['login' => 'en@example.com', 'password' => 'wrong'])
            ->assertStatus(422)
            ->assertJsonPath('errors.login.0', 'メール/ユーザー名またはパスワードが正しくありません。');

        $this->withHeader('Accept-Language', 'ko')
            ->postJson('/api/login', ['login' => 'en@example.com', 'password' => 'wrong'])
            ->assertStatus(422)
            ->assertJsonPath('errors.login.0', 'Email/Username atau kata sandi tidak cocok.');

        foreach ([
            'zh-CN' => '邮箱/用户名或密码不正确。',
            'fr-FR' => 'E-mail/identifiant ou mot de passe incorrect.',
            'es-ES' => 'Correo/usuario o contraseña incorrectos.',
            'de-DE' => 'E-Mail/Benutzername oder Passwort ist falsch.',
        ] as $header => $expectedMessage) {
            $locale = \App\Support\ApiMessages::resolveLocale($header);
            $this->assertSame($expectedMessage, \App\Support\ApiMessages::get('login_invalid', [], $locale));
        }
    }

    public function test_wallet_transfer_moves_balance_atomically_without_inflating_income_or_expense(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $wallets = $user->wallets()->orderBy('id')->get();
        $from = $wallets[0];
        $to = $wallets[1];

        $initialFromBalance = (float) $from->balance;
        $initialToBalance = (float) $to->balance;
        $initialTxCount = $user->transactions()->count();
        $v0 = (int) $user->state_version;

        // Same wallet rejected
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets/transfer', [
                'from_wallet_id' => $from->id,
                'to_wallet_id' => $from->id,
                'amount' => 100000,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['to_wallet_id']);

        // Insufficient balance rejected
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets/transfer', [
                'from_wallet_id' => $from->id,
                'to_wallet_id' => $to->id,
                'amount' => 999999999,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount']);

        // Valid transfer
        $res = $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets/transfer', [
                'from_wallet_id' => $from->id,
                'to_wallet_id' => $to->id,
                'amount' => 500000,
            ]);

        $res->assertOk()
            ->assertJsonPath('from_wallet.id', $from->id)
            ->assertJsonPath('to_wallet.id', $to->id)
            ->assertJsonCount(2, 'transactions')
            ->assertJsonPath('transactions.0.wallet_id', $from->id)
            ->assertJsonPath('transactions.0.type', 'expense')
            ->assertJsonPath('transactions.0.category', 'Transfer')
            ->assertJsonPath('transactions.0.amount', 500000)
            ->assertJsonPath('transactions.1.wallet_id', $to->id)
            ->assertJsonPath('transactions.1.type', 'income')
            ->assertJsonPath('transactions.1.category', 'Transfer')
            ->assertJsonPath('transactions.1.amount', 500000);

        $groupId = $res->json('transactions.0.transfer_group_id');
        $this->assertNotEmpty($groupId);
        $this->assertSame($groupId, $res->json('transactions.1.transfer_group_id'));

        $this->assertSame($initialFromBalance, (float) $from->fresh()->balance);
        $this->assertSame($initialToBalance, (float) $to->fresh()->balance);
        $this->assertSame($initialTxCount + 2, $user->transactions()->count());
        $this->assertSame($v0 + 1, (int) $res->headers->get('X-State-Version'));
    }

    public function test_linked_transfer_rejects_single_leg_edit_and_deletes_both_legs_atomically(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $wallets = $user->wallets()->orderBy('id')->get();
        $from = $wallets[0];
        $to = $wallets[1];

        $initialTxCount = $user->transactions()->count();

        $transferRes = $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets/transfer', [
                'from_wallet_id' => $from->id,
                'to_wallet_id' => $to->id,
                'amount' => 300000,
            ])
            ->assertOk();

        $outId = $transferRes->json('transactions.0.id');
        $inId = $transferRes->json('transactions.1.id');

        // Edit satu sisi transfer harus ditolak agar saldo tidak timpang
        $this->actingAs($user, 'sanctum')
            ->putJson("/api/transactions/{$outId}", [
                'title' => 'Edit sepihak',
                'type' => 'expense',
                'category' => 'Transfer',
                'amount' => 100000,
                'wallet_id' => $from->id,
                'date' => now()->toDateString(),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['transfer']);

        // Hapus satu sisi transfer menghapus kedua sisinya sekaligus
        $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/transactions/{$outId}")
            ->assertNoContent();

        $this->assertDatabaseMissing('transactions', ['id' => $outId]);
        $this->assertDatabaseMissing('transactions', ['id' => $inId]);
        $this->assertSame($initialTxCount, $user->transactions()->count());
    }

    public function test_wallet_transfer_updates_final_balances_without_changing_report_totals(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $wallets = $user->wallets()->orderBy('id')->get();
        $from = $wallets[0];
        $to = $wallets[1];

        $computeStats = function (array $state): array {
            $balances = [];
            foreach ($state['wallets'] as $w) {
                $balances[$w['id']] = (float) $w['balance'];
            }
            $reportIncome = 0.0;
            $reportExpense = 0.0;
            foreach ($state['transactions'] as $t) {
                $amt = (float) $t['amount'];
                $balances[$t['wallet_id']] += $t['type'] === 'income' ? $amt : -$amt;
                if (mb_strtolower(trim((string) $t['category'])) !== 'transfer') {
                    if ($t['type'] === 'income') {
                        $reportIncome += $amt;
                    } else {
                        $reportExpense += $amt;
                    }
                }
            }

            return ['balances' => $balances, 'income' => $reportIncome, 'expense' => $reportExpense];
        };

        $before = $computeStats($this->actingAs($user, 'sanctum')->getJson('/api/state')->assertOk()->json());

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets/transfer', [
                'from_wallet_id' => $from->id,
                'to_wallet_id' => $to->id,
                'amount' => 750000,
            ])
            ->assertOk();

        $after = $computeStats($this->actingAs($user->fresh(), 'sanctum')->getJson('/api/state')->assertOk()->json());

        $this->assertSame($before['balances'][$from->id] - 750000.0, $after['balances'][$from->id]);
        $this->assertSame($before['balances'][$to->id] + 750000.0, $after['balances'][$to->id]);
        $this->assertSame(array_sum($before['balances']), array_sum($after['balances']));
        $this->assertSame($before['income'], $after['income']);
        $this->assertSame($before['expense'], $after['expense']);
    }

    public function test_state_sync_preserves_multibyte_utf8_strings_over_40_chars(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $state = $this->actingAs($user, 'sanctum')->getJson('/api/state')->json();

        // > 40 karakter Jepang & Mandarin (> 120 byte UTF-8) yang sebelumnya rusak oleh substr()
        $longJaWallet = str_repeat('日本語銀行口座貯蓄用', 5); // 50 chars (150 bytes)
        $longZhTitle = str_repeat('中文财务管理日常开销记录测试项目', 4); // 64 chars (192 bytes)
        $longJaCat = str_repeat('食費外食カフェ飲料費', 5); // 50 chars (150 bytes)
        $longZhGoal = str_repeat('长期旅行教育应急储蓄目标计划书', 4); // 60 chars (180 bytes)

        $res = $this->actingAs($user, 'sanctum')->putJson('/api/state', [
            'base_version' => $state['state_version'],
            'pin' => '123456',
            'wallets' => [
                ['name' => $longJaWallet, 'balance' => 100000],
            ],
            'transactions' => [
                [
                    'title' => $longZhTitle,
                    'type' => 'expense',
                    'category' => $longJaCat,
                    'amount' => 50000,
                    'wallet' => $longJaWallet,
                    'date' => '2026-11-27',
                ],
            ],
            'budgets' => [
                ['category' => $longJaCat, 'limit' => 500000],
            ],
            'goals' => [
                ['title' => $longZhGoal, 'target' => 1000000, 'current' => 250000],
            ],
        ]);

        $res->assertOk()
            ->assertJsonPath('wallets.0.name', $longJaWallet)
            ->assertJsonPath('transactions.0.title', $longZhTitle)
            ->assertJsonPath('transactions.0.category', $longJaCat)
            ->assertJsonPath('budgets.0.category', $longJaCat)
            ->assertJsonPath('goals.0.title', $longZhGoal);

        $this->assertTrue(mb_check_encoding($res->json('wallets.0.name'), 'UTF-8'));
        $this->assertTrue(mb_check_encoding($res->json('transactions.0.title'), 'UTF-8'));
    }

    public function test_state_sync_allow_empty_requires_valid_pin_when_user_has_pin(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $state = $this->actingAs($user, 'sanctum')->getJson('/api/state')->json();

        // Tanpa PIN -> ditolak 422
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => $state['state_version'],
                'allow_empty' => true,
                'wallets' => $state['wallets'],
                'transactions' => [],
                'budgets' => [],
                'goals' => [],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['pin']);

        // PIN salah -> ditolak 422
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => $state['state_version'],
                'allow_empty' => true,
                'pin' => '000000',
                'wallets' => $state['wallets'],
                'transactions' => [],
                'budgets' => [],
                'goals' => [],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['pin']);

        // Transaksi tetap utuh
        $this->assertGreaterThan(0, $user->transactions()->count());

        // User tanpa PIN tetap boleh allow_empty tanpa PIN
        $noPinUser = User::create([
            'name' => 'No Pin State',
            'username' => 'nopinstate',
            'email' => 'nopinstate@example.com',
            'password' => 'secret123',
        ]);
        $w = $noPinUser->wallets()->create(['name' => 'Utama', 'balance' => 1000]);
        $noPinUser->transactions()->create([
            'wallet_id' => $w->id,
            'title' => 'Tx 1',
            'type' => 'income',
            'category' => 'Gaji',
            'amount' => 1000,
            'date' => '2026-11-27',
        ]);
        $this->actingAs($noPinUser, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => (int) $noPinUser->state_version,
                'allow_empty' => true,
                'wallets' => [['id' => $w->id, 'name' => 'Utama', 'balance' => 1000]],
                'transactions' => [],
            ])
            ->assertOk();
    }

    public function test_wallet_destroy_rejects_deleting_last_remaining_wallet(): void
    {
        $soloUser = User::create([
            'name' => 'Solo Wallet User',
            'username' => 'solowallet',
            'email' => 'solo@example.com',
            'password' => 'secret123',
        ]);
        $onlyWallet = $soloUser->wallets()->create(['name' => 'Dompet Tunggal', 'balance' => 0]);

        $this->actingAs($soloUser, 'sanctum')
            ->deleteJson("/api/wallets/{$onlyWallet->id}")
            ->assertStatus(422);

        $this->assertDatabaseHas('wallets', ['id' => $onlyWallet->id]);
    }

    public function test_state_sync_requires_pin_even_with_non_empty_transactions_and_allow_empty_false(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $state = $this->actingAs($user, 'sanctum')->getJson('/api/state')->json();

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => $state['state_version'],
                'allow_empty' => false,
                'wallets' => [
                    ['name' => 'BCA Utama', 'balance' => 1000000],
                ],
                'transactions' => [
                    [
                        'title' => 'Satu Transaksi',
                        'type' => 'expense',
                        'category' => 'Makanan',
                        'amount' => 15000,
                        'wallet' => 'BCA Utama',
                        'date' => '2026-11-27',
                    ],
                ],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['pin']);
    }

    public function test_usd_user_with_sub_unit_amount_can_sync_state_after_switching_to_idr(): void
    {
        $user = User::create([
            'name' => 'USD Switcher',
            'username' => 'usdswitcher',
            'email' => 'usdswitcher@example.com',
            'currency' => 'USD',
            'password' => 'secret123',
        ]);

        $wallet = $user->wallets()->create(['name' => 'Main', 'balance' => 10]);
        $user->transactions()->create([
            'wallet_id' => $wallet->id,
            'title' => 'Small USD Tip',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 0.50,
            'date' => '2026-11-27',
        ]);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', ['currency' => 'IDR'])
            ->assertOk()
            ->assertJsonPath('currency', 'IDR');

        $state = $this->actingAs($user->fresh(), 'sanctum')->getJson('/api/state')->json();
        $this->assertEquals(0.5, $state['transactions'][0]['amount']);

        $res = $this->actingAs($user->fresh(), 'sanctum')->putJson('/api/state', [
            'base_version' => $state['state_version'],
            'wallets' => $state['wallets'],
            'transactions' => $state['transactions'],
            'budgets' => [['category' => 'Makanan', 'limit' => 0.50]],
            'goals' => [['title' => 'Mini Goal', 'target' => 0.50, 'current' => 0.25]],
        ]);

        $res->assertOk();
        $this->assertEquals(0.5, $res->json('transactions.0.amount'));
        $this->assertEquals(0.5, $res->json('budgets.0.limit'));
        $this->assertEquals(0.5, $res->json('goals.0.target'));
    }

    public function test_state_sync_rejects_more_than_5000_transactions(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $item = [
            'title' => 'Tx',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 1000,
            'date' => '2026-11-27',
        ];
        $oversized = array_fill(0, 5001, $item);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => (int) $user->state_version,
                'pin' => '123456',
                'wallets' => [['name' => 'BCA Utama', 'balance' => 0]],
                'transactions' => $oversized,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['transactions']);
    }

    public function test_transaction_and_state_share_the_same_minimum_amount_validation(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $user->update(['currency' => 'USD']);
        $wallet = $user->wallets()->firstOrFail();

        // Nominal 0.001 ditolak (422) di kedua endpoint
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/transactions', [
                'title' => 'Terlalu Kecil',
                'type' => 'expense',
                'category' => 'Makanan',
                'amount' => 0.001,
                'wallet_id' => $wallet->id,
                'date' => '2026-11-27',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => (int) $user->state_version,
                'pin' => '123456',
                'wallets' => [['id' => $wallet->id, 'name' => $wallet->name, 'balance' => $wallet->balance]],
                'transactions' => [[
                    'title' => 'Terlalu Kecil',
                    'type' => 'expense',
                    'category' => 'Makanan',
                    'amount' => 0.001,
                    'wallet_id' => $wallet->id,
                    'date' => '2026-11-27',
                ]],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['transactions.0.amount']);

        // Nominal 0.01 diterima di TransactionController dengan presisi utuh (tidak terpotong jadi 0)
        $created = $this->actingAs($user, 'sanctum')
            ->postJson('/api/transactions', [
                'title' => 'Minimum Bersama',
                'type' => 'expense',
                'category' => 'Makanan',
                'amount' => 0.01,
                'wallet_id' => $wallet->id,
                'date' => '2026-11-27',
            ]);
        $created->assertCreated()->assertJsonPath('data.amount', 0.01);
    }

    public function test_password_gated_endpoints_lock_out_after_five_failed_attempts(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();

        for ($i = 0; $i < 2; $i++) {
            $this->actingAs($user, 'sanctum')
                ->putJson('/api/pin', [
                    'current_password' => 'salah123',
                    'pin' => '654321',
                    'pin_confirmation' => '654321',
                ])
                ->assertStatus(422)
                ->assertJsonValidationErrors(['current_password']);
        }

        for ($i = 0; $i < 2; $i++) {
            $this->actingAs($user, 'sanctum')
                ->putJson('/api/password', [
                    'current_password' => 'salah123',
                    'password' => 'passwordbaru123',
                    'password_confirmation' => 'passwordbaru123',
                ])
                ->assertStatus(422)
                ->assertJsonValidationErrors(['current_password']);
        }

        // Percobaan ke-5 (ubah email dengan password salah)
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/profile', [
                'name' => $user->name,
                'email' => 'baru@fintrack.local',
                'current_password' => 'salah123',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['current_password']);

        // Percobaan ke-6: bahkan dengan password benar tetap terkunci 429
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/pin', [
                'current_password' => 'fintrack123',
                'pin' => '654321',
                'pin_confirmation' => '654321',
            ])
            ->assertStatus(429)
            ->assertJsonStructure(['message', 'retry_after']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/password', [
                'current_password' => 'fintrack123',
                'password' => 'passwordbaru123',
                'password_confirmation' => 'passwordbaru123',
            ])
            ->assertStatus(429);

        // Update profil tanpa ganti email tetap diizinkan
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/profile', [
                'name' => 'Yoga Updated',
                'email' => $user->email,
            ])
            ->assertOk()
            ->assertJsonPath('name', 'Yoga Updated');
    }

    public function test_wallet_budget_and_goal_crud_bump_state_version_and_handle_duplicate_safely(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $v = (int) $user->state_version;

        $walletRes = $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets', ['name' => 'Jago Kantong', 'balance' => 100000]);
        $walletRes->assertCreated();
        $this->assertSame(++$v, (int) $user->fresh()->state_version);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets', ['name' => 'jago kantong', 'balance' => 0])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);
        $this->assertSame($v, (int) $user->fresh()->state_version);

        $budgetRes = $this->actingAs($user, 'sanctum')
            ->postJson('/api/budgets', ['category' => 'Pendidikan', 'limit' => 500000]);
        $budgetRes->assertCreated();
        $budgetId = $budgetRes->json('data.id');
        $this->assertSame(++$v, (int) $user->fresh()->state_version);

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/budgets/{$budgetId}", ['category' => 'Pendidikan', 'limit' => 750000])
            ->assertOk();
        $this->assertSame(++$v, (int) $user->fresh()->state_version);

        $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/budgets/{$budgetId}")
            ->assertNoContent();
        $this->assertSame(++$v, (int) $user->fresh()->state_version);

        $goalRes = $this->actingAs($user, 'sanctum')
            ->postJson('/api/goals', ['title' => 'Dana Cadangan', 'target' => 1000000, 'current' => 100000]);
        $goalRes->assertCreated();
        $goalId = $goalRes->json('id');
        $this->assertSame(++$v, (int) $user->fresh()->state_version);

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/goals/{$goalId}", ['title' => 'Dana Cadangan', 'target' => 1000000, 'current' => 250000])
            ->assertOk();
        $this->assertSame(++$v, (int) $user->fresh()->state_version);

        $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/goals/{$goalId}")
            ->assertNoContent();
        $this->assertSame(++$v, (int) $user->fresh()->state_version);
    }

    public function test_transactions_table_has_wallet_type_index_and_transfer_computes_net_balance(): void
    {
        $indexes = \Illuminate\Support\Facades\Schema::getIndexes('transactions');
        $indexNames = array_column($indexes, 'name');
        $this->assertContains('transactions_wallet_id_type_index', $indexNames);

        $user = User::create([
            'name' => 'Transfer Net User',
            'username' => 'transfernet',
            'email' => 'transfernet@example.com',
            'password' => 'secret123',
        ]);
        $wA = $user->wallets()->create(['name' => 'Dompet A', 'balance' => 1000]);
        $wB = $user->wallets()->create(['name' => 'Dompet B', 'balance' => 0]);

        $user->transactions()->createMany([
            ['wallet_id' => $wA->id, 'title' => 'In', 'type' => 'income', 'category' => 'Gaji', 'amount' => 500, 'date' => '2026-11-27'],
            ['wallet_id' => $wA->id, 'title' => 'Out', 'type' => 'expense', 'category' => 'Makanan', 'amount' => 200, 'date' => '2026-11-27'],
        ]);

        // Saldo berjalan Dompet A = 1000 + 500 - 200 = 1300
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets/transfer', [
                'from_wallet_id' => $wA->id,
                'to_wallet_id' => $wB->id,
                'amount' => 1301,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount']);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets/transfer', [
                'from_wallet_id' => $wA->id,
                'to_wallet_id' => $wB->id,
                'amount' => 1300,
            ])
            ->assertOk();
    }

    public function test_login_with_nonexistent_account_fails_cleanly_without_error(): void
    {
        $this->postJson('/api/login', [
            'login' => 'tidak-terdaftar@example.com',
            'password' => 'sembarang123',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['login']);
    }

    public function test_state_sync_swaps_wallet_names_and_renames_without_collision(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $wallets = $user->wallets()->orderBy('id')->get();
        $w1 = $wallets[0];
        $w2 = $wallets[1];
        $w3 = $wallets[2];
        $w4 = $wallets[3];

        $existingTxs = $this->actingAs($user, 'sanctum')->getJson('/api/state')->json('transactions');

        $res = $this->actingAs($user, 'sanctum')->putJson('/api/state', [
            'base_version' => (int) $user->state_version,
            'pin' => '123456',
            'wallets' => [
                ['id' => $w1->id, 'name' => $w2->name, 'balance' => 111000],
                ['id' => $w2->id, 'name' => $w1->name, 'balance' => 222000],
                ['id' => $w3->id, 'name' => 'GoPay Baru', 'balance' => 333000],
                ['id' => $w4->id, 'name' => $w4->name, 'balance' => $w4->balance],
            ],
            'transactions' => $existingTxs,
        ]);

        $res->assertOk();
        $this->assertDatabaseHas('wallets', ['id' => $w1->id, 'name' => $w2->name, 'balance' => 111000]);
        $this->assertDatabaseHas('wallets', ['id' => $w2->id, 'name' => $w1->name, 'balance' => 222000]);
        $this->assertDatabaseHas('wallets', ['id' => $w3->id, 'name' => 'GoPay Baru', 'balance' => 333000]);
    }

    public function test_transactions_month_filter_uses_exact_month_boundaries_including_leap_february(): void
    {
        $user = User::create([
            'name' => 'Month Filter User',
            'username' => 'monthfilter',
            'email' => 'monthfilter@example.com',
            'password' => 'secret123',
        ]);
        $wallet = $user->wallets()->create(['name' => 'Utama', 'balance' => 0]);

        $user->transactions()->create([
            'wallet_id' => $wallet->id, 'title' => 'Jan End', 'type' => 'expense',
            'category' => 'Makanan', 'amount' => 10000, 'date' => '2024-01-31',
        ]);
        $user->transactions()->create([
            'wallet_id' => $wallet->id, 'title' => 'Feb Start', 'type' => 'expense',
            'category' => 'Makanan', 'amount' => 20000, 'date' => '2024-02-01',
        ]);
        \App\Models\Transaction::insert([
            'user_id' => $user->id, 'wallet_id' => $wallet->id, 'title' => 'Feb Leap End',
            'type' => 'expense', 'category' => 'Makanan', 'amount' => 30000, 'date' => '2024-02-29',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $user->transactions()->create([
            'wallet_id' => $wallet->id, 'title' => 'Mar Start', 'type' => 'expense',
            'category' => 'Makanan', 'amount' => 40000, 'date' => '2024-03-01',
        ]);

        $res = $this->actingAs($user, 'sanctum')->getJson('/api/transactions?month=2024-02');
        $res->assertOk();
        $titles = array_column($res->json('data'), 'title');
        sort($titles);
        $this->assertSame(['Feb Leap End', 'Feb Start'], $titles);
    }

    public function test_wallet_transfer_accepts_client_date_and_localizes_titles(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $wallets = $user->wallets()->orderBy('id')->get();
        $from = $wallets[0];
        $to = $wallets[1];

        $res = $this->actingAs($user, 'sanctum')
            ->withHeader('Accept-Language', 'en')
            ->postJson('/api/wallets/transfer', [
                'from_wallet_id' => $from->id,
                'to_wallet_id' => $to->id,
                'amount' => 100000,
                'date' => '2026-11-26',
            ]);

        $res->assertOk()
            ->assertJsonPath('transactions.0.date', '2026-11-26')
            ->assertJsonPath('transactions.0.title', "Transfer to {$to->name}")
            ->assertJsonPath('transactions.1.date', '2026-11-26')
            ->assertJsonPath('transactions.1.title', "Transfer from {$from->name}");
    }

    public function test_auth_errors_and_messages_localize_in_english_and_indonesian(): void
    {
        $this->withHeader('Accept-Language', 'id')
            ->postJson('/api/register', [
                'name' => 'Dup',
                'username' => 'yogamays',
                'email' => 'demo@fintrack.local',
                'password' => 'secret123',
                'password_confirmation' => 'secret123',
            ])
            ->assertStatus(422)
            ->assertJsonPath('errors.username.0', 'Username sudah digunakan.')
            ->assertJsonPath('errors.email.0', 'Email sudah digunakan.');

        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();

        $this->actingAs($user, 'sanctum')
            ->withHeader('Accept-Language', 'en')
            ->putJson('/api/profile', [
                'name' => $user->name,
                'email' => 'changed@example.com',
            ])
            ->assertStatus(422)
            ->assertJsonPath('errors.current_password.0', 'Current password is required and must match to change your email.');

        $this->actingAs($user, 'sanctum')
            ->withHeader('Accept-Language', 'en')
            ->putJson('/api/password', [
                'current_password' => 'fintrack123',
                'password' => 'newpass123',
                'password_confirmation' => 'newpass123',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Password updated successfully.');
    }

    public function test_state_put_handles_chained_wallet_renames_without_unique_conflict(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $wallets = $user->wallets()->orderBy('id')->get();
        $w1 = $wallets[0];
        $w2 = $wallets[1];
        $w2OriginalName = $w2->name;

        $payloadWallets = $wallets->map(function ($w) use ($w1, $w2, $w2OriginalName) {
            if ($w->id === $w1->id) {
                return ['id' => $w->id, 'name' => $w2OriginalName, 'balance' => (float) $w->balance];
            }
            if ($w->id === $w2->id) {
                return ['id' => $w->id, 'name' => 'GoPay Baru', 'balance' => (float) $w->balance];
            }

            return ['id' => $w->id, 'name' => $w->name, 'balance' => (float) $w->balance];
        })->values()->all();

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/state', [
                'base_version' => (int) $user->state_version,
                'allow_empty' => true,
                'pin' => '123456',
                'wallets' => $payloadWallets,
                'transactions' => [],
                'budgets' => [],
                'goals' => [],
            ])
            ->assertOk();

        $this->assertDatabaseHas('wallets', [
            'id' => $w1->id,
            'name' => $w2OriginalName,
        ]);
        $this->assertDatabaseHas('wallets', [
            'id' => $w2->id,
            'name' => 'GoPay Baru',
        ]);
    }

    public function test_register_persists_optional_preferences_and_validates_budget_ratio(): void
    {
        $badRes = $this->postJson('/api/register', [
            'name' => 'Bad Ratio User',
            'username' => 'badratiouser',
            'email' => 'badratio@example.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'preferences' => [
                'number_format' => 'comma',
                'ratio_needs' => 60,
                'ratio_wants' => 30,
                'ratio_savings' => 20,
            ],
        ]);
        $badRes->assertStatus(422)->assertJsonValidationErrors(['preferences.ratio_needs']);

        $okRes = $this->postJson('/api/register', [
            'name' => 'Pref Register User',
            'username' => 'prefregister',
            'email' => 'prefregister@example.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'payday_cycle' => 28,
            'wallet_name' => 'Chase Main',
            'initial_balance' => 1000000,
            'preferences' => [
                'number_format' => 'comma',
                'ratio_needs' => 60,
                'ratio_wants' => 20,
                'ratio_savings' => 20,
                'notify_budget_80' => false,
                'notify_low_balance' => true,
            ],
        ]);

        $okRes->assertStatus(201)
            ->assertJsonPath('user.preferences.number_format', 'comma')
            ->assertJsonPath('user.preferences.ratio_needs', 60)
            ->assertJsonPath('user.preferences.notify_budget_80', false);

        $created = User::where('email', 'prefregister@example.com')->firstOrFail();
        $this->assertSame(60, $created->preferences['ratio_needs']);
        $this->assertSame('comma', $created->preferences['number_format']);
    }

    public function test_register_and_preferences_reject_unknown_preference_keys_and_preserve_profile_fields(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Bad Pref Key',
            'username' => 'badprefkey',
            'email' => 'badprefkey@example.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'preferences' => [
                'number_format' => 'dot',
                'role' => 'admin',
                'evil_key' => str_repeat('x', 500),
            ],
        ])->assertStatus(422)->assertJsonValidationErrors(['preferences']);

        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/profile', [
                'name' => $user->name,
                'email' => $user->email,
                'role' => 'Product Lead',
                'bio' => 'Bio aman',
            ])->assertOk();

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', [
                'preferences' => [
                    'number_format' => 'comma',
                    'bio' => 'Hijacked',
                    'unknown_key' => 1,
                ],
            ])->assertStatus(422)->assertJsonValidationErrors(['preferences']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', [
                'preferences' => ['number_format' => 'comma'],
            ])
            ->assertOk()
            ->assertJsonPath('preferences.role', 'Product Lead')
            ->assertJsonPath('preferences.bio', 'Bio aman')
            ->assertJsonPath('preferences.number_format', 'comma');
    }

    public function test_reset_data_shares_password_lockout_after_five_failed_attempts(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();

        for ($i = 0; $i < 3; $i++) {
            $this->actingAs($user, 'sanctum')
                ->postJson('/api/reset-data', ['password' => 'salah123'])
                ->assertStatus(422)
                ->assertJsonValidationErrors(['password']);
        }

        for ($i = 0; $i < 2; $i++) {
            $this->actingAs($user, 'sanctum')
                ->putJson('/api/pin', [
                    'current_password' => 'salah123',
                    'pin' => '654321',
                    'pin_confirmation' => '654321',
                ])
                ->assertStatus(422)
                ->assertJsonValidationErrors(['current_password']);
        }

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/reset-data', [
                'password' => 'fintrack123',
                'pin' => '123456',
            ])
            ->assertStatus(429)
            ->assertJsonStructure(['message', 'retry_after']);
    }

    public function test_idr_user_can_update_legacy_decimal_and_subunit_entities_without_truncation(): void
    {
        $user = User::create([
            'name' => 'Legacy Decimal',
            'username' => 'legacydec',
            'email' => 'legacydec@example.com',
            'currency' => 'USD',
            'password' => 'secret123',
        ]);

        $wallet = $user->wallets()->create(['name' => 'USD Wallet', 'balance' => 12.50]);
        $tx = $user->transactions()->create([
            'wallet_id' => $wallet->id,
            'title' => 'Micro Tip',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 0.40,
            'date' => '2026-11-27',
        ]);
        $budget = $user->budgets()->create(['category' => 'Makanan', 'limit_amount' => 0.50]);
        $goal = $user->goals()->create(['title' => 'Mini Goal', 'target' => 0.50, 'current' => 0.25]);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', ['currency' => 'IDR'])
            ->assertOk();

        $user->refresh();

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/wallets/{$wallet->id}", ['name' => 'USD Wallet Renamed', 'balance' => 12.50])
            ->assertOk()
            ->assertJsonPath('balance', 12.5);

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/transactions/{$tx->id}", [
                'wallet_id' => $wallet->id,
                'title' => 'Micro Tip Edited',
                'type' => 'expense',
                'category' => 'Makanan',
                'amount' => 0.40,
                'date' => '2026-11-27',
            ])
            ->assertOk()
            ->assertJsonPath('data.amount', 0.4);

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/budgets/{$budget->id}", ['category' => 'Makanan', 'limit' => 0.50])
            ->assertOk()
            ->assertJsonPath('data.limit', 0.5);

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/goals/{$goal->id}", ['title' => 'Mini Goal Edited', 'target' => 0.50, 'current' => 0.25])
            ->assertOk()
            ->assertJsonPath('target', 0.5)
            ->assertJsonPath('current', 0.25);
    }

    public function test_transaction_cap_is_enforced_across_store_transfer_and_state_index(): void
    {
        $user = User::create([
            'name' => 'Cap Tester',
            'username' => 'captester',
            'email' => 'captester@example.com',
            'password' => 'secret123',
        ]);
        $walletA = $user->wallets()->create(['name' => 'Dompet A', 'balance' => 1000000]);
        $walletB = $user->wallets()->create(['name' => 'Dompet B', 'balance' => 0]);

        $now = now();
        $row = [
            'user_id' => $user->id,
            'wallet_id' => $walletA->id,
            'title' => 'Bulk',
            'type' => 'income',
            'category' => 'Gaji',
            'amount' => 10,
            'date' => '2026-11-27',
            'created_at' => $now,
            'updated_at' => $now,
        ];
        foreach (array_chunk(array_fill(0, 5000, $row), 500) as $chunk) {
            \App\Models\Transaction::insert($chunk);
        }

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/transactions', [
                'wallet_id' => $walletA->id,
                'title' => 'Over Cap',
                'type' => 'expense',
                'category' => 'Makanan',
                'amount' => 1000,
                'date' => '2026-11-27',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['transactions']);

        $user->transactions()->latest('id')->first()->delete();
        $this->assertSame(4999, $user->transactions()->count());

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets/transfer', [
                'from_wallet_id' => $walletA->id,
                'to_wallet_id' => $walletB->id,
                'amount' => 1000,
                'date' => '2026-11-27',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['transactions']);

        \App\Models\Transaction::insert([$row, $row]);
        $this->assertSame(5001, $user->transactions()->count());

        $stateRes = $this->actingAs($user, 'sanctum')->getJson('/api/state');
        $stateRes->assertOk();
        $this->assertCount(5000, $stateRes->json('transactions'));
    }

    public function test_wallet_budget_and_goal_store_enforce_500_item_cap(): void
    {
        $user = User::create([
            'name' => 'Entity Cap Tester',
            'username' => 'entitycaptester',
            'email' => 'entitycap@example.com',
            'password' => 'secret123',
        ]);

        $now = now();
        $wallets = [];
        $budgets = [];
        $goals = [];
        for ($i = 1; $i <= 500; $i++) {
            $wallets[] = [
                'user_id' => $user->id,
                'name' => "Wallet {$i}",
                'balance' => 0,
                'created_at' => $now,
                'updated_at' => $now,
            ];
            $budgets[] = [
                'user_id' => $user->id,
                'category' => "Category {$i}",
                'limit_amount' => 1000,
                'created_at' => $now,
                'updated_at' => $now,
            ];
            $goals[] = [
                'user_id' => $user->id,
                'title' => "Goal {$i}",
                'target' => 10000,
                'current' => 0,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        \App\Models\Wallet::insert($wallets);
        \App\Models\Budget::insert($budgets);
        \App\Models\Goal::insert($goals);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets', ['name' => 'Wallet 501', 'balance' => 0])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['wallets']);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/budgets', ['category' => 'Category 501', 'limit' => 1000])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['budgets']);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/goals', ['title' => 'Goal 501', 'target' => 10000, 'current' => 0])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['goals']);
    }

    public function test_changing_email_invalidates_old_password_reset_token_and_orphan_token_returns_422(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $plainToken = 'email-change-reset-token-1234567890';

        \Illuminate\Support\Facades\DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => 'demo@fintrack.local'],
            [
                'token' => \Illuminate\Support\Facades\Hash::make($plainToken),
                'created_at' => now(),
            ]
        );

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/profile', [
                'name' => $user->name,
                'email' => 'demo-updated@fintrack.local',
                'current_password' => 'fintrack123',
            ])
            ->assertOk();

        $this->assertDatabaseMissing('password_reset_tokens', [
            'email' => 'demo@fintrack.local',
        ]);

        $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => 'demo@fintrack.local',
            'password' => 'newpass1234',
            'password_confirmation' => 'newpass1234',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['token']);

        // Token yatim untuk email yang sudah tidak ada di tabel users harus ditolak 422 dan dihapus
        $orphanToken = 'orphan-reset-token-1234567890';
        \Illuminate\Support\Facades\DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => 'ghost@fintrack.local'],
            [
                'token' => \Illuminate\Support\Facades\Hash::make($orphanToken),
                'created_at' => now(),
            ]
        );

        $this->postJson('/api/reset-password', [
            'token' => $orphanToken,
            'email' => 'ghost@fintrack.local',
            'password' => 'newpass1234',
            'password_confirmation' => 'newpass1234',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['token']);

        $this->assertDatabaseMissing('password_reset_tokens', [
            'email' => 'ghost@fintrack.local',
        ]);
    }

    public function test_login_throttle_shares_quota_between_email_and_username_from_same_ip(): void
    {
        for ($i = 0; $i < 3; $i++) {
            $this->postJson('/api/login', [
                'login' => 'demo@fintrack.local',
                'password' => 'wrong-pass',
            ])->assertStatus(422);
        }

        for ($i = 0; $i < 2; $i++) {
            $this->postJson('/api/login', [
                'login' => 'yogamays',
                'password' => 'wrong-pass',
            ])->assertStatus(422);
        }

        // Percobaan ke-6 via username dari IP yang sama harus langsung terkena 429
        $this->postJson('/api/login', [
            'login' => 'yogamays',
            'password' => 'wrong-pass',
        ])
            ->assertStatus(429)
            ->assertJsonStructure(['message', 'retry_after']);
    }

    public function test_login_failed_attempts_from_other_ips_do_not_lock_out_legitimate_ip(): void
    {
        for ($i = 1; $i <= 20; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => "10.0.0.{$i}"])
                ->postJson('/api/login', [
                    'login' => 'demo@fintrack.local',
                    'password' => 'wrong-pass',
                ])
                ->assertStatus(422);
        }

        // IP sah pengguna tidak ikut terkunci oleh percobaan gagal dari IP penyerang lain
        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.21'])
            ->postJson('/api/login', [
                'login' => 'yogamays',
                'password' => 'fintrack123',
            ])
            ->assertOk();
    }

    public function test_updating_password_invalidates_pending_password_reset_token(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $token = $user->createToken('current-device')->plainTextToken;
        $staleResetToken = 'stale-reset-token-1234567890';

        \Illuminate\Support\Facades\DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => 'demo@fintrack.local'],
            [
                'token' => \Illuminate\Support\Facades\Hash::make($staleResetToken),
                'created_at' => now(),
            ]
        );

        $this->withHeader('Authorization', "Bearer {$token}")
            ->putJson('/api/password', [
                'current_password' => 'fintrack123',
                'password' => 'updatedpass123',
                'password_confirmation' => 'updatedpass123',
            ])
            ->assertOk();

        $this->assertDatabaseMissing('password_reset_tokens', [
            'email' => 'demo@fintrack.local',
        ]);

        $this->postJson('/api/reset-password', [
            'token' => $staleResetToken,
            'email' => 'demo@fintrack.local',
            'password' => 'hijackedpass123',
            'password_confirmation' => 'hijackedpass123',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['token']);
    }

    public function test_forgot_password_applies_per_email_cooldown_across_ips(): void
    {
        $this->withServerVariables(['REMOTE_ADDR' => '10.1.0.1'])
            ->postJson('/api/forgot-password', ['email' => 'demo@fintrack.local'])
            ->assertOk();

        $firstRecord = \Illuminate\Support\Facades\DB::table('password_reset_tokens')
            ->where('email', 'demo@fintrack.local')
            ->first();
        $this->assertNotNull($firstRecord);

        // Request kedua dari IP berbeda dalam 60 detik tetap 200 generik tanpa menimpa token pertama
        $this->withServerVariables(['REMOTE_ADDR' => '10.1.0.2'])
            ->postJson('/api/forgot-password', ['email' => 'demo@fintrack.local'])
            ->assertOk();

        $secondRecord = \Illuminate\Support\Facades\DB::table('password_reset_tokens')
            ->where('email', 'demo@fintrack.local')
            ->first();
        $this->assertSame($firstRecord->token, $secondRecord->token);
    }

    public function test_state_sync_preserves_all_wallets_when_payload_reuses_same_id(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $existingWallet = $user->wallets()->firstOrFail();

        $res = $this->actingAs($user)->putJson('/api/state', [
            'base_version' => (int) $user->state_version,
            'allow_empty' => true,
            'pin' => '123456',
            'wallets' => [
                ['id' => $existingWallet->id, 'name' => 'BCA Utama', 'balance' => 100000],
                ['id' => $existingWallet->id, 'name' => 'Mandiri Cadangan', 'balance' => 250000],
            ],
            'transactions' => [],
            'budgets' => [],
            'goals' => [],
        ]);

        $res->assertOk();
        $names = collect($res->json('wallets'))->pluck('name')->all();
        $this->assertContains('BCA Utama', $names);
        $this->assertContains('Mandiri Cadangan', $names);
        $this->assertCount(2, $names);
    }

    public function test_cors_config_does_not_allow_localhost_by_default_in_production(): void
    {
        $prevAppEnv = $_ENV['APP_ENV'] ?? null;
        $prevServerAppEnv = $_SERVER['APP_ENV'] ?? null;
        $prevGetenvAppEnv = getenv('APP_ENV');
        $prevFrontend = $_ENV['FRONTEND_URL'] ?? null;
        $prevServerFrontend = $_SERVER['FRONTEND_URL'] ?? null;
        $prevGetenvFrontend = getenv('FRONTEND_URL');

        try {
            $_ENV['APP_ENV'] = $_SERVER['APP_ENV'] = 'production';
            putenv('APP_ENV=production');
            unset($_ENV['FRONTEND_URL'], $_SERVER['FRONTEND_URL']);
            putenv('FRONTEND_URL');
            $prodCors = require base_path('config/cors.php');
            $this->assertSame([], $prodCors['allowed_origins']);

            $_ENV['APP_ENV'] = $_SERVER['APP_ENV'] = 'local';
            putenv('APP_ENV=local');
            $localCors = require base_path('config/cors.php');
            $this->assertSame(['http://localhost:5173'], $localCors['allowed_origins']);
        } finally {
            if ($prevAppEnv === null) {
                unset($_ENV['APP_ENV']);
            } else {
                $_ENV['APP_ENV'] = $prevAppEnv;
            }
            if ($prevServerAppEnv === null) {
                unset($_SERVER['APP_ENV']);
            } else {
                $_SERVER['APP_ENV'] = $prevServerAppEnv;
            }
            $prevGetenvAppEnv === false ? putenv('APP_ENV') : putenv("APP_ENV={$prevGetenvAppEnv}");

            if ($prevFrontend === null) {
                unset($_ENV['FRONTEND_URL']);
            } else {
                $_ENV['FRONTEND_URL'] = $prevFrontend;
            }
            if ($prevServerFrontend === null) {
                unset($_SERVER['FRONTEND_URL']);
            } else {
                $_SERVER['FRONTEND_URL'] = $prevServerFrontend;
            }
            $prevGetenvFrontend === false ? putenv('FRONTEND_URL') : putenv("FRONTEND_URL={$prevGetenvFrontend}");
        }
    }

    public function test_state_sync_protects_transfer_immutability_and_pair_integrity(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $wallets = $user->wallets()->orderBy('id')->get();
        $from = $wallets[0];
        $to = $wallets[1];

        $transferRes = $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets/transfer', [
                'from_wallet_id' => $from->id,
                'to_wallet_id' => $to->id,
                'amount' => 250000,
                'date' => '2026-11-28',
            ])
            ->assertOk();

        $outTx = $transferRes->json('transactions.0');
        $inTx = $transferRes->json('transactions.1');
        $state = $this->actingAs($user->fresh(), 'sanctum')->getJson('/api/state')->assertOk()->json();

        // 1. Pasangan transfer eksisting yang tidak diubah harus lolos saat state sync
        $okRes = $this->actingAs($user->fresh(), 'sanctum')->putJson('/api/state', [
            'base_version' => $state['state_version'],
            'pin' => '123456',
            'wallets' => $state['wallets'],
            'transactions' => $state['transactions'],
            'budgets' => $state['budgets'],
            'goals' => $state['goals'],
        ])->assertOk();

        $state = $okRes->json();

        // 2. Mengubah nominal atau menghapus transfer_group_id pada salah satu sisi transfer harus ditolak 422
        $tamperedAmount = collect($state['transactions'])->map(function ($tx) use ($outTx) {
            if ((string) $tx['id'] === (string) $outTx['id']) {
                $tx['amount'] = 999999;
            }

            return $tx;
        })->all();

        $this->actingAs($user->fresh(), 'sanctum')->putJson('/api/state', [
            'base_version' => $state['state_version'],
            'pin' => '123456',
            'wallets' => $state['wallets'],
            'transactions' => $tamperedAmount,
            'budgets' => $state['budgets'],
            'goals' => $state['goals'],
        ])->assertStatus(422)->assertJsonValidationErrors(['transactions']);

        $clearedGroup = collect($state['transactions'])->map(function ($tx) use ($outTx) {
            if ((string) $tx['id'] === (string) $outTx['id']) {
                $tx['transfer_group_id'] = null;
            }

            return $tx;
        })->all();

        $this->actingAs($user->fresh(), 'sanctum')->putJson('/api/state', [
            'base_version' => $state['state_version'],
            'pin' => '123456',
            'wallets' => $state['wallets'],
            'transactions' => $clearedGroup,
            'budgets' => $state['budgets'],
            'goals' => $state['goals'],
        ])->assertStatus(422)->assertJsonValidationErrors(['transactions']);

        // 3. Menempelkan transfer_group_id ke transaksi non-transfer eksisting harus ditolak 422
        $nonTransferTx = collect($state['transactions'])->first(fn ($tx) => empty($tx['transfer_group_id']));
        $attachedGroup = collect($state['transactions'])->map(function ($tx) use ($nonTransferTx) {
            if ((string) $tx['id'] === (string) $nonTransferTx['id']) {
                $tx['transfer_group_id'] = (string) \Illuminate\Support\Str::uuid();
            }

            return $tx;
        })->all();

        $this->actingAs($user->fresh(), 'sanctum')->putJson('/api/state', [
            'base_version' => $state['state_version'],
            'pin' => '123456',
            'wallets' => $state['wallets'],
            'transactions' => $attachedGroup,
            'budgets' => $state['budgets'],
            'goals' => $state['goals'],
        ])->assertStatus(422)->assertJsonValidationErrors(['transactions']);

        // 4. Menghapus hanya satu sisi transfer (yatim) harus ditolak 422
        $orphanTransfer = collect($state['transactions'])
            ->reject(fn ($tx) => (string) $tx['id'] === (string) $inTx['id'])
            ->values()
            ->all();

        $this->actingAs($user->fresh(), 'sanctum')->putJson('/api/state', [
            'base_version' => $state['state_version'],
            'pin' => '123456',
            'wallets' => $state['wallets'],
            'transactions' => $orphanTransfer,
            'budgets' => $state['budgets'],
            'goals' => $state['goals'],
        ])->assertStatus(422)->assertJsonValidationErrors(['transactions']);

        // 5. Menyisipkan transfer baru yang tidak seimbang / dompet sama / kategori salah harus ditolak 422
        $badGroupId = (string) \Illuminate\Support\Str::uuid();
        $this->actingAs($user->fresh(), 'sanctum')->putJson('/api/state', [
            'base_version' => $state['state_version'],
            'pin' => '123456',
            'wallets' => $state['wallets'],
            'transactions' => array_merge($state['transactions'], [
                [
                    'title' => 'Transfer Palsu Keluar',
                    'type' => 'expense',
                    'category' => 'Transfer',
                    'amount' => 100000,
                    'wallet_id' => $from->id,
                    'date' => '2026-11-28',
                    'transfer_group_id' => $badGroupId,
                ],
                [
                    'title' => 'Transfer Palsu Masuk',
                    'type' => 'income',
                    'category' => 'Transfer',
                    'amount' => 200000,
                    'wallet_id' => $to->id,
                    'date' => '2026-11-28',
                    'transfer_group_id' => $badGroupId,
                ],
            ]),
            'budgets' => $state['budgets'],
            'goals' => $state['goals'],
        ])->assertStatus(422)->assertJsonValidationErrors(['transactions']);

        // 6. Restore pasangan transfer baru yang valid & hapus pasangan transfer lama secara utuh harus berhasil 200
        $restoreGroupId = (string) \Illuminate\Support\Str::uuid();
        $withoutOldPair = collect($state['transactions'])
            ->reject(fn ($tx) => in_array((string) $tx['id'], [(string) $outTx['id'], (string) $inTx['id']], true))
            ->values()
            ->all();

        $this->actingAs($user->fresh(), 'sanctum')->putJson('/api/state', [
            'base_version' => $state['state_version'],
            'pin' => '123456',
            'wallets' => $state['wallets'],
            'transactions' => array_merge($withoutOldPair, [
                [
                    'title' => 'Transfer ke ' . $to->name,
                    'type' => 'expense',
                    'category' => 'Transfer',
                    'amount' => 150000,
                    'wallet_id' => $from->id,
                    'date' => '2026-11-29',
                    'transfer_group_id' => $restoreGroupId,
                ],
                [
                    'title' => 'Transfer dari ' . $from->name,
                    'type' => 'income',
                    'category' => 'Transfer',
                    'amount' => 150000,
                    'wallet_id' => $to->id,
                    'date' => '2026-11-29',
                    'transfer_group_id' => $restoreGroupId,
                ],
            ]),
            'budgets' => $state['budgets'],
            'goals' => $state['goals'],
        ])->assertOk();

        $this->assertDatabaseMissing('transactions', ['id' => $outTx['id']]);
        $this->assertDatabaseMissing('transactions', ['id' => $inTx['id']]);
        $this->assertDatabaseCount('transactions', count($withoutOldPair) + 2);
    }

    public function test_idr_transaction_store_enforces_currency_decimals_while_update_preserves_legacy_decimals(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();
        $wallet = $user->wallets()->first();

        // 1. User IDR: POST /api/transactions menolak nominal < 1
        $this->actingAs($user, 'sanctum')->postJson('/api/transactions', [
            'title' => 'Sub-unit IDR',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 0.5,
            'wallet_id' => $wallet->id,
            'date' => '2026-11-30',
        ])->assertStatus(422)->assertJsonValidationErrors(['amount']);

        // 2. User IDR: POST /api/transactions membulatkan nominal desimal ke integer
        $created = $this->actingAs($user, 'sanctum')->postJson('/api/transactions', [
            'title' => 'Kopi Desimal',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 12345.6,
            'wallet_id' => $wallet->id,
            'date' => '2026-11-30',
        ]);
        $created->assertCreated()->assertJsonPath('data.amount', 12346);
        $this->assertDatabaseHas('transactions', [
            'id' => $created->json('data.id'),
            'amount' => 12346,
        ]);

        // 3. User IDR: PUT /api/transactions/{id} tetap izinkan nominal desimal/sub-unit legacy
        $legacyTx = $user->transactions()->create([
            'wallet_id' => $wallet->id,
            'title' => 'Transaksi Legacy USD',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 0.45,
            'date' => '2026-11-29',
        ]);

        $this->actingAs($user->fresh(), 'sanctum')->putJson("/api/transactions/{$legacyTx->id}", [
            'title' => 'Transaksi Legacy Diedit',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 0.75,
            'wallet_id' => $wallet->id,
            'date' => '2026-11-29',
        ])->assertOk()->assertJsonPath('data.amount', 0.75);

        // 4. User USD tetap boleh menyimpan nominal desimal < 1
        $user->update(['currency' => 'USD']);
        $this->actingAs($user->fresh(), 'sanctum')->postJson('/api/transactions', [
            'title' => 'USD Cents',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 0.55,
            'wallet_id' => $wallet->id,
            'date' => '2026-11-30',
        ])->assertCreated()->assertJsonPath('data.amount', 0.55);
    }

    public function test_state_sync_rejects_duplicate_budget_categories_case_insensitively(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();
        $state = $this->actingAs($user, 'sanctum')->getJson('/api/state')->assertOk()->json();
        $initialVersion = (int) $state['state_version'];

        $res = $this->actingAs($user->fresh(), 'sanctum')->putJson('/api/state', [
            'base_version' => $initialVersion,
            'pin' => '123456',
            'wallets' => $state['wallets'],
            'transactions' => $state['transactions'],
            'budgets' => [
                ['category' => 'Makanan', 'limit' => 2000000],
                ['category' => '  makanan  ', 'limit' => 3000000],
            ],
            'goals' => $state['goals'],
        ]);

        $res->assertStatus(422)
            ->assertJsonValidationErrors(['budgets.1.category']);

        $this->assertSame($initialVersion, (int) $user->fresh()->state_version);
    }

    public function test_transaction_search_supports_zero_query_string(): void
    {
        $user = User::create([
            'name' => 'Search Zero User',
            'username' => 'searchzero',
            'email' => 'searchzero@example.com',
            'password' => 'secret123',
        ]);
        $wallet = $user->wallets()->create(['name' => 'Utama', 'balance' => 100000]);

        $matching = $user->transactions()->create([
            'wallet_id' => $wallet->id,
            'title' => 'Cicilan 0%',
            'type' => 'expense',
            'category' => 'Belanja',
            'amount' => 50000,
            'date' => '2026-12-01',
        ]);
        $user->transactions()->create([
            'wallet_id' => $wallet->id,
            'title' => 'Kopi Susu',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 25000,
            'date' => '2026-12-01',
        ]);

        $res = $this->actingAs($user, 'sanctum')
            ->getJson('/api/transactions?q=0');

        $res->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $matching->id)
            ->assertJsonPath('data.0.title', 'Cicilan 0%');
    }

    public function test_state_sync_deduplicates_duplicate_goal_ids_without_overwriting(): void
    {
        $user = User::create([
            'name' => 'Dup Goal User',
            'username' => 'dupgoaluser',
            'email' => 'dupgoaluser@example.com',
            'password' => 'secret123',
        ]);
        $wallet = $user->wallets()->create(['name' => 'Utama', 'balance' => 100000]);
        $goal = $user->goals()->create([
            'title' => 'Dana Darurat',
            'target' => 15000000,
            'current' => 2000000,
        ]);

        $res = $this->actingAs($user, 'sanctum')->putJson('/api/state', [
            'base_version' => (int) $user->state_version,
            'wallets' => [['id' => $wallet->id, 'name' => 'Utama', 'balance' => 100000]],
            'transactions' => [],
            'budgets' => [],
            'goals' => [
                ['id' => $goal->id, 'title' => 'Dana Darurat Utama', 'target' => 20000000, 'current' => 5000000],
                ['id' => $goal->id, 'title' => 'Dana Darurat Kedua', 'target' => 10000000, 'current' => 1000000],
            ],
        ]);

        $res->assertOk()
            ->assertJsonCount(2, 'goals');

        $goals = $user->goals()->orderBy('id')->get();
        $this->assertCount(2, $goals);
        $this->assertSame($goal->id, $goals[0]->id);
        $this->assertSame('Dana Darurat Utama', $goals[0]->title);
        $this->assertNotSame($goal->id, $goals[1]->id);
        $this->assertSame('Dana Darurat Kedua', $goals[1]->title);
    }

    public function test_destroy_account_deletes_password_reset_token_for_mixed_case_email(): void
    {
        $user = User::create([
            'name' => 'Mixed Case Email User',
            'username' => 'mixedcaseemail',
            'email' => 'MixedCase.User@Example.COM',
            'password' => 'secret123',
        ]);

        \Illuminate\Support\Facades\DB::table('password_reset_tokens')->insert([
            'email' => 'mixedcase.user@example.com',
            'token' => \Illuminate\Support\Facades\Hash::make('dummy-reset-token'),
            'created_at' => now(),
        ]);

        $this->actingAs($user, 'sanctum')
            ->deleteJson('/api/account', [
                'password' => 'secret123',
            ])
            ->assertOk();

        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => 'mixedcase.user@example.com']);
    }

    public function test_state_sync_rejects_unknown_wallet_name(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();
        $state = $this->actingAs($user, 'sanctum')->getJson('/api/state')->json();
        $initialVersion = (int) $state['state_version'];

        $res = $this->actingAs($user, 'sanctum')->putJson('/api/state', [
            'base_version' => $initialVersion,
            'pin' => '123456',
            'wallets' => [
                ['name' => 'BCA Utama', 'balance' => 1000000],
            ],
            'transactions' => [
                [
                    'title' => 'Dompet Tak Dikenal',
                    'type' => 'expense',
                    'category' => 'Makanan',
                    'amount' => 25000,
                    'wallet' => 'Dompet Fiktif XYZ',
                    'date' => '2026-11-28',
                ],
            ],
            'budgets' => [],
            'goals' => [],
        ]);

        $res->assertStatus(422)
            ->assertJsonValidationErrors(['transactions.0.wallet']);

        $this->assertSame($initialVersion, (int) $user->fresh()->state_version);
    }

    public function test_verify_pin_endpoint_enforces_pin_or_password_and_shares_rate_limiter(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();

        // 1. User dengan PIN: PIN valid -> 200
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/pin/verify', ['pin' => '123456'])
            ->assertOk()
            ->assertJson(['verified' => true]);

        // 2. PIN salah 5x -> ke-6 terkunci 429 dan berbagi bucket lockout dengan /api/preferences
        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($user, 'sanctum')
                ->postJson('/api/pin/verify', ['pin' => '000000'])
                ->assertStatus(422)
                ->assertJsonValidationErrors(['pin']);
        }
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/pin/verify', ['pin' => '123456'])
            ->assertStatus(429)
            ->assertJsonStructure(['message', 'retry_after']);

        // 3. User tanpa PIN: wajib kata sandi valid
        $noPinUser = User::create([
            'name' => 'No Pin Privacy User',
            'username' => 'nopinprivacy',
            'email' => 'nopinprivacy@example.com',
            'password' => 'rahasia123',
            'privacy_mode' => true,
        ]);

        $this->actingAs($noPinUser, 'sanctum')
            ->postJson('/api/pin/verify', ['password' => 'salah'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['password']);

        $this->actingAs($noPinUser, 'sanctum')
            ->postJson('/api/pin/verify', ['password' => 'rahasia123'])
            ->assertOk()
            ->assertJson(['verified' => true]);
    }

    public function test_reset_data_and_destroy_account_lock_user_row_before_deleting_children(): void
    {
        $user = User::create([
            'name' => 'Lock Order User',
            'username' => 'lockorderuser',
            'email' => 'lockorder@example.com',
            'password' => 'rahasia123',
        ]);
        $wallet = $user->wallets()->create(['name' => 'Utama', 'balance' => 100000]);
        $user->transactions()->create([
            'wallet_id' => $wallet->id,
            'title' => 'Item',
            'type' => 'expense',
            'category' => 'Makanan',
            'amount' => 10000,
            'date' => '2026-11-28',
        ]);

        \Illuminate\Support\Facades\DB::flushQueryLog();
        \Illuminate\Support\Facades\DB::enableQueryLog();
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/reset-data', ['password' => 'rahasia123'])
            ->assertOk();
        $resetQueries = array_column(\Illuminate\Support\Facades\DB::getQueryLog(), 'query');
        \Illuminate\Support\Facades\DB::disableQueryLog();

        $driver = \Illuminate\Support\Facades\DB::getDriverName();
        $expectsForUpdate = in_array($driver, ['mysql', 'mariadb', 'pgsql'], true);

        $userLockIdx = null;
        $firstDeleteIdx = null;
        foreach ($resetQueries as $idx => $sql) {
            $norm = str_replace(['"', '`'], '', strtolower(trim($sql)));
            if (
                $userLockIdx === null
                && str_contains($norm, 'from users')
                && str_contains($norm, 'users.id = ?')
                && (! $expectsForUpdate || str_contains($norm, 'for update'))
            ) {
                $userLockIdx = $idx;
            }
            if ($firstDeleteIdx === null && str_starts_with($norm, 'delete from transactions')) {
                $firstDeleteIdx = $idx;
            }
        }
        $this->assertNotNull($userLockIdx, 'Expected user row lock query in ResetDataController.');
        $this->assertNotNull($firstDeleteIdx, 'Expected child delete query in ResetDataController.');
        $this->assertLessThan($firstDeleteIdx, $userLockIdx);

        \Illuminate\Support\Facades\DB::flushQueryLog();
        \Illuminate\Support\Facades\DB::enableQueryLog();
        $this->actingAs($user->fresh(), 'sanctum')
            ->deleteJson('/api/account', ['password' => 'rahasia123'])
            ->assertOk();
        $destroyQueries = array_column(\Illuminate\Support\Facades\DB::getQueryLog(), 'query');
        \Illuminate\Support\Facades\DB::disableQueryLog();

        $destroyUserLockIdx = null;
        $destroyFirstChildDeleteIdx = null;
        foreach ($destroyQueries as $idx => $sql) {
            $norm = str_replace(['"', '`'], '', strtolower(trim($sql)));
            if (
                $destroyUserLockIdx === null
                && str_contains($norm, 'from users')
                && str_contains($norm, 'users.id = ?')
                && (! $expectsForUpdate || str_contains($norm, 'for update'))
            ) {
                $destroyUserLockIdx = $idx;
            }
            if ($destroyFirstChildDeleteIdx === null && str_starts_with($norm, 'delete from personal_access_tokens')) {
                $destroyFirstChildDeleteIdx = $idx;
            }
        }
        $this->assertNotNull($destroyUserLockIdx, 'Expected user row lock query in destroyAccount.');
        $this->assertNotNull($destroyFirstChildDeleteIdx, 'Expected child delete query in destroyAccount.');
        $this->assertLessThan($destroyFirstChildDeleteIdx, $destroyUserLockIdx);
    }

    public function test_wallet_and_budget_crud_detect_non_ascii_case_insensitive_duplicates(): void
    {
        $user = User::create([
            'name' => 'Accent User',
            'username' => 'accentuser',
            'email' => 'accent@example.com',
            'password' => 'rahasia123',
        ]);

        // Wallet non-ASCII duplicate on store & update
        $w1 = $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets', ['name' => 'Crédit Agricole', 'balance' => 1000])
            ->assertCreated()
            ->json();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets', ['name' => 'crédit agricole', 'balance' => 500])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);

        $w2 = $this->actingAs($user, 'sanctum')
            ->postJson('/api/wallets', ['name' => 'Société', 'balance' => 500])
            ->assertCreated()
            ->json();

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/wallets/{$w2['id']}", ['name' => 'CRÉDIT AGRICOLE', 'balance' => 500])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);

        // Same wallet casing update should succeed
        $this->actingAs($user, 'sanctum')
            ->putJson("/api/wallets/{$w1['id']}", ['name' => 'crédit agricole', 'balance' => 1000])
            ->assertOk();

        // Budget non-ASCII duplicate on store & update
        $b1 = $this->actingAs($user, 'sanctum')
            ->postJson('/api/budgets', ['category' => 'Éducation', 'limit' => 500])
            ->assertCreated()
            ->json('data');

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/budgets', ['category' => 'éducation', 'limit' => 300])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['category']);

        $b2 = $this->actingAs($user, 'sanctum')
            ->postJson('/api/budgets', ['category' => 'Santé', 'limit' => 200])
            ->assertCreated()
            ->json('data');

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/budgets/{$b2['id']}", ['category' => 'ÉDUCATION', 'limit' => 200])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['category']);

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/budgets/{$b1['id']}", ['category' => 'éducation', 'limit' => 600])
            ->assertOk();
    }

    public function test_api_404_responses_are_localized_without_leaking_model_fqcn(): void
    {
        config(['app.debug' => false]);
        $user = User::where('email', 'demo@fintrack.local')->firstOrFail();

        $txResId = $this->actingAs($user, 'sanctum')
            ->withHeader('Accept-Language', 'id')
            ->getJson('/api/transactions/999999')
            ->assertNotFound();
        $this->assertStringNotContainsString('App\\Models', (string) $txResId->json('message'));
        $this->assertStringNotContainsString('No query results', (string) $txResId->json('message'));
        $txResId->assertJsonPath('message', \App\Support\ApiMessages::get('resource_not_found', [], 'id'));

        $walletResEn = $this->actingAs($user, 'sanctum')
            ->withHeader('Accept-Language', 'en')
            ->putJson('/api/wallets/999999', ['name' => 'Nope', 'balance' => 0])
            ->assertNotFound();
        $this->assertStringNotContainsString('App\\Models', (string) $walletResEn->json('message'));
        $walletResEn->assertJsonPath('message', \App\Support\ApiMessages::get('wallet_not_found', [], 'en'));

        $budgetResEn = $this->actingAs($user, 'sanctum')
            ->withHeader('Accept-Language', 'en')
            ->deleteJson('/api/budgets/999999')
            ->assertNotFound();
        $budgetResEn->assertJsonPath('message', \App\Support\ApiMessages::get('resource_not_found', [], 'en'));
    }

    public function test_state_sync_handles_5000_transactions_and_500_entities_scale_and_batch_budget_casing(): void
    {
        $user = User::create([
            'name' => 'Scale User',
            'username' => 'scaleuser5k',
            'email' => 'scale5k@example.com',
            'password' => 'rahasia123',
        ]);

        $wallets = [];
        for ($i = 1; $i <= 500; $i++) {
            $wallets[] = ['name' => "Wallet {$i}", 'balance' => $i * 100];
        }

        $budgets = [];
        for ($i = 1; $i <= 500; $i++) {
            $budgets[] = ['category' => "Category {$i}", 'limit' => $i * 1000];
        }

        $goals = [];
        for ($i = 1; $i <= 500; $i++) {
            $goals[] = ['title' => "Goal {$i}", 'target' => $i * 10000, 'current' => $i * 1000];
        }

        $transactions = [];
        for ($i = 1; $i <= 5000; $i++) {
            $walletIdx = (($i - 1) % 500) + 1;
            $transactions[] = [
                'title' => "Tx {$i}",
                'type' => $i % 2 === 0 ? 'income' : 'expense',
                'category' => 'Makanan',
                'amount' => 1000,
                'wallet' => "Wallet {$walletIdx}",
                'date' => '2026-11-28',
            ];
        }

        $res = $this->actingAs($user, 'sanctum')->putJson('/api/state', [
            'base_version' => (int) ($user->state_version ?? 1),
            'wallets' => $wallets,
            'transactions' => $transactions,
            'budgets' => $budgets,
            'goals' => $goals,
        ]);

        $res->assertOk();
        $this->assertSame(500, $user->wallets()->count());
        $this->assertSame(500, $user->budgets()->count());
        $this->assertSame(500, $user->goals()->count());
        $this->assertSame(5000, $user->transactions()->count());

        // Batch budget casing change without per-row UPDATE errors
        $recasedBudgets = array_map(
            fn ($b) => ['category' => strtoupper($b['category']), 'limit' => $b['limit']],
            array_slice($budgets, 0, 10)
        );
        $this->actingAs($user->fresh(), 'sanctum')->putJson('/api/state', [
            'base_version' => (int) $user->fresh()->state_version,
            'allow_empty' => true,
            'wallets' => [['name' => 'Wallet 1', 'balance' => 100]],
            'transactions' => [],
            'budgets' => $recasedBudgets,
            'goals' => [],
        ])->assertOk();

        $this->assertSame(10, $user->budgets()->count());
        $this->assertDatabaseHas('budgets', ['user_id' => $user->id, 'category' => 'CATEGORY 1']);
    }

    public function test_disabling_privacy_mode_without_pin_requires_password_and_rate_limits(): void
    {
        $user = User::create([
            'name' => 'No Pin Privacy',
            'username' => 'nopinprivacy',
            'email' => 'nopinprivacy@example.com',
            'password' => 'secret123',
            'pin' => null,
            'privacy_mode' => true,
        ]);

        // Tanpa current_password -> ditolak 422
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', ['privacy_mode' => false])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['current_password']);
        $this->assertTrue((bool) $user->fresh()->privacy_mode);

        // 5x password salah -> ditolak 422, percobaan ke-6 -> terkunci 429
        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($user, 'sanctum')
                ->putJson('/api/preferences', [
                    'privacy_mode' => false,
                    'current_password' => 'salah123',
                ])
                ->assertStatus(422)
                ->assertJsonValidationErrors(['current_password']);
        }

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/preferences', [
                'privacy_mode' => false,
                'current_password' => 'secret123',
            ])
            ->assertStatus(429)
            ->assertJsonStructure(['message', 'retry_after']);
        $this->assertTrue((bool) $user->fresh()->privacy_mode);

        // Akun tanpa PIN dengan password benar -> berhasil 200
        $other = User::create([
            'name' => 'No Pin Privacy Valid',
            'username' => 'nopinprivacyok',
            'email' => 'nopinprivacyok@example.com',
            'password' => 'secret123',
            'pin' => null,
            'privacy_mode' => true,
        ]);

        $this->actingAs($other, 'sanctum')
            ->putJson('/api/preferences', [
                'privacy_mode' => false,
                'current_password' => 'secret123',
            ])
            ->assertOk()
            ->assertJsonPath('privacy_mode', false);
        $this->assertFalse((bool) $other->fresh()->privacy_mode);
    }

    public function test_scheduled_cleanup_prunes_expired_reset_tokens_and_database_cache(): void
    {
        $schedule = app(\Illuminate\Console\Scheduling\Schedule::class);
        $events = collect($schedule->events());

        $this->assertTrue(
            $events->contains(fn ($event) => is_string($event->command) && str_contains($event->command, 'auth:clear-resets'))
        );

        $cachePruneEvent = $events->first(fn ($event) => $event->description === 'cache:prune-expired-database');
        $this->assertNotNull($cachePruneEvent);

        \Illuminate\Support\Facades\DB::table('cache')->insert([
            ['key' => 'expired-key', 'value' => '1', 'expiration' => time() - 60],
            ['key' => 'fresh-key', 'value' => '1', 'expiration' => time() + 600],
        ]);

        $prevStore = config('cache.default');
        config(['cache.default' => 'database']);
        try {
            $cachePruneEvent->run(app());
        } finally {
            config(['cache.default' => $prevStore]);
        }

        $this->assertDatabaseMissing('cache', ['key' => 'expired-key']);
        $this->assertDatabaseHas('cache', ['key' => 'fresh-key']);
    }
}
