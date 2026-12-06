let moneyConfig = {
  currency: 'IDR',
  numberFormat: 'dot',
  privacyMode: false,
};

export const CURRENCY_OPTIONS = [
  { code: 'IDR', flag: '🇮🇩', symbol: 'Rp', decimals: 0, threshold: 500000, sample: 15500000, label: 'IDR — Rupiah (Indonesia)' },
  { code: 'USD', flag: '🇺🇸', symbol: '$', decimals: 2, threshold: 50, sample: 15500, label: 'USD — US Dollar (United States)' },
  { code: 'CNY', flag: '🇨🇳', symbol: '¥', decimals: 2, threshold: 350, sample: 15500, label: 'CNY — Chinese Yuan (中国大陆)' },
  { code: 'JPY', flag: '🇯🇵', symbol: '¥', decimals: 0, threshold: 7500, sample: 155000, label: 'JPY — Japanese Yen (日本)' },
  { code: 'EUR', flag: '🇪🇺', symbol: '€', decimals: 2, threshold: 50, sample: 15500, label: 'EUR — Euro (FR / ES / DE)' },
];

const COUNTRY_TO_CURRENCY = {
  ID: 'IDR',
  US: 'USD',
  CN: 'CNY',
  JP: 'JPY',
  FR: 'EUR',
  ES: 'EUR',
  DE: 'EUR',
};

const SUPPORTED_CURRENCIES = new Set(CURRENCY_OPTIONS.map((c) => c.code));
const ZERO_DECIMAL_CURRENCIES = new Set(CURRENCY_OPTIONS.filter((c) => c.decimals === 0).map((c) => c.code));
const CURRENCY_SYMBOLS = Object.fromEntries(CURRENCY_OPTIONS.map((c) => [c.code, c.symbol]));
const LOW_BALANCE_THRESHOLDS = Object.fromEntries(CURRENCY_OPTIONS.map((c) => [c.code, c.threshold]));

export function getCurrencyForCountry(countryCode = 'ID') {
  const code = String(countryCode || '').trim().toUpperCase();
  return COUNTRY_TO_CURRENCY[code] || 'IDR';
}

export function getCurrencySampleAmount(currency = moneyConfig.currency) {
  const code = resolveCurrency(currency);
  return CURRENCY_OPTIONS.find((c) => c.code === code)?.sample ?? 15500000;
}

function resolveCurrency(currency) {
  const normalized = typeof currency === 'string' ? currency.trim().toUpperCase() : '';
  return SUPPORTED_CURRENCIES.has(normalized) ? normalized : 'IDR';
}

/** Format string template replacing `{key}` placeholders. */
export function formatMessage(template, vars = {}) {
  if (typeof template !== 'string') return '';
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key) =>
    vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : `{${key}}`
  );
}

export function normalizeCategoryKey(category) {
  return String(category || '').trim().toLowerCase();
}

export function setMoneyConfig(config = {}) {
  moneyConfig = {
    currency: resolveCurrency(config.currency),
    numberFormat: config.numberFormat || 'dot',
    privacyMode: Boolean(config.privacyMode),
  };
}

export function syncMoneyConfigFromUser(user) {
  setMoneyConfig({
    currency: user?.currency || 'IDR',
    numberFormat: user?.preferences?.number_format || 'dot',
    privacyMode: Boolean(user?.privacy_mode),
  });
}

export function getCurrencySymbol(currency = moneyConfig.currency) {
  return CURRENCY_SYMBOLS[resolveCurrency(currency)] || 'Rp';
}

export function isPrivacyMode() {
  return Boolean(moneyConfig.privacyMode);
}

export function getLowBalanceThreshold(currency = moneyConfig.currency) {
  return LOW_BALANCE_THRESHOLDS[resolveCurrency(currency)] ?? 500000;
}

export function getCurrencyFractionDigits(currency = moneyConfig.currency) {
  return ZERO_DECIMAL_CURRENCIES.has(resolveCurrency(currency)) ? 0 : 2;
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

export function hasDecimalOrSubUnit(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return false;
  return Math.abs(num - Math.round(num)) > 1e-9 || (Math.abs(num) > 0 && Math.abs(num) < 1);
}

export function getEditableAmountStep(currentVal, initialVal = null, currency = moneyConfig.currency) {
  if (getCurrencyFractionDigits(currency) > 0) return '0.01';
  if (initialVal !== null && initialVal !== undefined && initialVal !== '' && hasDecimalOrSubUnit(initialVal)) {
    return '0.01';
  }
  return '1';
}

export function normalizeEditableAmount(val, initialVal = null, currency = moneyConfig.currency) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  if (getCurrencyFractionDigits(currency) > 0) return Math.round(num * 100) / 100;
  const hasInitial = initialVal !== null && initialVal !== undefined && initialVal !== '';
  const initialNum = hasInitial ? Number(initialVal) : NaN;
  if (Number.isFinite(initialNum) && hasDecimalOrSubUnit(initialNum) && (Math.abs(num - initialNum) < 1e-9 || hasDecimalOrSubUnit(num))) {
    return Math.round(num * 100) / 100;
  }
  return Math.round(num);
}

export function isTransferTx(t) {
  return typeof t?.transfer_group_id === 'string' && t.transfer_group_id.trim() !== '';
}

export function isOverBudget(spent, limit) {
  return Number(spent || 0) > Number(limit || 0) + 0.00001;
}

