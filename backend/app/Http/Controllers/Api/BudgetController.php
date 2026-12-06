<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\BudgetResource;
use App\Models\Budget;
use App\Models\User;
use App\Support\ApiMessages;
use App\Support\MoneyAmount;
use App\Support\TransactionValidation;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BudgetController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        return BudgetResource::collection($request->user()->budgets()->orderBy('id')->get());
    }

    public function store(Request $request): JsonResponse
    {
        if (is_string($request->input('category'))) {
            $request->merge(['category' => trim($request->input('category'))]);
        }

        $data = $request->validate([
            'category' => ['required', 'string', 'max:80'],
            'limit' => ['required', 'numeric', 'min:' . MoneyAmount::minPositive($request->user()->currency), 'max:999999999999'],
        ]);
        $user = $request->user();

        try {
            $budget = DB::transaction(function () use ($user, $data) {
                User::whereKey($user->id)->lockForUpdate()->first();

                $existingBudgets = $user->budgets()->lockForUpdate()->get(['id', 'category']);
                $targetLower = mb_strtolower(trim((string) $data['category']));
                $exists = $existingBudgets->contains(
                    fn ($b) => mb_strtolower(trim((string) $b->category)) === $targetLower
                );
                if ($exists) {
                    throw ValidationException::withMessages([
                        'category' => [ApiMessages::get('budget_duplicate')],
                    ]);
                }

                if ($existingBudgets->count() >= TransactionValidation::MAX_STATE_ENTITIES) {
                    throw ValidationException::withMessages([
                        'budgets' => [ApiMessages::get('budgets_max_limit', ['max' => TransactionValidation::MAX_STATE_ENTITIES])],
                    ]);
                }

                $budget = $user->budgets()->create([
                    'category' => $data['category'],
                    'limit_amount' => MoneyAmount::round($data['limit'], $user->currency),
                ]);
                $user->increment('state_version');

                return $budget;
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'category' => [ApiMessages::get('budget_duplicate')],
            ]);
        }
        $user->refresh();

        return (new BudgetResource($budget))->response()->setStatusCode(201);
    }

    public function update(Request $request, Budget $budget): BudgetResource
    {
        $this->authorizeOwner($request, $budget);

        if (is_string($request->input('category'))) {
            $request->merge(['category' => trim($request->input('category'))]);
        }

        $data = $request->validate([
            'category' => ['required', 'string', 'max:80'],
            'limit' => ['required', 'numeric', 'min:' . TransactionValidation::MIN_AMOUNT, 'max:999999999999'],
        ]);
        $user = $request->user();

        try {
            DB::transaction(function () use ($user, $budget, $data) {
                User::whereKey($user->id)->lockForUpdate()->first();

                $targetLower = mb_strtolower(trim((string) $data['category']));
                $exists = $user->budgets()
                    ->where('id', '!=', $budget->id)
                    ->lockForUpdate()
                    ->get(['id', 'category'])
                    ->contains(fn ($b) => mb_strtolower(trim((string) $b->category)) === $targetLower);
                if ($exists) {
                    throw ValidationException::withMessages([
                        'category' => [ApiMessages::get('budget_duplicate')],
                    ]);
                }

                $budget->update([
                    'category' => $data['category'],
                    'limit_amount' => MoneyAmount::round($data['limit']),
                ]);
                $user->increment('state_version');
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'category' => [ApiMessages::get('budget_duplicate')],
            ]);
        }
        $user->refresh();

        return new BudgetResource($budget);
    }

    public function destroy(Request $request, Budget $budget): JsonResponse
    {
        $this->authorizeOwner($request, $budget);
        $user = $request->user();
        DB::transaction(function () use ($user, $budget) {
            User::whereKey($user->id)->lockForUpdate()->first();
            $budget->delete();
            $user->increment('state_version');
        });
        $user->refresh();

        return response()->json(null, 204);
    }
}
