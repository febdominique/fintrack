<?php

namespace App\Http\Resources;

use App\Support\MoneyAmount;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BudgetResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category' => $this->category,
            'limit' => MoneyAmount::toApi($this->limit_amount),
        ];
    }
}
