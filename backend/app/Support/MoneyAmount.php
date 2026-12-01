<?php

namespace App\Support;

class MoneyAmount
{
    public const SUPPORTED_CURRENCIES = ['IDR', 'USD', 'CNY', 'JPY', 'EUR'];

    public const ZERO_DECIMAL_CURRENCIES = ['IDR', 'JPY'];

    public static function allowsDecimals(?string $currency): bool
    {
        $code = strtoupper(trim((string) ($currency ?? 'IDR')));
        if ($code === '') {
            $code = 'IDR';
        }

        return ! in_array($code, self::ZERO_DECIMAL_CURRENCIES, true);
    }

    public static function minPositive(?string $currency): int|float
    {
        return self::allowsDecimals($currency) ? 0.01 : 1;
    }

    public static function round(mixed $value, ?string $currency = null): int|float
    {
        $decimals = ($currency !== null && ! self::allowsDecimals($currency)) ? 0 : 2;
        $rounded = round((float) $value, $decimals);

        return self::toApi($rounded);
    }

    public static function toApi(mixed $value): int|float
    {
        $rounded = round((float) $value, 2);
        if (abs($rounded - round($rounded)) < 0.00001) {
            return (int) round($rounded);
        }

        return $rounded;
    }
}
