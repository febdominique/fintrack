<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class SecretRateLimiter
{
    public const MAX_ATTEMPTS = 5;
    public const DECAY_SECONDS = 900; // 15 menit

    public static function passwordKey(User $user): string
    {
        return 'password-attempt:' . $user->id;
    }

    public static function pinKey(User $user): string
    {
        return 'pin-attempt:' . $user->id;
    }

    public static function verifyPasswordOrFail(User $user, ?string $password, string $field, string $errorMessage): void
    {
        self::verifyOrFail(
            self::passwordKey($user),
            $password,
            $user->password,
            $field,
            $errorMessage,
            'password_throttled'
        );
    }

    public static function verifyPinOrFail(User $user, ?string $pin, string $errorMessage): void
    {
        self::verifyOrFail(
            self::pinKey($user),
            $pin,
            (string) $user->pin,
            'pin',
            $errorMessage,
            'pin_throttled'
        );
    }

    private static function ensureNotLocked(string $key, string $throttleMessageKey): void
    {
        if (RateLimiter::tooManyAttempts($key, self::MAX_ATTEMPTS)) {
            $seconds = RateLimiter::availableIn($key);

            throw new HttpResponseException(response()->json([
                'message' => ApiMessages::get($throttleMessageKey, ['seconds' => $seconds]),
                'retry_after' => $seconds,
            ], 429));
        }
    }

    private static function verifyOrFail(
        string $key,
        ?string $secret,
        string $hashedSecret,
        string $field,
        string $errorMessage,
        string $throttleMessageKey
    ): void {
        self::ensureNotLocked($key, $throttleMessageKey);

        if (empty($secret) || ! Hash::check($secret, $hashedSecret)) {
            if (! empty($secret)) {
                RateLimiter::hit($key, self::DECAY_SECONDS);
            }

            throw ValidationException::withMessages([
                $field => [$errorMessage],
            ]);
        }

        RateLimiter::clear($key);
    }
}
