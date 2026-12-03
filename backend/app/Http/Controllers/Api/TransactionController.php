<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TransactionResource;
use App\Models\Transaction;
use App\Support\ApiMessages;
use App\Support\MoneyAmount;
use App\Support\TransactionValidation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class TransactionController extends Controller
{
    /** Filter opsional: ?type=income|expense &month=YYYY-MM &q=kata */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'type' => ['nullable', Rule::in(['income', 'expense'])],
            'month' => ['nullable', 'date_format:Y-m'],
            'q' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = $request->user()->transactions()->with('wallet:id,name');

        if (! empty($filters['type'])) {
            $query->where('type', $filters['type']);
        }
        if (! empty($filters['month'])) {
            $monthStart = Carbon::createFromFormat('Y-m-d', $filters['month'] . '-01')->startOfMonth();
            $nextMonthStart = $monthStart->copy()->addMonth();
            $query->where('date', '>=', $monthStart->toDateString())
                ->where('date', '<', $nextMonthStart->toDateString());
        }
        if (! empty($filters['q'])) {
            $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $filters['q']);
            $term = '%'.$escaped.'%';
            $query->where(fn ($w) => $w
                ->whereRaw("title LIKE ? ESCAPE '!'", [$term])
                ->orWhereRaw("category LIKE ? ESCAPE '!'", [$term]));
        }

        $perPage = (int) ($filters['per_page'] ?? 50);

        return TransactionResource::collection(
            $query->orderByDesc('date')->orderByDesc('id')->paginate($perPage)
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);

        $transaction = DB::transaction(function () use ($request, $data) {
            if ($request->user()->transactions()->lockForUpdate()->count() >= TransactionValidation::MAX_STATE_TRANSACTIONS) {
                throw ValidationException::withMessages([
                    'transactions' => [ApiMessages::get('transactions_max_limit', ['max' => TransactionValidation::MAX_STATE_TRANSACTIONS])],
                ]);
            }

            // wallets.balance menyimpan saldo awal; saldo berjalan dihitung dari transaksi
            $transaction = $request->user()->transactions()->create($data);
            $request->user()->increment('state_version');

            return $transaction;
        });
        $request->user()->refresh();

        return (new TransactionResource($transaction->load('wallet:id,name')))
            ->response()->setStatusCode(201);
    }

    public function show(Request $request, Transaction $transaction): TransactionResource
    {
        $this->authorizeOwner($request, $transaction);

        return new TransactionResource($transaction->load('wallet:id,name'));
    }

    public function update(Request $request, Transaction $transaction): TransactionResource
    {
        $this->authorizeOwner($request, $transaction);
        if (! empty($transaction->transfer_group_id)) {
            throw ValidationException::withMessages([
                'transfer' => [ApiMessages::get('transfer_edit_not_allowed')],
            ]);
        }
        $data = $this->validated($request, true);

        DB::transaction(function () use ($request, $transaction, $data) {
            $transaction->update($data);
            $request->user()->increment('state_version');
        });
        $request->user()->refresh();

        return new TransactionResource($transaction->fresh('wallet:id,name'));
    }

    public function destroy(Request $request, Transaction $transaction): JsonResponse
    {
        $this->authorizeOwner($request, $transaction);

        DB::transaction(function () use ($request, $transaction) {
            if (! empty($transaction->transfer_group_id)) {
                $request->user()->transactions()
                    ->where('transfer_group_id', $transaction->transfer_group_id)
                    ->delete();
            } else {
                $transaction->delete();
            }
            $request->user()->increment('state_version');
        });
        $request->user()->refresh();

        return response()->json(null, 204);
    }

    private function validated(Request $request, bool $allowLegacyDecimals = false): array
    {
        if (! $request->filled('wallet_id') && $request->filled('wallet')) {
            $walletName = mb_strtolower(trim((string) $request->input('wallet')));
            $matched = $request->user()->wallets()
                ->get()
                ->first(fn ($w) => mb_strtolower($w->name) === $walletName);
            if (! $matched) {
                throw ValidationException::withMessages([
                    'wallet' => [ApiMessages::get('wallet_not_found')],
                ]);
            }
            $request->merge(['wallet_id' => $matched->id]);
        }

        $currency = $allowLegacyDecimals ? null : $request->user()->currency;
        $minAmount = $allowLegacyDecimals
            ? TransactionValidation::MIN_AMOUNT
            : MoneyAmount::minPositive($currency);

        $validated = $request->validate(
            TransactionValidation::singleRules((int) $request->user()->id, $minAmount)
        );

        $validated['amount'] = MoneyAmount::round($validated['amount'], $currency);

        return $validated;
    }
}
