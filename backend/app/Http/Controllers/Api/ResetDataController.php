<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\ApiMessages;
use App\Support\PinRateLimiter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class ResetDataController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'password' => ['required', 'string'],
            'pin' => ['nullable', 'string', 'regex:/^\d{6}$/'],
        ]);

        if (! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'password' => [ApiMessages::get('account_password_mismatch')],
            ]);
        }

        if (! empty($user->pin)) {
            PinRateLimiter::verifyOrFail(
                $user,
                $data['pin'] ?? null,
                ApiMessages::get('pin_required')
            );
        }

        DB::transaction(function () use ($user) {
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
