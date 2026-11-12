<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Goal;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GoalController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            $request->user()->goals()->orderBy('id')->get(['id', 'title', 'target', 'current'])
        );
    }

    public function store(Request $request): JsonResponse
    {
        $goal = $request->user()->goals()->create($this->validated($request));

        return response()->json($goal->only('id', 'title', 'target', 'current'), 201);
    }

    /** Dipakai untuk edit sekaligus top-up (ubah nilai "current"). */
    public function update(Request $request, Goal $goal): JsonResponse
    {
        $this->authorizeOwner($request, $goal);
        $goal->update($this->validated($request));

        return response()->json($goal->only('id', 'title', 'target', 'current'));
    }

    public function destroy(Request $request, Goal $goal): JsonResponse
    {
        $this->authorizeOwner($request, $goal);
        $goal->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'target' => ['required', 'integer', 'min:1'],
            'current' => ['nullable', 'integer', 'min:0'],
        ]);
        $data['current'] = $data['current'] ?? 0;

        return $data;
    }
}
