<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\BudgetResource;
use App\Models\Budget;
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
            'category' => [
                'required', 'string', 'max:80',
                function (string $attribute, mixed $value, \Closure $fail) use ($request) {
                    $exists = $request->user()->budgets()
                        ->whereRaw('LOWER(category) = ?', [mb_strtolower(trim((string) $value))])
                        ->exists();
                    if ($exists) {
                        $fail(ApiMessages::get('budget_duplicate'));
                    }
                },
            ],
            'limit' => ['required', 'numeric', 'min:' . MoneyAmount::minPositive($request->user()->currency), 'max:999999999999'],
        ]);

        try {
            $budget = DB::transaction(function () use ($request, $data) {
                if ($request->user()->budgets()->lockForUpdate()->count() >= TransactionValidation::MAX_STATE_ENTITIES) {
                    throw ValidationException::withMessages([
                        'budgets' => [ApiMessages::get('budgets_max_limit', ['max' => TransactionValidation::MAX_STATE_ENTITIES])],
                    ]);
                }

                $budget = $request->user()->budgets()->create([
                    'category' => $data['category'],
                    'limit_amount' => MoneyAmount::round($data['limit'], $request->user()->currency),
                ]);
                $request->user()->increment('state_version');

                return $budget;
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'category' => [ApiMessages::get('budget_duplicate')],
            ]);
        }
        $request->user()->refresh();

        return (new BudgetResource($budget))->response()->setStatusCode(201);
    }

    public function update(Request $request, Budget $budget): BudgetResource
    {
        $this->authorizeOwner($request, $budget);

        if (is_string($request->input('category'))) {
            $request->merge(['category' => trim($request->input('category'))]);
        }

        $data = $request->validate([
            'category' => [
                'required', 'string', 'max:80',
                function (string $attribute, mixed $value, \Closure $fail) use ($request, $budget) {
                    $exists = $request->user()->budgets()
                        ->where('id', '!=', $budget->id)
                        ->whereRaw('LOWER(category) = ?', [mb_strtolower(trim((string) $value))])
                        ->exists();
                    if ($exists) {
                        $fail(ApiMessages::get('budget_duplicate'));
                    }
                },
            ],
            'limit' => ['required', 'numeric', 'min:' . TransactionValidation::MIN_AMOUNT, 'max:999999999999'],
        ]);

        try {
            DB::transaction(function () use ($request, $budget, $data) {
                $budget->update([
                    'category' => $data['category'],
                    'limit_amount' => MoneyAmount::round($data['limit']),
                ]);
                $request->user()->increment('state_version');
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'category' => [ApiMessages::get('budget_duplicate')],
            ]);
        }
        $request->user()->refresh();

        return new BudgetResource($budget);
    }

    public function destroy(Request $request, Budget $budget): JsonResponse
    {
        $this->authorizeOwner($request, $budget);
        DB::transaction(function () use ($request, $budget) {
            $budget->delete();
            $request->user()->increment('state_version');
        });
        $request->user()->refresh();

        return response()->json(null, 204);
    }
}
