<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TransactionResource;
use App\Models\Wallet;
use App\Support\ApiMessages;
use App\Support\MoneyAmount;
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
            'name' => [
                'required', 'string', 'max:100',
                function (string $attribute, mixed $value, \Closure $fail) use ($request) {
                    $exists = $request->user()->wallets()
                        ->whereRaw('LOWER(name) = ?', [mb_strtolower(trim((string) $value))])
                        ->exists();
                    if ($exists) {
                        $fail(ApiMessages::get('wallet_duplicate'));
                    }
                },
            ],
            'balance' => ['nullable', 'numeric', 'min:-999999999999', 'max:999999999999'],
        ]);

        $wallet = $request->user()->wallets()->create([
            'name' => $data['name'],
            'balance' => MoneyAmount::round($data['balance'] ?? 0, $request->user()->currency),
        ]);
        $request->user()->increment('state_version');
        $request->user()->refresh();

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
            'name' => [
                'required', 'string', 'max:100',
                function (string $attribute, mixed $value, \Closure $fail) use ($request, $wallet) {
                    $exists = $request->user()->wallets()
                        ->where('id', '!=', $wallet->id)
                        ->whereRaw('LOWER(name) = ?', [mb_strtolower(trim((string) $value))])
                        ->exists();
                    if ($exists) {
                        $fail(ApiMessages::get('wallet_duplicate'));
                    }
                },
            ],
            'balance' => ['sometimes', 'nullable', 'numeric', 'min:-999999999999', 'max:999999999999'],
        ]);

        // wallets.balance adalah saldo awal; saldo berjalan dihitung dari transaksi.
        $updateData = ['name' => $data['name']];
        if (array_key_exists('balance', $data)) {
            $updateData['balance'] = MoneyAmount::round($data['balance'] ?? 0, $request->user()->currency);
        }
        $wallet->update($updateData);
        $request->user()->increment('state_version');
        $request->user()->refresh();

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

            $wallet->delete();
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
        ], [
            'to_wallet_id.different' => ApiMessages::get('wallet_transfer_same'),
        ]);

        $amount = MoneyAmount::round($data['amount'], $user->currency);

        [$fromWallet, $toWallet, $outTx, $inTx] = DB::transaction(function () use ($user, $data, $amount) {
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

            $income = (float) $from->transactions()->where('type', 'income')->sum('amount');
            $expense = (float) $from->transactions()->where('type', 'expense')->sum('amount');
            $currentBalance = round((float) $from->balance + $income - $expense, 2);

            if ($currentBalance + 0.00001 < (float) $amount) {
                throw ValidationException::withMessages([
                    'amount' => [ApiMessages::get('wallet_insufficient_balance')],
                ]);
            }

            $today = now()->toDateString();
            $groupId = (string) Str::uuid();
            $outTx = $user->transactions()->create([
                'wallet_id' => $from->id,
                'title' => "Transfer ke {$to->name}",
                'type' => 'expense',
                'category' => 'Transfer',
                'amount' => $amount,
                'date' => $today,
                'transfer_group_id' => $groupId,
            ]);
            $inTx = $user->transactions()->create([
                'wallet_id' => $to->id,
                'title' => "Transfer dari {$from->name}",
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
