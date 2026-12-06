<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ApiMessages;
use App\Support\MoneyAmount;
use App\Support\SecretRateLimiter;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    private const ALLOWED_PREFERENCE_KEYS = [
        'number_format',
        'ratio_needs',
        'ratio_wants',
        'ratio_savings',
        'notify_budget_80',
        'notify_low_balance',
    ];

    private const LOGIN_IP_MAX_ATTEMPTS = 5;
    private const LOGIN_IP_DECAY_SECONDS = 60;
    private const FORGOT_EMAIL_MAX_ATTEMPTS = 1;
    private const FORGOT_EMAIL_DECAY_SECONDS = 60;

    private static ?string $dummyPasswordHash = null;

    public function register(Request $request): JsonResponse
    {
        $request->merge([
            'username' => is_string($request->input('username')) ? strtolower(trim($request->input('username'))) : $request->input('username'),
            'email' => is_string($request->input('email')) ? strtolower(trim($request->input('email'))) : $request->input('email'),
        ]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'username' => [
                'required', 'string', 'min:3', 'max:50', 'alpha_dash',
                function (string $attribute, mixed $value, \Closure $fail) {
                    if (User::where('username', strtolower((string) $value))->exists()) {
                        $fail(ApiMessages::get('username_taken'));
                    }
                },
            ],
            'email' => [
                'required', 'email', 'max:150',
                function (string $attribute, mixed $value, \Closure $fail) {
                    if (User::where('email', strtolower((string) $value))->exists()) {
                        $fail(ApiMessages::get('email_taken'));
                    }
                },
            ],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'confirmed', Password::min(8)],
            'currency' => ['nullable', 'string', Rule::in(MoneyAmount::SUPPORTED_CURRENCIES)],
            'payday_cycle' => ['nullable', 'integer', 'between:1,31'],
            'pin' => ['nullable', 'digits:6'],
            'privacy_mode' => ['nullable', 'boolean'],
            'wallet_name' => ['nullable', 'string', 'max:100'],
            'initial_balance' => ['nullable', 'numeric', 'min:0', 'max:999999999999'],
            'preferences' => ['nullable', 'array:' . implode(',', self::ALLOWED_PREFERENCE_KEYS)],
            'preferences.number_format' => ['sometimes', 'string', 'in:dot,comma'],
            'preferences.ratio_needs' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'preferences.ratio_wants' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'preferences.ratio_savings' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'preferences.notify_budget_80' => ['sometimes', 'boolean'],
            'preferences.notify_low_balance' => ['sometimes', 'boolean'],
        ]);

        $incomingPreferences = ! empty($data['preferences'])
            ? Arr::only($data['preferences'], self::ALLOWED_PREFERENCE_KEYS)
            : null;

        if ($incomingPreferences !== null) {
            $this->validatePreferencesRatio($incomingPreferences);
        }

        try {
            $user = DB::transaction(function () use ($data, $incomingPreferences) {
                $user = User::create([
                    'name' => $data['name'],
                    'username' => strtolower($data['username']),
                    'email' => strtolower($data['email']),
                    'phone' => $data['phone'] ?? null,
                    'password' => $data['password'],
                    'currency' => $data['currency'] ?? 'IDR',
                    'payday_cycle' => $data['payday_cycle'] ?? 25,
                    'pin' => $data['pin'] ?? null,
                    'privacy_mode' => $data['privacy_mode'] ?? false,
                    'preferences' => $incomingPreferences,
                ]);

                // Buat dompet perdana yang didaftarkan saat wizard pendaftaran
                $walletName = !empty($data['wallet_name']) ? trim($data['wallet_name']) : ApiMessages::get('default_register_wallet');
                $initialBalance = isset($data['initial_balance'])
                    ? MoneyAmount::round($data['initial_balance'], $user->currency)
                    : 0;

                $user->wallets()->create([
                    'name' => $walletName,
                    'balance' => $initialBalance,
                ]);

                return $user;
            });
        } catch (UniqueConstraintViolationException) {
            $errors = [];
            if (User::where('username', strtolower($data['username']))->exists()) {
                $errors['username'] = [ApiMessages::get('username_taken')];
            }
            if (User::where('email', strtolower($data['email']))->exists()) {
                $errors['email'] = [ApiMessages::get('email_taken')];
            }
            throw ValidationException::withMessages($errors ?: ['email' => [ApiMessages::get('email_taken')]]);
        }

        if ($request->hasSession()) {
            Auth::guard('web')->login($user);
            $request->session()->regenerate();

            return response()->json([
                'user' => $this->userPayload($user),
            ], 201);
        }

        return response()->json([
            'user' => $this->userPayload($user),
            'token' => $user->createToken('fintrack')->plainTextToken,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'login' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $loginTarget = strtolower(trim($data['login']));
        $user = User::where(function ($query) use ($loginTarget) {
            $query->where('email', $loginTarget)
                ->orWhere('username', $loginTarget);
        })->first();

        $ipThrottleKey = ($user ? 'login-user:' . $user->id : 'login-raw:' . $loginTarget) . '|' . $request->ip();
        if (RateLimiter::tooManyAttempts($ipThrottleKey, self::LOGIN_IP_MAX_ATTEMPTS)) {
            $seconds = RateLimiter::availableIn($ipThrottleKey);

            return response()->json([
                'message' => ApiMessages::get('login_throttled', ['seconds' => $seconds]),
                'retry_after' => $seconds,
            ], 429);
        }

        $passwordMatches = Hash::check($data['password'], $user ? $user->password : self::dummyPasswordHash());
        if (! $user || ! $passwordMatches) {
            RateLimiter::hit($ipThrottleKey, self::LOGIN_IP_DECAY_SECONDS);

            throw ValidationException::withMessages([
                'login' => [ApiMessages::get('login_invalid')],
            ]);
        }

        RateLimiter::clear($ipThrottleKey);

        if ($request->hasSession()) {
            Auth::guard('web')->login($user);
            $request->session()->regenerate();

            return response()->json([
                'user' => $this->userPayload($user),
            ]);
        }

        return response()->json([
            'user' => $this->userPayload($user),
            'token' => $user->createToken('fintrack')->plainTextToken,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $token = $request->user()?->currentAccessToken();
        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        }
        if ($request->hasSession()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['message' => ApiMessages::get('logged_out')]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($this->userPayload($request->user()));
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $email = strtolower(trim($data['email']));
        $user = User::where('email', $email)->first();
        $emailThrottleKey = self::forgotEmailThrottleKey($email);
        $onEmailCooldown = RateLimiter::tooManyAttempts($emailThrottleKey, self::FORGOT_EMAIL_MAX_ATTEMPTS);

        if ($user && ! $onEmailCooldown) {
            RateLimiter::hit($emailThrottleKey, self::FORGOT_EMAIL_DECAY_SECONDS);
            $token = Str::random(40);

            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $email],
                [
                    'token' => Hash::make($token),
                    'created_at' => now(),
                ]
            );

            $baseUrl = rtrim((string) config('app.url'), '/');
            $resetUrl = "{$baseUrl}/#reset_token={$token}&email=" . urlencode($email);
            $locale = app()->getLocale();
            $emailBody = ApiMessages::get('reset_email_body', [
                'name' => $user->name,
                'url' => $resetUrl,
            ], $locale);
            $emailSubject = ApiMessages::get('reset_email_subject', [], $locale);

            dispatch(function () use ($email, $emailBody, $emailSubject) {
                try {
                    Mail::raw(
                        $emailBody,
                        function ($message) use ($email, $emailSubject) {
                            $message->to($email)
                                ->subject($emailSubject);
                        }
                    );
                } catch (\Throwable $e) {
                    report($e);
                }
            })->afterResponse();
        } else {
            // Samakan beban kerja CPU (Bcrypt dummy) agar durasi respons identik (mencegah timing enumeration)
            $dummyToken = Str::random(40);
            Hash::make($dummyToken);
        }

        return response()->json([
            'message' => ApiMessages::get('forgot_password_sent'),
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $email = strtolower(trim($data['email']));
        $record = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (! $record || ! Hash::check($data['token'], $record->token)) {
            throw ValidationException::withMessages([
                'token' => [ApiMessages::get('reset_token_invalid')],
            ]);
        }

        // Cek kedaluwarsa token (60 menit)
        if (\Illuminate\Support\Carbon::parse($record->created_at)->addMinutes(60)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $email)->delete();
            throw ValidationException::withMessages([
                'token' => [ApiMessages::get('reset_token_expired')],
            ]);
        }

        $user = DB::transaction(function () use ($email, $record, $data) {
            $deleted = DB::table('password_reset_tokens')
                ->where('email', $email)
                ->where('token', $record->token)
                ->delete();

            if ($deleted !== 1) {
                throw ValidationException::withMessages([
                    'token' => [ApiMessages::get('reset_token_invalid')],
                ]);
            }

            $user = User::where('email', $email)->first();
            if (! $user) {
                return null;
            }

            $user->update(['password' => $data['password']]);
            // Cabut seluruh token & sesi aktif saat password di-reset via email
            $user->tokens()->delete();
            if (config('session.driver') === 'database') {
                DB::table(config('session.table', 'sessions'))
                    ->where('user_id', $user->id)
                    ->delete();
            }

            return $user;
        });

        if (! $user) {
            throw ValidationException::withMessages([
                'token' => [ApiMessages::get('reset_token_invalid')],
            ]);
        }

        RateLimiter::clear(SecretRateLimiter::passwordKey($user));
        RateLimiter::clear(self::forgotEmailThrottleKey($email));

        return response()->json(['message' => ApiMessages::get('password_updated_login')]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $request->merge([
            'email' => is_string($request->input('email')) ? strtolower(trim($request->input('email'))) : $request->input('email'),
        ]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => [
                'required', 'email', 'max:150',
                function (string $attribute, mixed $value, \Closure $fail) use ($user) {
                    if (User::where('id', '!=', $user->id)->where('email', strtolower((string) $value))->exists()) {
                        $fail(ApiMessages::get('email_taken'));
                    }
                },
            ],
            'phone' => ['nullable', 'string', 'max:30'],
            'role' => ['nullable', 'string', 'max:100'],
            'bio' => ['nullable', 'string', 'max:500'],
            'current_password' => ['nullable', 'string'],
        ]);

        $oldEmail = strtolower((string) $user->email);
        $newEmail = strtolower(trim($data['email']));
        $emailChanged = $newEmail !== $oldEmail;

        if ($emailChanged) {
            SecretRateLimiter::verifyPasswordOrFail(
                $user,
                $data['current_password'] ?? null,
                'current_password',
                ApiMessages::get('email_change_password_required')
            );
        }

        $mergedPreferences = $user->preferences ?? [];
        if (array_key_exists('role', $data)) {
            $mergedPreferences['role'] = $data['role'];
        }
        if (array_key_exists('bio', $data)) {
            $mergedPreferences['bio'] = $data['bio'];
        }

        try {
            DB::transaction(function () use ($user, $data, $newEmail, $oldEmail, $emailChanged, $mergedPreferences) {
                $user->update([
                    'name' => $data['name'],
                    'email' => $newEmail,
                    'phone' => $data['phone'] ?? null,
                    'preferences' => $mergedPreferences,
                ]);
                if ($emailChanged) {
                    DB::table('password_reset_tokens')->where('email', $oldEmail)->delete();
                }
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'email' => [ApiMessages::get('email_taken')],
            ]);
        }

        return response()->json($this->userPayload($user->fresh()));
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        SecretRateLimiter::verifyPasswordOrFail(
            $user,
            $data['current_password'],
            'current_password',
            ApiMessages::get('password_mismatch')
        );

        DB::transaction(function () use ($request, $user, $data) {
            $user->update(['password' => $data['password']]);

            // Cabut semua token/sesi lain selain sesi atau token yang sedang digunakan saat ini
            $currentToken = $request->user()->currentAccessToken();
            if ($currentToken instanceof PersonalAccessToken) {
                $user->tokens()->where('id', '!=', $currentToken->id)->delete();
            } else {
                $user->tokens()->delete();
            }

            if (config('session.driver') === 'database') {
                $sessionQuery = DB::table(config('session.table', 'sessions'))
                    ->where('user_id', $user->id);
                if ($request->hasSession()) {
                    $sessionQuery->where('id', '!=', $request->session()->getId());
                }
                $sessionQuery->delete();
            }

            // Batalkan tautan reset password lama agar tidak bisa menimpa password baru
            DB::table('password_reset_tokens')->where('email', strtolower((string) $user->email))->delete();
        });

        if ($request->hasSession()) {
            Auth::guard('web')->setUser($user->fresh());
            $request->session()->regenerate();
        }

        return response()->json(['message' => ApiMessages::get('password_updated')]);
    }

    public function updatePreferences(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'currency' => ['sometimes', 'string', Rule::in(MoneyAmount::SUPPORTED_CURRENCIES)],
            'payday_cycle' => ['sometimes', 'integer', 'between:1,31'],
            'privacy_mode' => ['sometimes', 'boolean'],
            'pin' => ['nullable', 'string', 'regex:/^\d{6}$/'],
            'current_password' => ['nullable', 'string'],
            'preferences' => ['sometimes', 'array:' . implode(',', self::ALLOWED_PREFERENCE_KEYS)],
            'preferences.number_format' => ['sometimes', 'string', 'in:dot,comma'],
            'preferences.ratio_needs' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'preferences.ratio_wants' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'preferences.ratio_savings' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'preferences.notify_budget_80' => ['sometimes', 'boolean'],
            'preferences.notify_low_balance' => ['sometimes', 'boolean'],
        ]);

        $incomingPreferences = isset($data['preferences'])
            ? Arr::only($data['preferences'], self::ALLOWED_PREFERENCE_KEYS)
            : [];
        $mergedPreferences = array_merge($user->preferences ?? [], $incomingPreferences);

        if (isset($data['preferences'])) {
            $this->validatePreferencesRatio($mergedPreferences, $incomingPreferences);
        }

        if (
            array_key_exists('privacy_mode', $data)
            && (bool) $user->privacy_mode
            && ! (bool) $data['privacy_mode']
        ) {
            if (! empty($user->pin)) {
                SecretRateLimiter::verifyPinOrFail(
                    $user,
                    $data['pin'] ?? null,
                    ApiMessages::get('pin_required_privacy')
                );
            } else {
                SecretRateLimiter::verifyPasswordOrFail(
                    $user,
                    $data['current_password'] ?? null,
                    'current_password',
                    ApiMessages::get('account_password_mismatch')
                );
            }
        }

        $updates = [];
        if (array_key_exists('currency', $data)) {
            $updates['currency'] = $data['currency'];
        }
        if (array_key_exists('payday_cycle', $data)) {
            $updates['payday_cycle'] = $data['payday_cycle'];
        }
        if (array_key_exists('privacy_mode', $data)) {
            $updates['privacy_mode'] = (bool) $data['privacy_mode'];
        }
        if (array_key_exists('preferences', $data)) {
            $updates['preferences'] = $mergedPreferences;
        }

        if ($updates !== []) {
            $user->update($updates);
        }

        return response()->json($this->userPayload($user->fresh()));
    }

    public function updatePin(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'pin' => ['required', 'confirmed', 'digits:6'],
        ]);

        SecretRateLimiter::verifyPasswordOrFail(
            $user,
            $data['current_password'],
            'current_password',
            ApiMessages::get('password_mismatch')
        );

        $user->update(['pin' => $data['pin']]);

        return response()->json($this->userPayload($user->fresh()));
    }

    public function verifyPin(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'pin' => ['nullable', 'string', 'regex:/^\d{6}$/'],
            'password' => ['nullable', 'string'],
        ]);

        if (! empty($user->pin)) {
            SecretRateLimiter::verifyPinOrFail(
                $user,
                $data['pin'] ?? null,
                ApiMessages::get('pin_required')
            );
        } else {
            SecretRateLimiter::verifyPasswordOrFail(
                $user,
                $data['password'] ?? null,
                'password',
                ApiMessages::get('account_password_mismatch')
            );
        }

        return response()->json(['verified' => true]);
    }

    public function destroyPin(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'current_password' => ['required', 'string'],
        ]);

        SecretRateLimiter::verifyPasswordOrFail(
            $user,
            $data['current_password'],
            'current_password',
            ApiMessages::get('password_mismatch')
        );

        $user->forceFill(['pin' => null])->save();

        return response()->json($this->userPayload($user->fresh()));
    }

    public function destroyAccount(Request $request): JsonResponse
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

            $user->tokens()->delete();
            if (config('session.driver') === 'database') {
                DB::table(config('session.table', 'sessions'))
                    ->where('user_id', $user->id)
                    ->delete();
            }
            DB::table('password_reset_tokens')->where('email', strtolower((string) $user->email))->delete();
            $user->transactions()->delete();
            $user->wallets()->delete();
            $user->budgets()->delete();
            $user->goals()->delete();
            $user->delete();
        });

        if ($request->hasSession()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['message' => ApiMessages::get('account_deleted')]);
    }

    private function userPayload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'email' => $user->email,
            'phone' => $user->phone,
            'currency' => $user->currency,
            'payday_cycle' => $user->payday_cycle,
            'has_pin' => ! empty($user->pin),
            'privacy_mode' => (bool) $user->privacy_mode,
            'preferences' => $user->preferences ?? [],
        ];
    }

    private static function forgotEmailThrottleKey(string $email): string
    {
        return 'forgot-password-email:' . $email;
    }

    private static function dummyPasswordHash(): string
    {
        return self::$dummyPasswordHash ??= Hash::make('fintrack-dummy-password');
    }

    private function validatePreferencesRatio(array $mergedPreferences, ?array $incomingPreferences = null): void
    {
        $source = $incomingPreferences ?? $mergedPreferences;
        if (
            ! array_key_exists('ratio_needs', $source)
            && ! array_key_exists('ratio_wants', $source)
            && ! array_key_exists('ratio_savings', $source)
        ) {
            return;
        }

        $needs = (int) ($mergedPreferences['ratio_needs'] ?? 50);
        $wants = (int) ($mergedPreferences['ratio_wants'] ?? 30);
        $savings = (int) ($mergedPreferences['ratio_savings'] ?? 20);

        if ($needs + $wants + $savings !== 100) {
            throw ValidationException::withMessages([
                'preferences.ratio_needs' => [ApiMessages::get('ratio_total_100')],
            ]);
        }
    }
}
