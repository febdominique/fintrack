<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Goal;
use App\Models\User;
use App\Support\ApiMessages;
use App\Support\MoneyAmount;
use App\Support\TransactionValidation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class GoalController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            $request->user()->goals()->orderBy('id')->get(['id', 'title', 'target', 'current'])
                ->map(fn ($g) => $this->formatGoal($g))
        );
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validated($request);
        $user = $request->user();
        $goal = DB::transaction(function () use ($user, $validated) {
            User::whereKey($user->id)->lockForUpdate()->first();

            if ($user->goals()->lockForUpdate()->count() >= TransactionValidation::MAX_STATE_ENTITIES) {
                throw ValidationException::withMessages([
                    'goals' => [ApiMessages::get('goals_max_limit', ['max' => TransactionValidation::MAX_STATE_ENTITIES])],
                ]);
            }

            $goal = $user->goals()->create($validated);
            $user->increment('state_version');

            return $goal;
        });
        $user->refresh();

        return response()->json($this->formatGoal($goal), 201);
    }

    /** Dipakai untuk edit sekaligus top-up (ubah nilai "current"). */
    public function update(Request $request, Goal $goal): JsonResponse
    {
        $this->authorizeOwner($request, $goal);
        $validated = $this->validated($request, true);
        $user = $request->user();
        DB::transaction(function () use ($user, $goal, $validated) {
            User::whereKey($user->id)->lockForUpdate()->first();
            $goal->update($validated);
            $user->increment('state_version');
        });
        $user->refresh();

        return response()->json($this->formatGoal($goal));
    }

    public function destroy(Request $request, Goal $goal): JsonResponse
    {
        $this->authorizeOwner($request, $goal);
        $user = $request->user();
        DB::transaction(function () use ($user, $goal) {
            User::whereKey($user->id)->lockForUpdate()->first();
            $goal->delete();
            $user->increment('state_version');
        });
        $user->refresh();

        return response()->json(null, 204);
    }

    private function validated(Request $request, bool $allowLegacyDecimals = false): array
    {
        $currency = $allowLegacyDecimals ? null : $request->user()->currency;
        $minTarget = $allowLegacyDecimals ? TransactionValidation::MIN_AMOUNT : MoneyAmount::minPositive($currency);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'target' => ['required', 'numeric', 'min:' . $minTarget, 'max:999999999999'],
            'current' => ['nullable', 'numeric', 'min:0', 'max:999999999999', 'lte:target'],
        ]);
        $data['target'] = MoneyAmount::round($data['target'], $currency);
        $data['current'] = MoneyAmount::round($data['current'] ?? 0, $currency);

        return $data;
    }

    private function formatGoal(Goal $goal): array
    {
        return [
            'id' => $goal->id,
            'title' => $goal->title,
            'target' => MoneyAmount::toApi($goal->target),
            'current' => MoneyAmount::toApi($goal->current),
        ];
    }
}
