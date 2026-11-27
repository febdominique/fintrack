<?php

namespace App\Support;

class MoneyAmount
{
    public static function allowsDecimals(?string $currency): bool
    {
        return strtoupper(trim((string) $currency)) !== 'IDR';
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
