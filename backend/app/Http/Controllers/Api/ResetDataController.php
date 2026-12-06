<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ApiMessages;
use App\Support\SecretRateLimiter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ResetDataController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'password' => ['required', 'string'],
            'pin' => ['nullable', 'string', 'regex:/^\d{6}$/'],
        ]);

        SecretRateLimiter::verifyPasswordOrFail(
            $user,
            $data['password'],
            'password',
            ApiMessages::get('account_password_mismatch')
        );

        if (! empty($user->pin)) {
            SecretRateLimiter::verifyPinOrFail(
                $user,
                $data['pin'] ?? null,
                ApiMessages::get('pin_required')
            );
        }

        DB::transaction(function () use ($user) {
            User::whereKey($user->id)->lockForUpdate()->first();

            $user->transactions()->delete();
            $user->budgets()->delete();
            $user->goals()->delete();
            $user->wallets()->delete();

            $user->wallets()->create([
                'name' => ApiMessages::get('default_wallet_name'),
                'balance' => 0,
            ]);

            $user->increment('state_version');
        });

        $request->user()->refresh();

        return (new StateController())->index($request);
    }
}
