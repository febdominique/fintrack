<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Bentuk respons sama dengan objek transaksi di front-end (wallet = nama dompet). */
class TransactionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'type' => $this->type,
            'category' => $this->category,
            'amount' => $this->amount,
            'wallet_id' => $this->wallet_id,
            'wallet' => $this->wallet?->name,
            'date' => $this->date->format('Y-m-d'),
        ];
    }
}
