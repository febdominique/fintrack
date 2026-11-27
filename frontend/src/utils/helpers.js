let moneyConfig = {
  currency: 'IDR',
  numberFormat: 'dot',
  privacyMode: false,
};

const SUPPORTED_CURRENCIES = new Set(['IDR', 'USD', 'EUR', 'SGD']);

const CURRENCY_SYMBOLS = {
  IDR: 'Rp',
  USD: '$',
  EUR: '€',
  SGD: 'S$',
};

const LOW_BALANCE_THRESHOLDS = {
  IDR: 500000,
  USD: 50,
  EUR: 50,
  SGD: 50,
};

function resolveCurrency(currency) {
  const normalized = typeof currency === 'string' ? currency.trim().toUpperCase() : '';
  return SUPPORTED_CURRENCIES.has(normalized) ? normalized : 'IDR';
}

export function setMoneyConfig(config = {}) {
  moneyConfig = {
    currency: resolveCurrency(config.currency),
    numberFormat: config.numberFormat || 'dot',
    privacyMode: Boolean(config.privacyMode),
  };
}

export function getCurrencySymbol() {
  return CURRENCY_SYMBOLS[resolveCurrency(moneyConfig.currency)] || 'Rp';
}

export function isPrivacyMode() {
  return Boolean(moneyConfig.privacyMode);
}

export function getLowBalanceThreshold(currency = moneyConfig.currency) {
  return LOW_BALANCE_THRESHOLDS[resolveCurrency(currency)] ?? 500000;
}

export function getCurrencyFractionDigits(currency = moneyConfig.currency) {
  return resolveCurrency(currency) === 'IDR' ? 0 : 2;
}

export function getCurrencyStep(currency = moneyConfig.currency) {
  return getCurrencyFractionDigits(currency) === 0 ? '1' : '0.01';
}

export function normalizeAmountInput(val, currency = moneyConfig.currency) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  const digits = getCurrencyFractionDigits(currency);
  if (digits === 0) return Math.round(num);
  return Math.round(num * 100) / 100;
}

export function isTransferTx(t) {
  return String(t?.category || '').trim().toLowerCase() === 'transfer';
}

export function isValidIsoDate(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() + 1 === m && dt.getUTCDate() === d;
}

export function localTodayStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getActiveCycleRange(paydayCycle = 25, now = new Date()) {
  const parsed = parseInt(paydayCycle, 10);
  const cycleDay = Math.min(Math.max(Number.isFinite(parsed) ? parsed : 1, 1), 31);
  const curY = now.getFullYear();
  const curM = now.getMonth() + 1;
  const curD = now.getDate();

  const formatYmd = (y, m, d) => {
    const lastDay = new Date(y, m, 0).getDate();
    return `${y}-${String(m).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
  };

  const curMonthLastDay = new Date(curY, curM, 0).getDate();
  const effectiveCurCycleDay = Math.min(cycleDay, curMonthLastDay);

  const [startY, startM] = curD >= effectiveCurCycleDay
    ? [curY, curM]
    : (curM === 1 ? [curY - 1, 12] : [curY, curM - 1]);
  const [nextY, nextM] = curD >= effectiveCurCycleDay
    ? (curM === 12 ? [curY + 1, 1] : [curY, curM + 1])
    : [curY, curM];

  const start = formatYmd(startY, startM, cycleDay);
  const nextStart = formatYmd(nextY, nextM, cycleDay);
  const label = cycleDay === 1 ? start.slice(0, 7) : `${start} → ${nextStart}`;

  return {
    start,
    nextStart,
    cycleDay,
    label,
    year: String(curY),
  };
}

export function isDateInCycleRange(dateStr, range) {
  if (!dateStr || typeof dateStr !== 'string' || !range) return false;
  return dateStr >= range.start && dateStr < range.nextStart;
}

export function money(val, options = {}) {
  const num = Number(val) || 0;
  if (moneyConfig.privacyMode && !options.ignorePrivacy) {
    const sign = num < 0 ? '-' : '';
    return `${sign}${getCurrencySymbol()} •••••••`;
  }
  const locale = moneyConfig.numberFormat === 'comma' ? 'en-US' : 'id-ID';
  const currency = resolveCurrency(moneyConfig.currency);
  const maxDecimals = getCurrencyFractionDigits(currency);
  const rounded = maxDecimals === 0 ? Math.round(num) : Math.round(num * 100) / 100;
  const hasFraction = maxDecimals > 0 && Math.abs(rounded - Math.round(rounded)) > 1e-9;
  const minDecimals = hasFraction ? maxDecimals : 0;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: minDecimals,
      maximumFractionDigits: maxDecimals,
    }).format(rounded);
  } catch {
    try {
      return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(rounded);
    } catch {
      return `Rp ${Math.round(rounded).toLocaleString('id-ID')}`;
    }
  }
}