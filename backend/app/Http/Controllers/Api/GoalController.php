<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Goal;
use App\Support\MoneyAmount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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
        $goal = $request->user()->goals()->create($this->validated($request));
        $request->user()->increment('state_version');
        $request->user()->refresh();

        return response()->json($this->formatGoal($goal), 201);
    }

    /** Dipakai untuk edit sekaligus top-up (ubah nilai "current"). */
    public function update(Request $request, Goal $goal): JsonResponse
    {
        $this->authorizeOwner($request, $goal);
        $goal->update($this->validated($request));
        $request->user()->increment('state_version');
        $request->user()->refresh();

        return response()->json($this->formatGoal($goal));
    }

    public function destroy(Request $request, Goal $goal): JsonResponse
    {
        $this->authorizeOwner($request, $goal);
        $goal->delete();
        $request->user()->increment('state_version');
        $request->user()->refresh();

        return response()->json(null, 204);
    }

    private function validated(Request $request): array
    {
        $currency = $request->user()->currency;
        $minTarget = MoneyAmount::minPositive($currency);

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
