<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\BudgetResource;
use App\Models\Budget;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class BudgetController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        return BudgetResource::collection($request->user()->budgets()->orderBy('id')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category' => [
                'required', 'string', 'max:80',
                Rule::unique('budgets')->where('user_id', $request->user()->id),
            ],
            'limit' => ['required', 'integer', 'min:1'],
        ]);

        $budget = $request->user()->budgets()->create([
            'category' => $data['category'],
            'limit_amount' => $data['limit'],
        ]);

        return (new BudgetResource($budget))->response()->setStatusCode(201);
    }

    public function update(Request $request, Budget $budget): BudgetResource
    {
        $this->authorizeOwner($request, $budget);

        $data = $request->validate([
            'category' => [
                'required', 'string', 'max:80',
                Rule::unique('budgets')->where('user_id', $request->user()->id)->ignore($budget->id),
            ],
            'limit' => ['required', 'integer', 'min:1'],
        ]);

        $budget->update(['category' => $data['category'], 'limit_amount' => $data['limit']]);

        return new BudgetResource($budget);
    }

    public function destroy(Request $request, Budget $budget): JsonResponse
    {
        $this->authorizeOwner($request, $budget);
        $budget->delete();

        return response()->json(null, 204);
    }
}
