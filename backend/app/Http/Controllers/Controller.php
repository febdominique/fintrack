<?php

namespace App\Http\Controllers;

use App\Support\ApiMessages;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

abstract class Controller
{
    /**
     * Memastikan model dimiliki oleh pengguna yang sedang login (Pencegahan IDOR).
     */
    protected function authorizeOwner(Request $request, Model $model): void
    {
        abort_unless((int) $model->user_id === (int) $request->user()->id, 403, ApiMessages::get('forbidden_owner'));
    }
}
