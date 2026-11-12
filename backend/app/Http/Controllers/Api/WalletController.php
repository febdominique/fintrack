<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Wallet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class WalletController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            $request->user()->wallets()->orderBy('id')->get(['id', 'name', 'balance'])
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => [
                'required', 'string', 'max:100',
                Rule::unique('wallets')->where('user_id', $request->user()->id),
            ],
            'balance' => ['nullable', 'integer'],
        ]);

        $wallet = $request->user()->wallets()->create([
            'name' => $data['name'],
            'balance' => $data['balance'] ?? 0,
        ]);

        return response()->json($wallet->only('id', 'name', 'balance'), 201);
    }

    public function update(Request $request, Wallet $wallet): JsonResponse
    {
        $this->authorizeOwner($request, $wallet);

        $data = $request->validate([
            'name' => [
                'required', 'string', 'max:100',
                Rule::unique('wallets')->where('user_id', $request->user()->id)->ignore($wallet->id),
            ],
        ]);

        // Saldo sengaja tidak bisa diubah langsung; saldo berubah lewat transaksi.
        $wallet->update($data);

        return response()->json($wallet->only('id', 'name', 'balance'));
    }

    public function destroy(Request $request, Wallet $wallet): JsonResponse
    {
        $this->authorizeOwner($request, $wallet);

        if ($wallet->transactions()->exists()) {
            return response()->json([
                'message' => 'Dompet masih memiliki transaksi dan tidak dapat dihapus.',
            ], 422);
        }

        $wallet->delete();

        return response()->json(null, 204);
    }
}
