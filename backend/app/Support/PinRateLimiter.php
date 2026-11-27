<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class PinRateLimiter
{
    public const MAX_ATTEMPTS = 5;
    public const DECAY_SECONDS = 900; // 15 menit

    public static function key(User $user): string
    {
        return 'pin-attempt:' . $user->id;
    }

    public static function ensureNotLocked(User $user): void
    {
        $key = self::key($user);

        if (RateLimiter::tooManyAttempts($key, self::MAX_ATTEMPTS)) {
            $seconds = RateLimiter::availableIn($key);

            throw new HttpResponseException(response()->json([
                'message' => ApiMessages::get('pin_throttled', ['seconds' => $seconds]),
                'retry_after' => $seconds,
            ], 429));
        }
    }

    public static function verifyOrFail(User $user, ?string $pin, string $errorMessage): void
    {
        self::ensureNotLocked($user);

        if (empty($pin) || ! Hash::check($pin, (string) $user->pin)) {
            if (! empty($pin)) {
                RateLimiter::hit(self::key($user), self::DECAY_SECONDS);
            }

            throw ValidationException::withMessages([
                'pin' => [$errorMessage],
            ]);
        }

        RateLimiter::clear(self::key($user));
    }
}
