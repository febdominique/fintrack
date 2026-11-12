<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FinTrackIntegrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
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
        $res->assertStatus(422);
    }

    public function test_state_sync_rejects_empty_transactions_without_confirmation(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();
        $this->assertGreaterThan(0, $user->transactions()->count());

        $payload = [
            'base_version' => $user->state_version,
            'wallets' => [
                ['name' => 'BCA Utama', 'balance' => 1000000],
            ],
            'transactions' => [], // sengaja dikosongkan tanpa konfirmasi
            'allow_empty' => false,
        ];

        $res = $this->actingAs($user)->putJson('/api/state', $payload);
        $res->assertStatus(422);
    }

    public function test_state_sync_version_conflict_returns_409(): void
    {
        $user = User::where('email', 'demo@fintrack.local')->first();

        $payload = [
            'base_version' => 999, // versi usang / tidak cocok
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

    public function test_throttle_returns_429_when_limit_exceeded(): void
    {
        for ($i = 0; $i < 30; $i++) {
            $this->getJson('/api/check-availability?username=test' . $i)->assertOk();
        }

        // Request ke-31 harus menerima 429 Too Many Requests
        $res = $this->getJson('/api/check-availability?username=test31');
        $res->assertStatus(429);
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
}