export function compareTransactionsDesc(a, b) {
  const da = String(a?.date || '');
  const db = String(b?.date || '');
  if (db !== da) return db > da ? 1 : -1;
  const aId = Number(a?.id);
  const bId = Number(b?.id);
  if (Number.isFinite(aId) && Number.isFinite(bId) && bId !== aId) return bId - aId;
  const sa = String(a?.id || '');
  const sb = String(b?.id || '');
  return sb === sa ? 0 : (sb > sa ? 1 : -1);
}

export function isValidIsoDate(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() + 1 === m && dt.getUTCDate() === d;
}

function getDatePartsInTimeZone(d = new Date(), timeZone = null) {
  if (typeof timeZone === 'string' && timeZone.trim()) {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: timeZone.trim(),
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(d);
      const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
      const year = Number(map.year);
      const month = Number(map.month);
      const day = Number(map.day);
      if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
        return { year, month, day };
      }
    } catch {
      // Fallback ke jam lokal browser bila zona waktu tidak valid
    }
  }
  return {
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
  };
}

export function localTodayStr(d = new Date(), timeZone = null) {
  const { year, month, day } = getDatePartsInTimeZone(d, timeZone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getActiveCycleRange(paydayCycle = 25, now = new Date(), timeZone = null) {
  const parsed = parseInt(paydayCycle, 10);
  const cycleDay = Math.min(Math.max(Number.isFinite(parsed) ? parsed : 1, 1), 31);
  const { year: curY, month: curM, day: curD } = getDatePartsInTimeZone(now, timeZone);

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

export function computeWalletStats(wallets = [], transactions = []) {
  const statsById = new Map();
  const statsByName = new Map();
  const add = (map, key, type, amount) => {
    let entry = map.get(key);
    if (!entry) {
      entry = { income: 0, expense: 0 };
      map.set(key, entry);
    }
    if (type === 'income') entry.income += amount;
    else if (type === 'expense') entry.expense += amount;
  };

  for (const t of transactions || []) {
    if (!t) continue;
    const amount = Number(t.amount || 0);
    if (t.wallet_id !== undefined && t.wallet_id !== null) {
      add(statsById, String(t.wallet_id), t.type, amount);
    } else {
      const nameKey = String(t.wallet || '').trim().toLowerCase();
      if (nameKey) add(statsByName, nameKey, t.type, amount);
    }
  }

  return (wallets || []).map((w) => {
    const idStat = w.id !== undefined && w.id !== null ? statsById.get(String(w.id)) : null;
    const nameKey = String(w.name || '').trim().toLowerCase();
    const nameStat = nameKey ? statsByName.get(nameKey) : null;
    const walletIncome = (idStat?.income || 0) + (nameStat?.income || 0);
    const walletExpense = (idStat?.expense || 0) + (nameStat?.expense || 0);
    return {
      ...w,
      walletIncome,
      walletExpense,
      currentBalance: Number(w.balance || 0) + walletIncome - walletExpense,
    };
  });
}

export function aggregateCategorySpending(transactions = [], cycleRange = null) {
  const spentByKey = new Map();
  const labelByKey = new Map();

  for (const t of transactions || []) {
    if (!t || t.type !== 'expense' || isTransferTx(t)) continue;
    if (cycleRange && !isDateInCycleRange(t.date, cycleRange)) continue;
    const rawLabel = String(t.category || '').trim() || 'Lainnya';
    const key = normalizeCategoryKey(rawLabel) || 'lainnya';
    if (!labelByKey.has(key)) labelByKey.set(key, rawLabel);
    spentByKey.set(key, (spentByKey.get(key) || 0) + Number(t.amount || 0));
  }

  const categories = Array.from(spentByKey, ([normKey, value]) => ({
    key: labelByKey.get(normKey) || normKey,
    value,
  }));

  return { spentByKey, categories };
}

export function money(val, options = {}) {
  const num = Number(val) || 0;
  const currency = resolveCurrency(options.currency ?? moneyConfig.currency);
  const numberFormat = options.numberFormat ?? moneyConfig.numberFormat;
  const maxDecimals = getCurrencyFractionDigits(currency);
  const rawRounded = maxDecimals === 0 ? Math.round(num) : Math.round(num * 100) / 100;
  const rounded = Object.is(rawRounded, -0) ? 0 : rawRounded;
  if (moneyConfig.privacyMode && !options.ignorePrivacy) {
    const sign = rounded < 0 ? '-' : '';
    return `${sign}${getCurrencySymbol(currency)} •••••••`;
  }
  const locale = numberFormat === 'comma' ? 'en-US' : 'id-ID';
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

export function readResetLinkParams(loc = typeof window !== 'undefined' ? window.location : null) {
  if (!loc) return { token: '', email: '' };
  const hash = String(loc.hash || '');
  const search = String(loc.search || '');
  const raw = hash.includes('reset_token=')
    ? hash.replace(/^#\/?/, '')
    : search.replace(/^\?/, '');
  const params = new URLSearchParams(raw);
  return {
    token: params.get('reset_token') || '',
    email: params.get('email') || '',
  };
}

export function clearResetLinkParams(win = typeof window !== 'undefined' ? window : null) {
  if (!win?.location || !win?.history?.replaceState) return;
  const params = new URLSearchParams(win.location.search || '');
  params.delete('reset_token');
  params.delete('email');
  const nextSearch = params.toString();
  const hash = String(win.location.hash || '');
  const nextHash = hash.includes('reset_token=') ? '' : hash;
  const cleanUrl = `${win.location.pathname || '/'}${nextSearch ? `?${nextSearch}` : ''}${nextHash}`;
  win.history.replaceState({}, win.document?.title || '', cleanUrl);
}
