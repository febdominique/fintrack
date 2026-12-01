<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class PasswordRateLimiter
{
    public const MAX_ATTEMPTS = 5;
    public const DECAY_SECONDS = 900; // 15 menit

    public static function key(User $user): string
    {
        return 'password-attempt:' . $user->id;
    }

    public static function ensureNotLocked(User $user): void
    {
        $key = self::key($user);

        if (RateLimiter::tooManyAttempts($key, self::MAX_ATTEMPTS)) {
            $seconds = RateLimiter::availableIn($key);

            throw new HttpResponseException(response()->json([
                'message' => ApiMessages::get('password_throttled', ['seconds' => $seconds]),
                'retry_after' => $seconds,
            ], 429));
        }
    }

    public static function verifyOrFail(User $user, ?string $password, string $field, string $errorMessage): void
    {
        self::ensureNotLocked($user);

        if (empty($password) || ! Hash::check($password, $user->password)) {
            if (! empty($password)) {
                RateLimiter::hit(self::key($user), self::DECAY_SECONDS);
            }

            throw ValidationException::withMessages([
                $field => [$errorMessage],
            ]);
        }

        RateLimiter::clear(self::key($user));
    }
}
