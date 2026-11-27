<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Wallet;
use App\Support\ApiMessages;
use App\Support\MoneyAmount;
use App\Support\PinRateLimiter;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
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
                        $fail('The username has already been taken.');
                    }
                },
            ],
            'email' => [
                'required', 'email', 'max:150',
                function (string $attribute, mixed $value, \Closure $fail) {
                    if (User::where('email', strtolower((string) $value))->exists()) {
                        $fail('The email has already been taken.');
                    }
                },
            ],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'confirmed', Password::min(8)],
            'currency' => ['nullable', 'string', Rule::in(['IDR', 'USD', 'EUR', 'SGD'])],
            'payday_cycle' => ['nullable', 'integer', 'between:1,31'],
            'pin' => ['nullable', 'digits:6'],
            'privacy_mode' => ['nullable', 'boolean'],
            'wallet_name' => ['nullable', 'string', 'max:100'],
            'initial_balance' => ['nullable', 'numeric', 'min:0', 'max:999999999999'],
        ]);

        try {
            $user = DB::transaction(function () use ($data) {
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
                $errors['username'] = ['The username has already been taken.'];
            }
            if (User::where('email', strtolower($data['email']))->exists()) {
                $errors['email'] = ['The email has already been taken.'];
            }
            throw ValidationException::withMessages($errors ?: ['email' => ['The email has already been taken.']]);
        }

        dispatch(function () use ($user) {
            try {
                $user->sendEmailVerificationNotification();
            } catch (\Throwable $e) {
                report($e);
            }
        })->afterResponse();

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
        $throttleKey = Str::lower($loginTarget) . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return response()->json([
                'message' => ApiMessages::get('login_throttled', ['seconds' => $seconds]),
            ], 429);
        }

        $user = User::where(function ($query) use ($loginTarget) {
            $query->where('email', $loginTarget)
                ->orWhere('username', $loginTarget);
        })->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            RateLimiter::hit($throttleKey, 60);

            throw ValidationException::withMessages([
                'login' => [ApiMessages::get('login_invalid')],
            ]);
        }

        RateLimiter::clear($throttleKey);

        return response()->json([
            'user' => $this->userPayload($user),
            'token' => $user->createToken('fintrack')->plainTextToken,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => ApiMessages::get('logged_out')]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($this->userPayload($request->user()));
    }

    public function checkAvailability(Request $request): JsonResponse
    {
        $username = strtolower(trim((string) $request->query('username', '')));

        $usernameTaken = false;

        if ($username !== '') {
            $usernameTaken = User::where('username', $username)->exists();
        }

        return response()->json([
            'username_taken' => $usernameTaken,
            'email_taken' => false,
        ]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $email = strtolower(trim($data['email']));
        $user = User::where('email', $email)->first();

        if ($user) {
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

            dispatch(function () use ($user, $email, $resetUrl) {
                try {
                    Mail::raw(
                        "Halo {$user->name},\n\n"
                        . "Kami menerima permintaan reset password untuk akun FinTrack Anda.\n"
                        . "Silakan klik tautan di bawah ini untuk mereset kata sandi Anda:\n\n"
                        . $resetUrl . "\n\n"
                        . "Jika Anda tidak meminta reset kata sandi, abaikan email ini.",
                        function ($message) use ($email) {
                            $message->to($email)
                                ->subject('Reset Password - FinTrack Financial Management');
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

        $user = User::where('email', $email)->first();
        if ($user) {
            $user->update(['password' => $data['password']]);
            // Cabut seluruh token aktif saat password di-reset via email
            $user->tokens()->delete();
        }

        DB::table('password_reset_tokens')->where('email', $email)->delete();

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
                        $fail('The email has already been taken.');
                    }
                },
            ],
            'phone' => ['nullable', 'string', 'max:30'],
            'role' => ['nullable', 'string', 'max:100'],
            'bio' => ['nullable', 'string', 'max:500'],
            'current_password' => ['nullable', 'string'],
        ]);

        $newEmail = strtolower(trim($data['email']));
        $emailChanged = $newEmail !== strtolower((string) $user->email);

        if ($emailChanged) {
            if (empty($data['current_password']) || ! Hash::check($data['current_password'], $user->password)) {
                throw ValidationException::withMessages([
                    'current_password' => ['Kata sandi saat ini tidak cocok atau belum diisi untuk mengubah email.'],
                ]);
            }
        }

        $mergedPreferences = $user->preferences ?? [];
        if (array_key_exists('role', $data)) {
            $mergedPreferences['role'] = $data['role'];
        }
        if (array_key_exists('bio', $data)) {
            $mergedPreferences['bio'] = $data['bio'];
        }

        try {
            $user->update([
                'name' => $data['name'],
                'email' => $newEmail,
                'phone' => $data['phone'] ?? null,
                'preferences' => $mergedPreferences,
            ]);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'email' => ['The email has already been taken.'],
            ]);
        }

        if ($emailChanged) {
            $user->forceFill(['email_verified_at' => null])->save();

            dispatch(function () use ($user) {
                try {
                    $user->sendEmailVerificationNotification();
                } catch (\Throwable $e) {
                    report($e);
                }
            })->afterResponse();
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

        if (! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => [ApiMessages::get('password_mismatch')],
            ]);
        }

        $user->update(['password' => $data['password']]);

        // Cabut semua sesi/token lain selain token yang sedang digunakan saat ini
        if ($request->user()->currentAccessToken()) {
            $user->tokens()->where('id', '!=', $request->user()->currentAccessToken()->id)->delete();
        }

        return response()->json(['message' => 'Kata sandi berhasil diperbarui.']);
    }

    public function verifyEmail(Request $request, string $id, string $hash): JsonResponse|RedirectResponse
    {
        $user = User::findOrFail($id);

        if (! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            if (! $request->expectsJson()) {
                return redirect(rtrim((string) config('app.url'), '/') . '/?email_verified=invalid');
            }

            return response()->json(['message' => 'Tautan verifikasi email tidak valid.'], 403);
        }

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
        }

        if (! $request->expectsJson()) {
            return redirect(rtrim((string) config('app.url'), '/') . '/?email_verified=1');
        }

        return response()->json([
            'message' => 'Email berhasil diverifikasi.',
            'email_verified_at' => $user->email_verified_at,
        ]);
    }

    public function resendVerification(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email sudah terverifikasi.']);
        }

        try {
            $user->sendEmailVerificationNotification();
        } catch (\Throwable $e) {
            report($e);

            return response()->json(['message' => 'Gagal mengirim email verifikasi.'], 500);
        }

        return response()->json(['message' => 'Tautan verifikasi email telah dikirim ulang.']);
    }

    public function updatePreferences(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'currency' => ['sometimes', 'string', Rule::in(['IDR', 'USD', 'EUR', 'SGD'])],
            'payday_cycle' => ['sometimes', 'integer', 'between:1,31'],
            'privacy_mode' => ['sometimes', 'boolean'],
            'pin' => ['nullable', 'string', 'regex:/^\d{6}$/'],
            'preferences' => ['sometimes', 'array'],
            'preferences.number_format' => ['sometimes', 'string', 'in:dot,comma'],
            'preferences.ratio_needs' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'preferences.ratio_wants' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'preferences.ratio_savings' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'preferences.notify_budget_80' => ['sometimes', 'boolean'],
            'preferences.notify_low_balance' => ['sometimes', 'boolean'],
        ]);

        $mergedPreferences = array_merge($user->preferences ?? [], $data['preferences'] ?? []);

        if (
            isset($data['preferences'])
            && (
                array_key_exists('ratio_needs', $data['preferences'])
                || array_key_exists('ratio_wants', $data['preferences'])
                || array_key_exists('ratio_savings', $data['preferences'])
            )
        ) {
            $needs = (int) ($mergedPreferences['ratio_needs'] ?? 50);
            $wants = (int) ($mergedPreferences['ratio_wants'] ?? 30);
            $savings = (int) ($mergedPreferences['ratio_savings'] ?? 20);

            if ($needs + $wants + $savings !== 100) {
                throw ValidationException::withMessages([
                    'preferences.ratio_needs' => [ApiMessages::get('ratio_total_100')],
                ]);
            }
        }

        if (
            array_key_exists('privacy_mode', $data)
            && (bool) $user->privacy_mode
            && ! (bool) $data['privacy_mode']
            && ! empty($user->pin)
        ) {
            PinRateLimiter::verifyOrFail(
                $user,
                $data['pin'] ?? null,
                ApiMessages::get('pin_required_privacy')
            );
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

        if (! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => [ApiMessages::get('password_mismatch')],
            ]);
        }

        $user->update(['pin' => $data['pin']]);

        return response()->json($this->userPayload($user->fresh()));
    }

    public function destroyPin(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'current_password' => ['required', 'string'],
        ]);

        if (! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => [ApiMessages::get('password_mismatch')],
            ]);
        }

        $user->forceFill(['pin' => null])->save();

        return response()->json($this->userPayload($user->fresh()));
    }

    public function verifyPin(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'pin' => ['required', 'digits:6'],
        ]);

        if (empty($user->pin)) {
            throw ValidationException::withMessages([
                'pin' => [ApiMessages::get('pin_mismatch')],
            ]);
        }

        PinRateLimiter::verifyOrFail($user, $data['pin'], ApiMessages::get('pin_mismatch'));

        return response()->json([
            'verified' => true,
            'message' => ApiMessages::get('pin_verified'),
        ]);
    }

    public function destroyAccount(Request $request): JsonResponse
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
            $user->tokens()->delete();
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
            $user->transactions()->delete();
            $user->wallets()->delete();
            $user->budgets()->delete();
            $user->goals()->delete();
            $user->delete();
        });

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
            'email_verified_at' => $user->email_verified_at,
            'has_pin' => ! empty($user->pin),
            'privacy_mode' => (bool) $user->privacy_mode,
            'preferences' => $user->preferences ?? [],
        ];
    }
}
