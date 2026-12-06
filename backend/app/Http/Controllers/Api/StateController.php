<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Budget;
use App\Models\Goal;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Wallet;
use App\Support\ApiMessages;
use App\Support\MoneyAmount;
use App\Support\SecretRateLimiter;
use App\Support\TransactionValidation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StateController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        // Jika user belum punya dompet, buatkan 1 dompet awal bersaldo 0 (aman dari race condition)
        if ($user->wallets()->doesntExist()) {
            $user->wallets()->firstOrCreate(
                ['name' => ApiMessages::get('default_wallet_name')],
                ['balance' => 0]
            );
        }

        return response()->json($this->formatState($user));
    }

    public function update(Request $request): JsonResponse
    {
        $minPositive = TransactionValidation::MIN_AMOUNT;
        $maxAmount = TransactionValidation::MAX_AMOUNT;

        // 1. Validasi Batas Payload (mencegah DoS memory)
        $data = $request->validate(array_merge([
            'base_version' => ['required', 'integer'],
            'allow_empty' => ['nullable', 'boolean'],
            'pin' => ['nullable', 'string'],
            'wallets' => ['required', 'array', 'max:' . TransactionValidation::MAX_STATE_ENTITIES],
            'wallets.*.id' => ['nullable'],
            'wallets.*.name' => ['required', 'string', 'max:100'],
            'wallets.*.balance' => ['nullable', 'numeric', 'min:-' . $maxAmount, 'max:' . $maxAmount],
            'budgets' => ['nullable', 'array', 'max:' . TransactionValidation::MAX_STATE_ENTITIES],
            'budgets.*.id' => ['nullable'],
            'budgets.*.category' => ['required_with:budgets.*', 'string', 'max:80'],
            'budgets.*.limit' => ['nullable', 'numeric', 'min:' . $minPositive, 'max:' . $maxAmount],
            'budgets.*.limit_amount' => ['nullable', 'numeric', 'min:' . $minPositive, 'max:' . $maxAmount],
            'goals' => ['nullable', 'array', 'max:' . TransactionValidation::MAX_STATE_ENTITIES],
            'goals.*.id' => ['nullable'],
            'goals.*.title' => ['required_with:goals.*', 'string', 'max:150'],
            'goals.*.target' => ['required_with:goals.*', 'numeric', 'min:' . $minPositive, 'max:' . $maxAmount],
            'goals.*.current' => ['nullable', 'numeric', 'min:0', 'max:' . $maxAmount],
        ], TransactionValidation::stateSyncRules()));

        foreach ($data['budgets'] ?? [] as $index => $budget) {
            $resolvedLimit = $budget['limit'] ?? $budget['limit_amount'] ?? null;
            if ($resolvedLimit === null || (float) $resolvedLimit < $minPositive) {
                throw ValidationException::withMessages([
                    "budgets.{$index}.limit" => [ApiMessages::get('budget_limit_min', ['min' => $minPositive])],
                ]);
            }
        }

        foreach ($data['goals'] ?? [] as $index => $goal) {
            if ((float) ($goal['current'] ?? 0) > (float) ($goal['target'] ?? 0)) {
                throw ValidationException::withMessages([
                    "goals.{$index}.current" => [ApiMessages::get('goal_exceed_target')],
                ]);
            }
        }

        $authUser = $request->user();
        if (! empty($authUser->pin)) {
            SecretRateLimiter::verifyPinOrFail($authUser, $data['pin'] ?? null, ApiMessages::get('pin_required'));
        }

        $incomingTransactions = $data['transactions'] ?? [];
        $walletsData = $data['wallets'];
        $budgetsData = $data['budgets'] ?? [];
        $goalsData = $data['goals'] ?? [];

        return DB::transaction(function () use ($request, $data, $walletsData, $incomingTransactions, $budgetsData, $goalsData) {
            $userId = (int) $request->user()->id;
            $baseVersion = (int) $data['base_version'];

            // 2. Proteksi Konkurensi Atomik (Kompatibel SQLite & MySQL)
            $affected = DB::table('users')
                ->where('id', $userId)
                ->where('state_version', $baseVersion)
                ->increment('state_version');

            if ($affected === 0) {
                $freshUser = User::findOrFail($userId);
                $request->user()->refresh();
                return response()->json([
                    'error' => 'VERSION_CONFLICT',
                    'message' => ApiMessages::get('state_version_conflict'),
                    'current_version' => (int) $freshUser->state_version,
                    'state' => $this->formatState($freshUser),
                ], 409);
            }

            $user = User::findOrFail($userId);

            // 3. Proteksi Kehilangan Data: Tolak Payload Transaksi Kosong Tanpa Konfirmasi
            $existingTxCount = $user->transactions()->count();
            if ($existingTxCount > 0 && count($incomingTransactions) === 0 && empty($data['allow_empty'])) {
                throw ValidationException::withMessages([
                    'transactions' => [ApiMessages::get('state_empty_tx_confirm')],
                ]);
            }

            $walletContext = $this->syncWallets($user, $walletsData);
            $this->syncTransactions($user, $incomingTransactions, $walletContext, ! empty($data['allow_empty']));
            $this->syncBudgets($user, $budgetsData);
            $this->syncGoals($user, $goalsData);

            $request->user()->refresh();

            return response()->json($this->formatState($request->user()));
        });
    }

    /** @return array{activeByLower: array<string, int>, payloadIdMap: array<int, int>, retainedDbIds: array<int, int>, validIds: array<int, int>, fallbackId: ?int} */
    private function syncWallets(User $user, array $walletsData): array
    {
        $existingWallets = $user->wallets()->get()->keyBy('id');
        $existingByLowerName = [];
        foreach ($existingWallets as $ew) {
            $existingByLowerName[mb_strtolower($ew->name)] = $ew;
        }
        $claimedExplicitIds = [];
        foreach ($walletsData as $w) {
            $wid = (! empty($w['id']) && is_numeric($w['id'])) ? (int) $w['id'] : null;
            if ($wid !== null && $existingWallets->has($wid)) {
                $claimedExplicitIds[$wid] = true;
            }
        }

        $normalizedWallets = [];
        $seenLowerNames = [];
        $assignedIds = [];
        $payloadWalletIdToLowerName = [];
        foreach ($walletsData as $index => $w) {
            $name = mb_substr(trim($w['name'] ?? ''), 0, 100, 'UTF-8');
            if ($name === '') {
                continue;
            }
            $lowerName = mb_strtolower($name);
            if (isset($seenLowerNames[$lowerName])) {
                throw ValidationException::withMessages([
                    "wallets.{$index}.name" => [ApiMessages::get('wallet_duplicate_payload', ['name' => $name])],
                ]);
            }
            $seenLowerNames[$lowerName] = true;
            $walletId = (! empty($w['id']) && is_numeric($w['id'])) ? (int) $w['id'] : null;
            if ($walletId !== null && ! isset($payloadWalletIdToLowerName[$walletId])) {
                $payloadWalletIdToLowerName[$walletId] = $lowerName;
            }
            $resolvedId = ($walletId !== null && $existingWallets->has($walletId) && ! isset($assignedIds[$walletId]))
                ? $walletId
                : null;
            if ($resolvedId === null && isset($existingByLowerName[$lowerName])) {
                $candidateId = (int) $existingByLowerName[$lowerName]->id;
                if (! isset($claimedExplicitIds[$candidateId]) && ! isset($assignedIds[$candidateId])) {
                    $resolvedId = $candidateId;
                    $claimedExplicitIds[$candidateId] = true;
                }
            }
            if ($resolvedId !== null) {
                $assignedIds[$resolvedId] = true;
            }
            $normalizedWallets[$name] = [
                'id' => $resolvedId,
                'name' => $name,
                'balance' => isset($w['balance']) ? MoneyAmount::round($w['balance']) : 0,
            ];
        }

        $incomingWalletNames = array_keys($normalizedWallets);
        $retainedById = array_values(array_filter(array_column($normalizedWallets, 'id')));

        $walletsToRename = [];
        $walletsUpsertData = [];
        foreach ($normalizedWallets as $w) {
            if ($w['id'] !== null) {
                $walletsToRename[] = $w;
            } else {
                $walletsUpsertData[] = [
                    'user_id' => $user->id,
                    'name' => $w['name'],
                    'balance' => $w['balance'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }
        }

        $upsertNames = array_column($walletsUpsertData, 'name');

        // Hapus lebih dulu dompet yang tidak lagi tercantum jika tidak memiliki transaksi
        $user->wallets()
            ->when(! empty($retainedById), fn ($q) => $q->whereNotIn('id', $retainedById))
            ->when(! empty($upsertNames), fn ($q) => $q->whereNotIn('name', $upsertNames))
            ->whereDoesntHave('transactions')
            ->delete();

        if (! empty($walletsToRename)) {
            $retainedIdSet = array_flip($retainedById);
            $renameLowerSet = array_flip(array_map(fn ($w) => mb_strtolower($w['name']), $walletsToRename));
            $upsertLowerSet = array_flip(array_map(fn ($n) => mb_strtolower($n), $upsertNames));

            $now = now();
            $batchToken = uniqid();
            $orphanConflictIds = [];
            foreach ($existingWallets as $existing) {
                $lowerExisting = mb_strtolower($existing->name);
                if (
                    ! isset($retainedIdSet[$existing->id])
                    && ! isset($upsertLowerSet[$lowerExisting])
                    && isset($renameLowerSet[$lowerExisting])
                ) {
                    $orphanConflictIds[] = $existing->id;
                }
            }

            $tempRenameRows = [];
            if (! empty($orphanConflictIds)) {
                // Beri nama sementara secara batch hanya pada dompet orphan yang masih tersisa (memiliki transaksi)
                $survivingOrphans = $user->wallets()->whereIn('id', $orphanConflictIds)->get();
                foreach ($survivingOrphans as $orphan) {
                    $tempRenameRows[] = [
                        'id' => $orphan->id,
                        'user_id' => $user->id,
                        'name' => '__tmp_orphan_' . $orphan->id . '_' . $batchToken,
                        'balance' => $orphan->balance,
                        'created_at' => $orphan->created_at ?? $now,
                        'updated_at' => $now,
                    ];
                }
            }

            // Hindari bentrok UNIQUE(user_id, name) saat rename/tukar nama berantai antar-dompet secara batch
            $temporarilyRenamed = [];
            foreach ($walletsToRename as $w) {
                $existing = $existingWallets->get($w['id']);
                if (! $existing) {
                    continue;
                }
                $currentLower = mb_strtolower($existing->name);
                $targetLower = mb_strtolower($w['name']);
                if ($currentLower !== $targetLower && isset($renameLowerSet[$currentLower])) {
                    $tempRenameRows[] = [
                        'id' => $w['id'],
                        'user_id' => $user->id,
                        'name' => '__tmp_rename_' . $w['id'] . '_' . $batchToken,
                        'balance' => $existing->balance,
                        'created_at' => $existing->created_at ?? $now,
                        'updated_at' => $now,
                    ];
                    $temporarilyRenamed[$w['id']] = true;
                }
            }

            if (! empty($tempRenameRows)) {
                foreach (array_chunk($tempRenameRows, 500) as $chunk) {
                    Wallet::upsert($chunk, ['id'], ['name', 'updated_at']);
                }
            }

            $toUpdateWallets = [];
            foreach ($walletsToRename as $w) {
                $existing = $existingWallets->get($w['id']);
                // Lewati UPDATE bila nama dan saldo tidak berubah
                if (
                    $existing
                    && ! isset($temporarilyRenamed[$w['id']])
                    && $existing->name === $w['name']
                    && (float) $existing->balance === (float) $w['balance']
                ) {
                    continue;
                }
                $toUpdateWallets[] = [
                    'id' => $w['id'],
                    'user_id' => $user->id,
                    'name' => $w['name'],
                    'balance' => $w['balance'],
                    'created_at' => $existing?->created_at ?? $now,
                    'updated_at' => $now,
                ];
            }
            if (! empty($toUpdateWallets)) {
                foreach (array_chunk($toUpdateWallets, 500) as $chunk) {
                    Wallet::upsert($chunk, ['id'], ['name', 'balance', 'updated_at']);
                }
            }
        }

        if (! empty($walletsUpsertData)) {
            foreach (array_chunk($walletsUpsertData, 500) as $chunk) {
                Wallet::upsert($chunk, ['user_id', 'name'], ['balance', 'updated_at']);
            }
        }

        $userWallets = $user->wallets()->get();
        $activeByLower = [];
        foreach ($userWallets as $uw) {
            $activeByLower[mb_strtolower($uw->name)] = $uw->id;
        }
        $payloadIdMap = [];
        foreach ($payloadWalletIdToLowerName as $oldPayloadId => $lName) {
            if (isset($activeByLower[$lName])) {
                $payloadIdMap[$oldPayloadId] = $activeByLower[$lName];
            }
        }
        $incomingLowerSet = array_flip(array_map(fn ($n) => mb_strtolower($n), $incomingWalletNames));
        $retainedDbIds = $userWallets
            ->filter(fn ($uw) => isset($incomingLowerSet[mb_strtolower($uw->name)]))
            ->pluck('id')
            ->values()
            ->toArray();
        $validIds = $userWallets->pluck('id')->toArray();
        $fallbackId = $retainedDbIds[0] ?? ($userWallets->first()->id ?? null);

        return [
            'activeByLower' => $activeByLower,
            'payloadIdMap' => $payloadIdMap,
            'retainedDbIds' => $retainedDbIds,
            'validIds' => $validIds,
            'fallbackId' => $fallbackId,
        ];
    }

    private function syncTransactions(User $user, array $incomingTransactions, array $walletContext, bool $allowEmpty): void
    {
        $activeWalletIdsByLowerName = $walletContext['activeByLower'];
        $payloadWalletIdMap = $walletContext['payloadIdMap'];
        $retainedWalletDbIds = $walletContext['retainedDbIds'];
        $validUserWalletSet = array_flip($walletContext['validIds']);
        $fallbackWalletId = $walletContext['fallbackId'];

        // Pre-query seluruh wallet_id tak dikenal sekali di luar loop untuk mencegah N+1 IDOR check
        $unknownWalletIds = [];
        foreach ($incomingTransactions as $t) {
            $lowerWalletName = mb_strtolower(trim($t['wallet'] ?? ''));
            if ($lowerWalletName !== '' && isset($activeWalletIdsByLowerName[$lowerWalletName])) {
                continue;
            }
            if (! empty($t['wallet_id'])) {
                $requestedId = (int) $t['wallet_id'];
                if (! isset($payloadWalletIdMap[$requestedId]) && ! isset($validUserWalletSet[$requestedId])) {
                    $unknownWalletIds[$requestedId] = true;
                }
            }
        }
        $foreignWalletIds = empty($unknownWalletIds)
            ? []
            : Wallet::whereIn('id', array_keys($unknownWalletIds))
                ->where('user_id', '!=', $user->id)
                ->pluck('id')
                ->flip()
                ->all();

        $existingUserTx = $user->transactions()
            ->get(['id', 'wallet_id', 'title', 'type', 'category', 'amount', 'date', 'transfer_group_id'])
            ->keyBy('id');
        $retainedTxIds = [];
        $retainedTxLookup = [];
        $toUpdateTx = [];
        $toInsertTx = [];
        $transferGroups = [];

        foreach ($incomingTransactions as $index => $t) {
            $walletName = trim($t['wallet'] ?? '');
            $lowerWalletName = mb_strtolower($walletName);
            $targetWalletId = null;

            if ($lowerWalletName !== '' && isset($activeWalletIdsByLowerName[$lowerWalletName])) {
                $targetWalletId = $activeWalletIdsByLowerName[$lowerWalletName];
            } elseif (! empty($t['wallet_id'])) {
                $requestedId = (int) $t['wallet_id'];
                if (isset($payloadWalletIdMap[$requestedId])) {
                    $targetWalletId = $payloadWalletIdMap[$requestedId];
                } elseif (isset($validUserWalletSet[$requestedId])) {
                    $targetWalletId = $requestedId;
                } elseif (isset($foreignWalletIds[$requestedId])) {
                    throw ValidationException::withMessages([
                        'transactions' => [ApiMessages::get('wallet_id_invalid', ['id' => $requestedId])],
                    ]);
                } elseif ($lowerWalletName !== '') {
                    throw ValidationException::withMessages([
                        "transactions.{$index}.wallet" => [ApiMessages::get('wallet_not_found')],
                    ]);
                } else {
                    $targetWalletId = $fallbackWalletId;
                }
            } elseif ($lowerWalletName !== '') {
                throw ValidationException::withMessages([
                    "transactions.{$index}.wallet" => [ApiMessages::get('wallet_not_found')],
                ]);
            } else {
                $targetWalletId = $fallbackWalletId;
            }

            $amount = max(0, MoneyAmount::round($t['amount'] ?? 0));
            $title = mb_substr(trim($t['title'] ?? 'Transaksi'), 0, 150, 'UTF-8');
            $type = in_array($t['type'] ?? '', ['income', 'expense'], true) ? $t['type'] : 'expense';
            $category = mb_substr(trim($t['category'] ?? 'Lainnya'), 0, 80, 'UTF-8');
            $date = ! empty($t['date']) ? $t['date'] : now()->toDateString();
            $transferGroupId = ! empty($t['transfer_group_id'])
                ? mb_substr(trim((string) $t['transfer_group_id']), 0, 36, 'UTF-8')
                : null;

            $txId = (! empty($t['id']) && is_numeric($t['id'])) ? (int) $t['id'] : null;

            if ($txId !== null && $existingUserTx->has($txId) && ! isset($retainedTxLookup[$txId])) {
                $existing = $existingUserTx->get($txId);
                $existingGroupId = ! empty($existing->transfer_group_id)
                    ? trim((string) $existing->transfer_group_id)
                    : null;
                $existingDate = $existing->date instanceof \DateTimeInterface
                    ? $existing->date->format('Y-m-d')
                    : (string) $existing->date;

                if ($existingGroupId !== null) {
                    $unchanged = (int) $existing->wallet_id === (int) $targetWalletId
                        && (string) $existing->title === $title
                        && (string) $existing->type === $type
                        && (string) $existing->category === $category
                        && abs((float) MoneyAmount::round($existing->amount) - (float) $amount) < 0.00001
                        && $existingDate === $date
                        && $existingGroupId === $transferGroupId;

                    if (! $unchanged) {
                        throw ValidationException::withMessages([
                            'transactions' => [ApiMessages::get('transfer_edit_not_allowed')],
                        ]);
                    }

                    $retainedTxIds[] = $txId;
                    $retainedTxLookup[$txId] = true;
                    $transferGroups[$transferGroupId][] = [
                        'wallet_id' => $targetWalletId,
                        'type' => $type,
                        'category' => $category,
                        'amount' => $amount,
                        'date' => $date,
                    ];
                } else {
                    if ($transferGroupId !== null) {
                        throw ValidationException::withMessages([
                            'transactions' => [ApiMessages::get('transfer_edit_not_allowed')],
                        ]);
                    }

                    $toUpdateTx[] = [
                        'id' => $txId,
                        'user_id' => $user->id,
                        'wallet_id' => $targetWalletId,
                        'title' => $title,
                        'type' => $type,
                        'category' => $category,
                        'amount' => $amount,
                        'date' => $date,
                        'transfer_group_id' => null,
                        'updated_at' => now(),
                    ];
                    $retainedTxIds[] = $txId;
                    $retainedTxLookup[$txId] = true;
                }
            } else {
                $toInsertTx[] = [
                    'user_id' => $user->id,
                    'wallet_id' => $targetWalletId,
                    'title' => $title,
                    'type' => $type,
                    'category' => $category,
                    'amount' => $amount,
                    'date' => $date,
                    'transfer_group_id' => $transferGroupId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
                if ($transferGroupId !== null) {
                    $transferGroups[$transferGroupId][] = [
                        'wallet_id' => $targetWalletId,
                        'type' => $type,
                        'category' => $category,
                        'amount' => $amount,
                        'date' => $date,
                    ];
                }
            }
        }

        foreach ($transferGroups as $legs) {
            if (count($legs) !== 2) {
                throw ValidationException::withMessages([
                    'transactions' => [ApiMessages::get('transfer_group_invalid')],
                ]);
            }
            [$a, $b] = $legs;
            $types = [$a['type'], $b['type']];
            sort($types);
            $validPair = $types === ['expense', 'income']
                && abs((float) $a['amount'] - (float) $b['amount']) < 0.00001
                && (int) $a['wallet_id'] !== (int) $b['wallet_id']
                && $a['date'] === $b['date']
                && mb_strtolower($a['category']) === 'transfer'
                && mb_strtolower($b['category']) === 'transfer';

            if (! $validPair) {
                throw ValidationException::withMessages([
                    'transactions' => [ApiMessages::get('transfer_group_invalid')],
                ]);
            }
        }

        // Hapus transaksi yang tidak lagi tercantum di payload secara per-chunk (hindari batas variabel SQLite)
        if (! empty($retainedTxIds) || $allowEmpty || ! empty($toInsertTx)) {
            $txIdsToDelete = [];
            foreach ($existingUserTx->keys() as $existingTxId) {
                if (! isset($retainedTxLookup[$existingTxId])) {
                    $txIdsToDelete[] = $existingTxId;
                }
            }
            foreach (array_chunk($txIdsToDelete, 500) as $chunk) {
                $user->transactions()->whereIn('id', $chunk)->delete();
            }
        }

        if (! empty($toUpdateTx)) {
            foreach (array_chunk($toUpdateTx, 500) as $chunk) {
                Transaction::upsert($chunk, ['id'], ['wallet_id', 'title', 'type', 'category', 'amount', 'date', 'updated_at']);
            }
        }
        if (! empty($toInsertTx)) {
            foreach (array_chunk($toInsertTx, 500) as $chunk) {
                Transaction::insert($chunk);
            }
        }

        // Bersihkan dompet sementara yang namanya bertabrakan jika transaksinya sudah pindah/dihapus
        $remainingOrphans = $user->wallets()->where('name', 'like', '__tmp_orphan_%')->get();
        foreach ($remainingOrphans as $orphan) {
            if ($orphan->transactions()->exists()) {
                throw ValidationException::withMessages([
                    'wallets' => [ApiMessages::get('wallet_cannot_delete_active')],
                ]);
            }
            $orphan->delete();
        }

        // Hapus dompet non-retained yang kini tidak lagi memiliki transaksi setelah sinkronisasi transaksi
        if (! empty($retainedWalletDbIds)) {
            $user->wallets()
                ->whereNotIn('id', $retainedWalletDbIds)
                ->whereDoesntHave('transactions')
                ->delete();
        }
    }

    private function syncBudgets(User $user, array $budgetsData): void
    {
        $now = now();
        $existingBudgetsByLower = [];
        foreach ($user->budgets()->get() as $eb) {
            $existingBudgetsByLower[mb_strtolower(trim($eb->category))] = $eb;
        }
        $budgetsToUpdateById = [];
        $budgetsToInsert = [];
        $incomingLowerCategories = [];
        foreach ($budgetsData as $index => $b) {
            $cat = trim($b['category'] ?? '');
            if ($cat === '') {
                continue;
            }
            $cleanCat = mb_substr($cat, 0, 80, 'UTF-8');
            $lowerCat = mb_strtolower($cleanCat);
            if (isset($incomingLowerCategories[$lowerCat])) {
                throw ValidationException::withMessages([
                    "budgets.{$index}.category" => [ApiMessages::get('budget_duplicate_payload', ['category' => $cleanCat])],
                ]);
            }
            $incomingLowerCategories[$lowerCat] = $cleanCat;
            $limitAmount = max(0, MoneyAmount::round($b['limit'] ?? $b['limit_amount'] ?? 0));

            if (isset($existingBudgetsByLower[$lowerCat])) {
                $existing = $existingBudgetsByLower[$lowerCat];
                if ($existing->category !== $cleanCat || (float) $existing->limit_amount !== (float) $limitAmount) {
                    $budgetsToUpdateById[] = [
                        'id' => $existing->id,
                        'user_id' => $user->id,
                        'category' => $cleanCat,
                        'limit_amount' => $limitAmount,
                        'created_at' => $existing->created_at ?? $now,
                        'updated_at' => $now,
                    ];
                }
            } else {
                $budgetsToInsert[] = [
                    'user_id' => $user->id,
                    'category' => $cleanCat,
                    'limit_amount' => $limitAmount,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
        }

        $budgetIdsToDelete = [];
        foreach ($existingBudgetsByLower as $lowerKey => $existing) {
            if (! isset($incomingLowerCategories[$lowerKey])) {
                $budgetIdsToDelete[] = $existing->id;
            }
        }
        foreach (array_chunk($budgetIdsToDelete, 500) as $chunk) {
            $user->budgets()->whereIn('id', $chunk)->delete();
        }

        if (! empty($budgetsToUpdateById)) {
            foreach (array_chunk($budgetsToUpdateById, 500) as $chunk) {
                Budget::upsert($chunk, ['id'], ['category', 'limit_amount', 'updated_at']);
            }
        }
        if (! empty($budgetsToInsert)) {
            foreach (array_chunk($budgetsToInsert, 500) as $chunk) {
                Budget::upsert($chunk, ['user_id', 'category'], ['limit_amount', 'updated_at']);
            }
        }
    }

    private function syncGoals(User $user, array $goalsData): void
    {
        $existingGoalIds = $user->goals()->pluck('id')->flip()->toArray();
        $retainedGoalLookup = [];
        $toUpdateGoals = [];
        $toInsertGoals = [];

        foreach ($goalsData as $g) {
            $title = trim($g['title'] ?? '');
            if ($title === '') {
                continue;
            }

            $target = max(0, MoneyAmount::round($g['target'] ?? 0));
            $current = max(0, MoneyAmount::round($g['current'] ?? 0));
            $goalId = (! empty($g['id']) && is_numeric($g['id'])) ? (int) $g['id'] : null;

            if ($goalId !== null && isset($existingGoalIds[$goalId]) && ! isset($retainedGoalLookup[$goalId])) {
                $toUpdateGoals[] = [
                    'id' => $goalId,
                    'user_id' => $user->id,
                    'title' => mb_substr($title, 0, 150, 'UTF-8'),
                    'target' => $target,
                    'current' => $current,
                    'updated_at' => now(),
                ];
                $retainedGoalLookup[$goalId] = true;
            } else {
                $toInsertGoals[] = [
                    'user_id' => $user->id,
                    'title' => mb_substr($title, 0, 150, 'UTF-8'),
                    'target' => $target,
                    'current' => $current,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }
        }

        $goalIdsToDelete = [];
        foreach (array_keys($existingGoalIds) as $existingGoalId) {
            if (! isset($retainedGoalLookup[$existingGoalId])) {
                $goalIdsToDelete[] = $existingGoalId;
            }
        }
        foreach (array_chunk($goalIdsToDelete, 500) as $chunk) {
            $user->goals()->whereIn('id', $chunk)->delete();
        }

        if (! empty($toUpdateGoals)) {
            foreach (array_chunk($toUpdateGoals, 500) as $chunk) {
                Goal::upsert($chunk, ['id'], ['title', 'target', 'current', 'updated_at']);
            }
        }
        if (! empty($toInsertGoals)) {
            foreach (array_chunk($toInsertGoals, 500) as $chunk) {
                Goal::insert($chunk);
            }
        }
    }

    private function formatState($user): array
    {
        $wallets = $user->wallets()->orderBy('id')->get()->map(fn ($w) => [
            'id' => $w->id,
            'name' => $w->name,
            'balance' => MoneyAmount::toApi($w->balance),
        ]);

        $walletsMap = $wallets->pluck('name', 'id')->toArray();

        // shortcut: single-shot /api/state caps at 5,000 transactions; migrate to paginated /api/transactions + server-side aggregates if users outgrow 5k
        $transactions = $user->transactions()
            ->orderBy('date', 'desc')
            ->orderBy('id', 'desc')
            ->limit(TransactionValidation::MAX_STATE_TRANSACTIONS)
            ->get()
            ->map(fn ($t) => [
            'id' => (string) $t->id,
            'title' => $t->title,
            'type' => $t->type,
            'category' => $t->category,
            'amount' => MoneyAmount::toApi($t->amount),
            'wallet_id' => $t->wallet_id,
            'wallet' => $walletsMap[$t->wallet_id] ?? ApiMessages::get('default_wallet_name'),
            'date' => $t->date instanceof \DateTimeInterface ? $t->date->format('Y-m-d') : (string) $t->date,
            'transfer_group_id' => $t->transfer_group_id,
        ]);

        $budgets = $user->budgets()->orderBy('id')->get()->map(fn ($b) => [
            'id' => $b->id,
            'category' => $b->category,
            'limit' => MoneyAmount::toApi($b->limit_amount),
        ]);

        $goals = $user->goals()->orderBy('id')->get()->map(fn ($g) => [
            'id' => $g->id,
            'title' => $g->title,
            'target' => MoneyAmount::toApi($g->target),
            'current' => MoneyAmount::toApi($g->current),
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
