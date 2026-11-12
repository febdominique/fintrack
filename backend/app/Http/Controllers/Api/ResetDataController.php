<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ResetDataController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        DB::transaction(function () use ($user) {
            $user->transactions()->delete();
            $user->budgets()->delete();
            $user->goals()->delete();
            $user->wallets()->delete();

            $user->wallets()->createMany([
                ['name' => 'BCA Utama', 'balance' => 14500000],
                ['name' => 'Mandiri Prioritas', 'balance' => 8200000],
                ['name' => 'GoPay / E-Wallet', 'balance' => 1650000],
                ['name' => 'Uang Tunai (Cash)', 'balance' => 850000],
            ]);
        });

        $stateController = new StateController();
        return $stateController->index($request);
    }
}
