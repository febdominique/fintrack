<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'username' => ['required', 'string', 'min:3', 'max:50', 'alpha_dash', 'unique:users,username'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'confirmed', Password::min(8)],
            'currency' => ['nullable', 'string', 'max:10'],
            'payday_cycle' => ['nullable', 'integer', 'between:1,31'],
            'pin' => ['nullable', 'string', 'max:10'],
            'two_factor' => ['nullable', 'boolean'],
            'privacy_mode' => ['nullable', 'boolean'],
            'wallet_name' => ['nullable', 'string', 'max:100'],
            'initial_balance' => ['nullable', 'numeric'],
        ]);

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
                'two_factor' => $data['two_factor'] ?? true,
                'privacy_mode' => $data['privacy_mode'] ?? false,
            ]);

            // Buat dompet perdana yang didaftarkan saat wizard pendaftaran
            $walletName = !empty($data['wallet_name']) ? trim($data['wallet_name']) : 'BCA Utama';
            $initialBalance = isset($data['initial_balance']) ? (int) $data['initial_balance'] : 0;

            $user->wallets()->create([
                'name' => $walletName,
                'balance' => $initialBalance,
            ]);

            return $user;
        });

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

        $user = User::where('email', $loginTarget)
            ->orWhere('username', $loginTarget)
            ->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'login' => ['Email/Username atau kata sandi tidak cocok.'],
            ]);
        }

        return response()->json([
            'user' => $this->userPayload($user),
            'token' => $user->createToken('fintrack')->plainTextToken,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Berhasil keluar.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($this->userPayload($request->user()));
    }

    public function checkAvailability(Request $request): JsonResponse
    {
        $username = trim($request->query('username', ''));
        $email = trim($request->query('email', ''));

        $usernameTaken = false;
        $emailTaken = false;

        if (!empty($username)) {
            $usernameTaken = User::where('username', strtolower($username))->exists();
        }

        if (!empty($email)) {
            $emailTaken = User::where('email', strtolower($email))->exists();
        }

        return response()->json([
            'username_taken' => $usernameTaken,
            'email_taken' => $emailTaken,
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

            $resetUrl = url("/?reset_token={$token}&email=" . urlencode($email));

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
            'message' => 'Jika email Anda terdaftar di sistem kami, instruksi reset kata sandi telah dikirimkan.',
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
                'token' => ['Tautan reset password tidak valid atau telah kedaluwarsa.'],
            ]);
        }

        // Cek kedaluwarsa token (60 menit)
        if (\Illuminate\Support\Carbon::parse($record->created_at)->addMinutes(60)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $email)->delete();
            throw ValidationException::withMessages([
                'token' => ['Tautan reset password telah kedaluwarsa. Silakan ajukan kembali.'],
            ]);
        }

        $user = User::where('email', $email)->first();
        if ($user) {
            $user->update(['password' => $data['password']]);
            // Cabut seluruh token aktif saat password di-reset via email
            $user->tokens()->delete();
        }

        DB::table('password_reset_tokens')->where('email', $email)->delete();

        return response()->json(['message' => 'Kata sandi berhasil diperbarui. Silakan login.']);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email,' . $user->id],
            'phone' => ['nullable', 'string', 'max:30'],
        ]);

        $user->update($data);

        return response()->json($this->userPayload($user));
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
                'current_password' => ['Kata sandi saat ini tidak cocok.'],
            ]);
        }

        $user->update(['password' => $data['password']]);

        // Cabut semua sesi/token lain selain token yang sedang digunakan saat ini
        if ($request->user()->currentAccessToken()) {
            $user->tokens()->where('id', '!=', $request->user()->currentAccessToken()->id)->delete();
        }

        return response()->json(['message' => 'Kata sandi berhasil diperbarui.']);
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
        ];
    }
}
