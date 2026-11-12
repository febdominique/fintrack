<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Budget;
use App\Models\Goal;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StateController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        // Jika user baru belum punya dompet, buatkan default
        if ($user->wallets()->count() === 0) {
            $user->wallets()->createMany([
                ['name' => 'BCA Utama', 'balance' => 14500000],
                ['name' => 'Mandiri Prioritas', 'balance' => 8200000],
                ['name' => 'GoPay / E-Wallet', 'balance' => 1650000],
                ['name' => 'Uang Tunai (Cash)', 'balance' => 850000],
            ]);
        }

        return response()->json($this->formatState($user));
    }

    public function update(Request $request): JsonResponse
    {
        // 1. Validasi Batas Longgar Payload (mencegah DoS memory sambil mengizinkan data puluhan ribu)
        $data = $request->validate([
            'base_version' => ['required', 'integer'],
            'allow_empty' => ['nullable', 'boolean'],
            'wallets' => ['required', 'array', 'max:500'],
            'wallets.*.id' => ['nullable'],
            'wallets.*.name' => ['required', 'string', 'max:100'],
            'wallets.*.balance' => ['nullable', 'numeric'],
            'transactions' => ['present', 'array', 'max:50000'],
            'transactions.*.id' => ['nullable'],
            'transactions.*.title' => ['required_with:transactions.*', 'string', 'max:150'],
            'transactions.*.type' => ['required_with:transactions.*', 'in:income,expense'],
            'transactions.*.category' => ['required_with:transactions.*', 'string', 'max:80'],
            'transactions.*.amount' => ['required_with:transactions.*', 'numeric', 'min:0'],
            'transactions.*.wallet' => ['nullable', 'string', 'max:100'],
            'transactions.*.wallet_id' => ['nullable', 'integer'],
            'transactions.*.date' => ['nullable', 'date'],
            'budgets' => ['nullable', 'array', 'max:500'],
            'budgets.*.id' => ['nullable'],
            'budgets.*.category' => ['required_with:budgets.*', 'string', 'max:80'],
            'budgets.*.limit' => ['nullable', 'numeric', 'min:0'],
            'budgets.*.limit_amount' => ['nullable', 'numeric', 'min:0'],
            'goals' => ['nullable', 'array', 'max:500'],
            'goals.*.id' => ['nullable'],
            'goals.*.title' => ['required_with:goals.*', 'string', 'max:150'],
            'goals.*.target' => ['nullable', 'numeric', 'min:0'],
            'goals.*.current' => ['nullable', 'numeric', 'min:0'],
        ]);

        $incomingTransactions = $data['transactions'] ?? [];
        $walletsData = $data['wallets'];
        $budgetsData = $data['budgets'] ?? [];
        $goalsData = $data['goals'] ?? [];

        return DB::transaction(function () use ($request, $data, $walletsData, $incomingTransactions, $budgetsData, $goalsData) {
            $userId = (int) $request->user()->id;
            $baseVersion = (int) $data['base_version'];

            // 2. Proteksi Konkurensi Atomik (Kompatibel SQLite & MySQL)
            // Update bersyarat atomik: jika base_version tidak cocok, baris terpengaruh = 0
            $affected = DB::table('users')
                ->where('id', $userId)
                ->where('state_version', $baseVersion)
                ->increment('state_version');

            if ($affected === 0) {
                $freshUser = User::findOrFail($userId);
                return response()->json([
                    'error' => 'VERSION_CONFLICT',
                    'message' => 'Data di server telah diperbarui oleh sesi atau perangkat lain. Halaman akan disinkronkan.',
                    'current_version' => (int) $freshUser->state_version,
                    'state' => $this->formatState($freshUser),
                ], 409);
            }

            $user = User::findOrFail($userId);

            // 3. Proteksi Kehilangan Data: Tolak Payload Transaksi Kosong Tanpa Konfirmasi
            $existingTxCount = $user->transactions()->count();
            if ($existingTxCount > 0 && count($incomingTransactions) === 0 && empty($data['allow_empty'])) {
                throw ValidationException::withMessages([
                    'transactions' => ['Penghapusan seluruh transaksi memerlukan konfirmasi eksplisit (allow_empty: true).'],
                ]);
            }

            // A. Sinkronisasi Dompet (Bulk Upsert per-chunk)
            $walletsUpsertData = [];
            $incomingWalletNames = [];
            foreach ($walletsData as $w) {
                $name = trim($w['name'] ?? '');
                if (empty($name)) continue;
                $incomingWalletNames[] = $name;
                $walletsUpsertData[] = [
                    'user_id' => $user->id,
                    'name' => $name,
                    'balance' => isset($w['balance']) ? (int) $w['balance'] : 0,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }

            if (!empty($walletsUpsertData)) {
                foreach (array_chunk($walletsUpsertData, 500) as $chunk) {
                    Wallet::upsert($chunk, ['user_id', 'name'], ['balance', 'updated_at']);
                }
            } else {
                $user->wallets()->firstOrCreate(['name' => 'Utama'], ['balance' => 0]);
                $incomingWalletNames[] = 'Utama';
            }

            $userWallets = $user->wallets()->get();
            $activeWalletIdsByName = $userWallets->pluck('id', 'name')->toArray();
            $retainedWalletDbIds = $userWallets->whereIn('name', $incomingWalletNames)->pluck('id')->toArray();
            $validUserWalletIds = $userWallets->pluck('id')->toArray();
            $fallbackWalletId = $retainedWalletDbIds[0] ?? ($userWallets->first()->id ?? null);

            // Hapus dompet yang tidak lagi ada jika tidak memiliki transaksi
            $user->wallets()
                ->whereNotIn('id', $retainedWalletDbIds)
                ->whereDoesntHave('transactions')
                ->delete();

            // B. Sinkronisasi Transaksi (Bulk Upsert & Insert per-chunk)
            $existingUserTxIds = $user->transactions()->pluck('id')->flip()->toArray();
            $retainedTxIds = [];
            $toUpdateTx = [];
            $toInsertTx = [];

            foreach ($incomingTransactions as $t) {
                $walletName = trim($t['wallet'] ?? '');
                $targetWalletId = null;

                if (!empty($walletName) && isset($activeWalletIdsByName[$walletName])) {
                    $targetWalletId = $activeWalletIdsByName[$walletName];
                } elseif (!empty($t['wallet_id'])) {
                    $requestedId = (int) $t['wallet_id'];
                    if (!in_array($requestedId, $validUserWalletIds, true)) {
                        throw ValidationException::withMessages([
                            'transactions' => ["Dompet ID {$requestedId} tidak valid atau bukan milik akun Anda."],
                        ]);
                    }
                    $targetWalletId = $requestedId;
                } else {
                    $targetWalletId = $fallbackWalletId;
                }

                $amount = max(0, (int) ($t['amount'] ?? 0));
                $title = substr(trim($t['title'] ?? 'Transaksi'), 0, 150);
                $type = in_array($t['type'] ?? '', ['income', 'expense']) ? $t['type'] : 'expense';
                $category = substr(trim($t['category'] ?? 'Lainnya'), 0, 80);
                $date = !empty($t['date']) ? $t['date'] : now()->toDateString();

                $txId = (!empty($t['id']) && is_numeric($t['id'])) ? (int) $t['id'] : null;

                if ($txId !== null && isset($existingUserTxIds[$txId])) {
                    $toUpdateTx[] = [
                        'id' => $txId,
                        'user_id' => $user->id,
                        'wallet_id' => $targetWalletId,
                        'title' => $title,
                        'type' => $type,
                        'category' => $category,
                        'amount' => $amount,
                        'date' => $date,
                        'updated_at' => now(),
                    ];
                    $retainedTxIds[] = $txId;
                } else {
                    $toInsertTx[] = [
                        'user_id' => $user->id,
                        'wallet_id' => $targetWalletId,
                        'title' => $title,
                        'type' => $type,
                        'category' => $category,
                        'amount' => $amount,
                        'date' => $date,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ];
                }
            }

            // Hapus transaksi yang tidak lagi tercantum di payload
            if (!empty($retainedTxIds)) {
                $user->transactions()->whereNotIn('id', $retainedTxIds)->delete();
            } elseif (!empty($data['allow_empty'])) {
                $user->transactions()->delete();
            }

            if (!empty($toUpdateTx)) {
                foreach (array_chunk($toUpdateTx, 500) as $chunk) {
                    Transaction::upsert($chunk, ['id'], ['wallet_id', 'title', 'type', 'category', 'amount', 'date', 'updated_at']);
                }
            }
            if (!empty($toInsertTx)) {
                foreach (array_chunk($toInsertTx, 500) as $chunk) {
                    Transaction::insert($chunk);
                }
            }

            // C. Sinkronisasi Anggaran (Bulk Upsert per-chunk by [user_id, category])
            $budgetsUpsertData = [];
            $incomingCategories = [];
            foreach ($budgetsData as $b) {
                $cat = trim($b['category'] ?? '');
                if (empty($cat)) continue;
                $cleanCat = substr($cat, 0, 80);
                $incomingCategories[] = $cleanCat;
                $budgetsUpsertData[] = [
                    'user_id' => $user->id,
                    'category' => $cleanCat,
                    'limit_amount' => max(0, (int) ($b['limit'] ?? $b['limit_amount'] ?? 0)),
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }

            if (!empty($budgetsUpsertData)) {
                foreach (array_chunk($budgetsUpsertData, 500) as $chunk) {
                    Budget::upsert($chunk, ['user_id', 'category'], ['limit_amount', 'updated_at']);
                }
                $user->budgets()->whereNotIn('category', $incomingCategories)->delete();
            } else {
                $user->budgets()->delete();
            }

            // D. Sinkronisasi Target Tabungan (Bulk Upsert & Insert per-chunk)
            $existingGoalIds = $user->goals()->pluck('id')->flip()->toArray();
            $retainedGoalIds = [];
            $toUpdateGoals = [];
            $toInsertGoals = [];

            foreach ($goalsData as $g) {
                $title = trim($g['title'] ?? '');
                if (empty($title)) continue;

                $target = max(0, (int) ($g['target'] ?? 0));
                $current = max(0, (int) ($g['current'] ?? 0));
                $goalId = (!empty($g['id']) && is_numeric($g['id'])) ? (int) $g['id'] : null;

                if ($goalId !== null && isset($existingGoalIds[$goalId])) {
                    $toUpdateGoals[] = [
                        'id' => $goalId,
                        'user_id' => $user->id,
                        'title' => substr($title, 0, 150),
                        'target' => $target,
                        'current' => $current,
                        'updated_at' => now(),
                    ];
                    $retainedGoalIds[] = $goalId;
                } else {
                    $toInsertGoals[] = [
                        'user_id' => $user->id,
                        'title' => substr($title, 0, 150),
                        'target' => $target,
                        'current' => $current,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ];
                }
            }

            if (!empty($retainedGoalIds)) {
                $user->goals()->whereNotIn('id', $retainedGoalIds)->delete();
            } else {
                $user->goals()->delete();
            }

            if (!empty($toUpdateGoals)) {
                foreach (array_chunk($toUpdateGoals, 500) as $chunk) {
                    Goal::upsert($chunk, ['id'], ['title', 'target', 'current', 'updated_at']);
                }
            }
            if (!empty($toInsertGoals)) {
                foreach (array_chunk($toInsertGoals, 500) as $chunk) {
                    Goal::insert($chunk);
                }
            }

            return response()->json($this->formatState($user->fresh()));
        });
    }

    private function formatState($user): array
    {
        $wallets = $user->wallets()->orderBy('id')->get()->map(fn ($w) => [
            'id' => $w->id,
            'name' => $w->name,
            'balance' => (int) $w->balance,
        ]);

        $walletsMap = $wallets->pluck('name', 'id')->toArray();

        $transactions = $user->transactions()->orderBy('date', 'desc')->orderBy('id', 'desc')->get()->map(fn ($t) => [
            'id' => (string) $t->id,
            'title' => $t->title,
            'type' => $t->type,
            'category' => $t->category,
            'amount' => (int) $t->amount,
            'wallet_id' => $t->wallet_id,
            'wallet' => $walletsMap[$t->wallet_id] ?? 'Utama',
            'date' => $t->date instanceof \DateTimeInterface ? $t->date->format('Y-m-d') : (string) $t->date,
        ]);

        $budgets = $user->budgets()->orderBy('id')->get()->map(fn ($b) => [
            'id' => $b->id,
            'category' => $b->category,
            'limit' => (int) $b->limit_amount,
        ]);

        $goals = $user->goals()->orderBy('id')->get()->map(fn ($g) => [
            'id' => $g->id,
            'title' => $g->title,
            'target' => (int) $g->target,
            'current' => (int) $g->current,
        ]);

        return [
            'state_version' => (int) ($user->state_version ?? 1),
            'wallets' => $wallets->values()->all(),
            'transactions' => $transactions->values()->all(),
            'budgets' => $budgets->values()->all(),
            'goals' => $goals->values()->all(),
        ];
    }
}
