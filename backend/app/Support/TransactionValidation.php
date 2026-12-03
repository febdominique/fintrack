<?php

namespace App\Support;

use Illuminate\Validation\Rule;

class TransactionValidation
{
    public const MAX_STATE_TRANSACTIONS = 5000;

    public const MAX_STATE_ENTITIES = 500;

    public const MIN_AMOUNT = 0.01;

    public const MAX_AMOUNT = 999999999999;

    /** Aturan dasar field transaksi bersama untuk CRUD dan State sync. */
    public static function fieldRules(string $prefix = '', bool $requireAll = true, int|float $minAmount = self::MIN_AMOUNT): array
    {
        $presence = $requireAll ? 'required' : 'required_with:transactions.*';

        return [
            "{$prefix}title" => [$presence, 'string', 'max:150'],
            "{$prefix}type" => [$presence, Rule::in(['income', 'expense'])],
            "{$prefix}category" => [$presence, 'string', 'max:80'],
            "{$prefix}amount" => [$presence, 'numeric', 'min:' . $minAmount, 'max:' . self::MAX_AMOUNT],
            "{$prefix}date" => [$requireAll ? 'required' : 'nullable', 'date_format:Y-m-d'],
        ];
    }

    /** Aturan validasi endpoint POST/PUT /api/transactions. */
    public static function singleRules(int $userId, int|float $minAmount = self::MIN_AMOUNT): array
    {
        return array_merge(self::fieldRules('', true, $minAmount), [
            'wallet_id' => [
                'required', 'integer',
                Rule::exists('wallets', 'id')->where('user_id', $userId),
            ],
        ]);
    }

    /** Aturan validasi array transaksi pada endpoint PUT /api/state. */
    public static function stateSyncRules(): array
    {
        return array_merge([
            'transactions' => ['present', 'array', 'max:' . self::MAX_STATE_TRANSACTIONS],
            'transactions.*.id' => ['nullable'],
            'transactions.*.wallet' => ['nullable', 'string', 'max:100'],
            'transactions.*.wallet_id' => ['nullable', 'integer'],
            'transactions.*.transfer_group_id' => ['nullable', 'string', 'max:36'],
        ], self::fieldRules('transactions.*.', false));
    }
}
