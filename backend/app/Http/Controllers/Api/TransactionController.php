<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TransactionResource;
use App\Models\Transaction;
use App\Models\Wallet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class TransactionController extends Controller
{
    /** Filter opsional: ?type=income|expense &month=YYYY-MM &q=kata */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'type' => ['nullable', Rule::in(['income', 'expense'])],
            'month' => ['nullable', 'date_format:Y-m'],
            'q' => ['nullable', 'string', 'max:100'],
        ]);

        $query = $request->user()->transactions()->with('wallet:id,name');

        if (! empty($filters['type'])) {
            $query->where('type', $filters['type']);
        }
        if (! empty($filters['month'])) {
            [$y, $m] = explode('-', $filters['month']);
            $query->whereYear('date', $y)->whereMonth('date', $m);
        }
        if (! empty($filters['q'])) {
            $term = '%'.$filters['q'].'%';
            $query->where(fn ($w) => $w->where('title', 'like', $term)->orWhere('category', 'like', $term));
        }

        return TransactionResource::collection(
            $query->orderByDesc('date')->orderByDesc('id')->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);

        $transaction = DB::transaction(function () use ($request, $data) {
            $wallet = $this->lockOwnedWallet($request, $data['wallet_id']);

            $transaction = $request->user()->transactions()->create($data);
            $wallet->increment('balance', $transaction->signedAmount());

            return $transaction;
        });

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
        $data = $this->validated($request);

        DB::transaction(function () use ($request, $transaction, $data) {
            // 1) batalkan efek lama pada dompet lama, 2) terapkan efek baru pada dompet baru.
            $oldWallet = $this->lockOwnedWallet($request, $transaction->wallet_id);
            $oldWallet->decrement('balance', $transaction->signedAmount());

            $transaction->update($data);

            $newWallet = $this->lockOwnedWallet($request, $transaction->wallet_id);
            $newWallet->increment('balance', $transaction->signedAmount());
        });

        return new TransactionResource($transaction->fresh('wallet:id,name'));
    }

    public function destroy(Request $request, Transaction $transaction): JsonResponse
    {
        $this->authorizeOwner($request, $transaction);

        DB::transaction(function () use ($request, $transaction) {
            $wallet = $this->lockOwnedWallet($request, $transaction->wallet_id);
            $wallet->decrement('balance', $transaction->signedAmount());
            $transaction->delete();
        });

        return response()->json(null, 204);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'type' => ['required', Rule::in(['income', 'expense'])],
            'category' => ['required', 'string', 'max:80'],
            'amount' => ['required', 'integer', 'min:1', 'max:999999999999'],
            'wallet_id' => [
                'required', 'integer',
                Rule::exists('wallets', 'id')->where('user_id', $request->user()->id),
            ],
            'date' => ['required', 'date_format:Y-m-d'],
        ]);
    }

    private function lockOwnedWallet(Request $request, int $walletId): Wallet
    {
        return Wallet::where('user_id', $request->user()->id)
            ->lockForUpdate()
            ->findOrFail($walletId);
    }
}
