<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BudgetController;
use App\Http\Controllers\Api\GoalController;
use App\Http\Controllers\Api\ResetDataController;
use App\Http\Controllers\Api\StateController;
use App\Http\Controllers\Api\TransactionController;
use App\Http\Controllers\Api\WalletController;
use Illuminate\Support\Facades\Route;

// Public Routes
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1,register');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:20,1,login');
Route::get('/check-availability', [AuthController::class, 'checkAvailability'])->middleware('throttle:10,1,check-availability');
Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1,forgot-password');
Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1,reset-password');
Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->middleware(['signed', 'throttle:6,1,verify-email'])
    ->name('verification.verify');

// Protected Routes (Sanctum)
Route::middleware(['auth:sanctum', 'throttle:60,1,auth-api'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);
    Route::put('/password', [AuthController::class, 'updatePassword']);
    Route::put('/pin', [AuthController::class, 'updatePin']);
    Route::delete('/pin', [AuthController::class, 'destroyPin'])->middleware('throttle:10,1,destroy-pin');
    Route::post('/verify-pin', [AuthController::class, 'verifyPin'])->middleware('throttle:10,1,verify-pin');
    Route::put('/preferences', [AuthController::class, 'updatePreferences']);
    Route::delete('/account', [AuthController::class, 'destroyAccount'])->middleware('throttle:5,1,delete-account');
    Route::post('/email/verification-notification', [AuthController::class, 'resendVerification'])->middleware('throttle:6,1,resend-verification');

    // State Synchronization (Atomic State Sync for FinTrack)
    Route::get('/state', [StateController::class, 'index']);
    Route::put('/state', [StateController::class, 'update'])->middleware('throttle:20,1,state-sync');
    Route::post('/reset-data', ResetDataController::class)->middleware('throttle:5,1,reset-data');

    // Individual CRUD Resources
    Route::post('/wallets/transfer', [WalletController::class, 'transfer']);
    Route::apiResource('wallets', WalletController::class)->except('show');
    Route::apiResource('transactions', TransactionController::class);
    Route::apiResource('budgets', BudgetController::class)->except('show');
    Route::apiResource('goals', GoalController::class)->except('show');
});
