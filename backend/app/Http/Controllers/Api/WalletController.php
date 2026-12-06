<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TransactionResource;
use App\Models\User;
use App\Models\Wallet;
use App\Support\ApiMessages;
use App\Support\MoneyAmount;
use App\Support\TransactionValidation;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class WalletController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            $request->user()->wallets()->orderBy('id')->get(['id', 'name', 'balance'])
                ->map(fn ($w) => [
                    'id' => $w->id,
                    'name' => $w->name,
                    'balance' => MoneyAmount::toApi($w->balance),
                ])
        );
    }

    public function store(Request $request): JsonResponse
    {
        if (is_string($request->input('name'))) {
            $request->merge(['name' => trim($request->input('name'))]);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'balance' => ['nullable', 'numeric', 'min:-999999999999', 'max:999999999999'],
        ]);
        $user = $request->user();

        try {
            $wallet = DB::transaction(function () use ($user, $data) {
                User::whereKey($user->id)->lockForUpdate()->first();

                $existingWallets = $user->wallets()->lockForUpdate()->get(['id', 'name']);
                $targetLower = mb_strtolower(trim((string) $data['name']));
                $exists = $existingWallets->contains(
                    fn ($w) => mb_strtolower(trim((string) $w->name)) === $targetLower
                );
                if ($exists) {
                    throw ValidationException::withMessages([
                        'name' => [ApiMessages::get('wallet_duplicate')],
                    ]);
                }

                if ($existingWallets->count() >= TransactionValidation::MAX_STATE_ENTITIES) {
                    throw ValidationException::withMessages([
                        'wallets' => [ApiMessages::get('wallets_max_limit', ['max' => TransactionValidation::MAX_STATE_ENTITIES])],
                    ]);
                }

                $wallet = $user->wallets()->create([
                    'name' => $data['name'],
                    'balance' => MoneyAmount::round($data['balance'] ?? 0, $user->currency),
                ]);
                $user->increment('state_version');

                return $wallet;
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'name' => [ApiMessages::get('wallet_duplicate')],
            ]);
        }
        $user->refresh();

        return response()->json([
            'id' => $wallet->id,
            'name' => $wallet->name,
            'balance' => MoneyAmount::toApi($wallet->balance),
        ], 201);
    }

    public function update(Request $request, Wallet $wallet): JsonResponse
    {
        $this->authorizeOwner($request, $wallet);

        if (is_string($request->input('name'))) {
            $request->merge(['name' => trim($request->input('name'))]);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'balance' => ['sometimes', 'nullable', 'numeric', 'min:-999999999999', 'max:999999999999'],
        ]);

        // wallets.balance adalah saldo awal; saldo berjalan dihitung dari transaksi.
        $updateData = ['name' => $data['name']];
        if (array_key_exists('balance', $data)) {
            $updateData['balance'] = MoneyAmount::round($data['balance'] ?? 0);
        }
        $user = $request->user();
        try {
            DB::transaction(function () use ($user, $wallet, $data, $updateData) {
                User::whereKey($user->id)->lockForUpdate()->first();

                $targetLower = mb_strtolower(trim((string) $data['name']));
                $exists = $user->wallets()
                    ->where('id', '!=', $wallet->id)
                    ->lockForUpdate()
                    ->get(['id', 'name'])
                    ->contains(fn ($w) => mb_strtolower(trim((string) $w->name)) === $targetLower);
                if ($exists) {
                    throw ValidationException::withMessages([
                        'name' => [ApiMessages::get('wallet_duplicate')],
                    ]);
                }

                $wallet->update($updateData);
                $user->increment('state_version');
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'name' => [ApiMessages::get('wallet_duplicate')],
            ]);
        }
        $user->refresh();

        return response()->json([
            'id' => $wallet->id,
            'name' => $wallet->name,
            'balance' => MoneyAmount::toApi($wallet->balance),
        ]);
    }

    public function destroy(Request $request, Wallet $wallet): JsonResponse
    {
        $this->authorizeOwner($request, $wallet);

        $user = $request->user();

        return DB::transaction(function () use ($request, $user, $wallet) {
            User::whereKey($user->id)->lockForUpdate()->first();

            if ($user->wallets()->lockForUpdate()->count() <= 1) {
                return response()->json([
                    'message' => ApiMessages::get('wallet_min_one'),
                ], 422);
            }

            if ($wallet->transactions()->exists()) {
                return response()->json([
                    'message' => ApiMessages::get('wallet_has_transactions'),
                ], 422);
            }

            try {
                $wallet->delete();
            } catch (QueryException $e) {
                if ((string) $e->getCode() === '23000') {
                    return response()->json([
                        'message' => ApiMessages::get('wallet_has_transactions'),
                    ], 422);
                }

                throw $e;
            }
            $user->increment('state_version');
            $request->user()->refresh();

            return response()->json(null, 204);
        });
    }

    public function transfer(Request $request): JsonResponse
    {
        $user = $request->user();
        $minAmount = MoneyAmount::minPositive($user->currency);

        $data = $request->validate([
            'from_wallet_id' => [
                'required', 'integer',
                Rule::exists('wallets', 'id')->where('user_id', $user->id),
            ],
            'to_wallet_id' => [
                'required', 'integer', 'different:from_wallet_id',
                Rule::exists('wallets', 'id')->where('user_id', $user->id),
            ],
            'amount' => ['required', 'numeric', 'min:' . $minAmount, 'max:999999999999'],
            'date' => ['nullable', 'date_format:Y-m-d'],
        ], [
            'to_wallet_id.different' => ApiMessages::get('wallet_transfer_same'),
        ]);

        $amount = MoneyAmount::round($data['amount'], $user->currency);

        [$fromWallet, $toWallet, $outTx, $inTx] = DB::transaction(function () use ($user, $data, $amount) {
            User::whereKey($user->id)->lockForUpdate()->first();

            $fromId = (int) $data['from_wallet_id'];
            $toId = (int) $data['to_wallet_id'];
            $locked = $user->wallets()
                ->whereIn('id', [$fromId, $toId])
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $from = $locked->get($fromId);
            $to = $locked->get($toId);
            if (! $from || ! $to) {
                abort(404);
            }

            if ($user->transactions()->count() + 2 > TransactionValidation::MAX_STATE_TRANSACTIONS) {
                throw ValidationException::withMessages([
                    'transactions' => [ApiMessages::get('transactions_max_limit', ['max' => TransactionValidation::MAX_STATE_TRANSACTIONS])],
                ]);
            }

            $netTransactions = (float) $from->transactions()
                ->selectRaw("COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0) as net")
                ->value('net');
            $currentBalance = round((float) $from->balance + $netTransactions, 2);

            if ($currentBalance + 0.00001 < (float) $amount) {
                throw ValidationException::withMessages([
                    'amount' => [ApiMessages::get('wallet_insufficient_balance')],
                ]);
            }

            $today = $data['date'] ?? now()->toDateString();
            $groupId = (string) Str::uuid();
            $outTx = $user->transactions()->create([
                'wallet_id' => $from->id,
                'title' => ApiMessages::get('transfer_to', ['name' => $to->name]),
                'type' => 'expense',
                'category' => 'Transfer',
                'amount' => $amount,
                'date' => $today,
                'transfer_group_id' => $groupId,
            ]);
            $inTx = $user->transactions()->create([
                'wallet_id' => $to->id,
                'title' => ApiMessages::get('transfer_from', ['name' => $from->name]),
                'type' => 'income',
                'category' => 'Transfer',
                'amount' => $amount,
                'date' => $today,
                'transfer_group_id' => $groupId,
            ]);
            $outTx->setRelation('wallet', $from);
            $inTx->setRelation('wallet', $to);
            $user->increment('state_version');

            return [$from, $to, $outTx, $inTx];
        });

        $request->user()->refresh();

        return response()->json([
            'from_wallet' => [
                'id' => $fromWallet->id,
                'name' => $fromWallet->name,
                'balance' => MoneyAmount::toApi($fromWallet->balance),
            ],
            'to_wallet' => [
                'id' => $toWallet->id,
                'name' => $toWallet->name,
                'balance' => MoneyAmount::toApi($toWallet->balance),
            ],
            'transactions' => [
                (new TransactionResource($outTx))->resolve($request),
                (new TransactionResource($inTx))->resolve($request),
            ],
        ]);
    }
}
