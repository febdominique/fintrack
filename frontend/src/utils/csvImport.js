import { normalizeAmountInput, getCurrencyFractionDigits, isValidIsoDate, formatMessage } from './helpers.js';

const MAX_AMOUNT = 999999999999;
const MAX_TRANSACTIONS = 5000;

const INCOME_KEYWORDS = new Set([
  'income', 'pemasukan', 'masuk', 'pendapatan',
  'einnahme', 'einnahmen', 'einkommen',
  'ingreso', 'ingresos',
  'revenu', 'revenus',
  'inkomsten', 'inkomen',
  'receita', 'receitas', 'entrada',
  '収入', '收入', 'आय',
]);

const EXPENSE_KEYWORDS = new Set([
  'expense', 'expenses',
  'pengeluaran', 'keluar', 'belanja', 'perbelanjaan',
  'ausgabe', 'ausgaben',
  'gasto', 'gastos', 'egreso', 'egresos',
  'dépense', 'dépenses', 'depense', 'depenses',
  'uitgaven', 'uitgave',
  'despesa', 'despesas', 'saída', 'saida',
  '支出', '开销', 'व्यय', 'खर्च',
]);

function detectCsvDelimiter(text) {
  let inQuotes = false;
  let seenContent = false;
  let commas = 0;
  let semis = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      seenContent = true;
      if (inQuotes && text[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes && (ch === '\r' || ch === '\n')) {
      if (seenContent) break;
    } else {
      if (ch.trim()) seenContent = true;
      if (!inQuotes) {
        if (ch === ',') commas++;
        else if (ch === ';') semis++;
      }
    }
  }
  return semis > commas ? ';' : ',';
}

function parseCsvRows(text, delimiter) {
  const rows = [];
  let row = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (inQuotes) {
      if (ch === '\r' && text[i + 1] === '\n') {
        current += '\n';
        i++;
      } else if (ch === '\r') {
        current += '\n';
      } else {
        current += ch;
      }
    } else if (ch === delimiter) {
      row.push(current.trim());
      current = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(current.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      current = '';
    } else {
      current += ch;
    }
  }

  if (current.length > 0 || row.length > 0) {
    row.push(current.trim());
    if (row.some((cell) => cell.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

function normalizeDate(raw) {
  const s = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return isValidIsoDate(s) ? s : null;
  }
  const dmy = s.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (dmy) {
    const iso = `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
    return isValidIsoDate(iso) ? iso : null;
  }
  return null;
}

function normalizeType(raw, rowNum, csvErrors = {}) {
  const s = String(raw || '').trim().toLowerCase();
  if (INCOME_KEYWORDS.has(s)) return 'income';
  if (EXPENSE_KEYWORDS.has(s)) return 'expense';
  throw new Error(formatMessage(csvErrors.invalidType || 'Baris {row}: tipe "{value}" tidak valid.', { row: rowNum, value: raw }));
}

function parseNumericAmount(raw, currency) {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^\d.,-]/g, '')
    .replace(/^(-?)[.,]+/, '$1')
    .replace(/[.,]+$/, '');
  if (!cleaned) return NaN;

  // Deteksi pemisah ribuan vs desimal (mis. "10.500.000", "50.000", "12,50", "1,250.50")
  let normalized = cleaned;
  const dotCount = (cleaned.match(/\./g) || []).length;
  const commaCount = (cleaned.match(/,/g) || []).length;

  if (dotCount > 0 && commaCount > 0) {
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (commaCount === 1 && /\,\d{1,2}$/.test(cleaned)) {
    normalized = cleaned.replace(',', '.');
  } else if (commaCount > 0) {
    normalized = cleaned.replace(/,/g, '');
  } else if (dotCount > 1) {
    normalized = cleaned.replace(/\./g, '');
  } else if (
    dotCount === 1 &&
    ((getCurrencyFractionDigits(currency) === 0 && /^-?\d+\.\d{3}$/.test(cleaned)) ||
      /^-?[1-9]\d{0,2}\.\d{3}$/.test(cleaned))
  ) {
    normalized = cleaned.replace('.', '');
  }

  const num = Number(normalized);
  if (!Number.isFinite(num)) return NaN;
  return normalizeAmountInput(num, currency);
}

/**
 * Parsing file CSV transaksi (kompatibel dengan template CSV Pusat Bantuan FinTrack).
 * Mengembalikan { normalizedData, addedCount, newWalletCount }.
 */
export function parseTransactionsCsv(csvText, existingData = {}, currency = 'IDR', categoryMap = null, csvErrors = {}) {
  const cleanText = String(csvText || '').replace(/^\uFEFF/, '');
  const delimiter = detectCsvDelimiter(cleanText);
  const rows = parseCsvRows(cleanText, delimiter);

  if (rows.length < 2) {
    throw new Error(csvErrors.minRows || 'File CSV harus memiliki baris header dan minimal 1 baris transaksi.');
  }

  const existingWallets = Array.isArray(existingData.wallets) ? [...existingData.wallets] : [];
  const walletMap = new Map();
  existingWallets.forEach((w) => {
    const key = String(w.name || '').trim().toLowerCase();
    if (key) walletMap.set(key, w);
  });

  const reverseCategoryMap = new Map();
  if (categoryMap && typeof categoryMap === 'object') {
    Object.entries(categoryMap).forEach(([canonical, translated]) => {
      const canonClean = String(canonical || '').trim();
      if (!canonClean) return;
      reverseCategoryMap.set(canonClean.toLowerCase(), canonClean);
      const transClean = String(translated || '').trim();
      if (transClean) reverseCategoryMap.set(transClean.toLowerCase(), canonClean);
    });
  }

  const minAmount = getCurrencyFractionDigits(currency) === 0 ? 1 : 0.01;
  const importedTransactions = [];
  let newWalletCount = 0;

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length < 5) {
      throw new Error(formatMessage(
        csvErrors.incompleteCols || 'Baris {row}: format kolom CSV tidak lengkap (minimal 5 kolom: Tanggal, Judul, Kategori, Tipe, Nominal, Dompet).',
        { row: i + 1 }
      ));
    }

    const date = normalizeDate(cols[0]);
    if (!date) {
      throw new Error(formatMessage(
        csvErrors.invalidDate || 'Baris {row}: tanggal "{value}" tidak valid (gunakan format YYYY-MM-DD atau DD/MM/YYYY).',
        { row: i + 1, value: cols[0] }
      ));
    }
    const title = String(cols[1] || '').trim().slice(0, 150);
    const rawCategory = String(cols[2] || '').trim().slice(0, 80);
    const category = (rawCategory && reverseCategoryMap.get(rawCategory.toLowerCase())) || rawCategory || 'Lainnya';
    const type = normalizeType(cols[3], i + 1, csvErrors);
    const amount = parseNumericAmount(cols[4], currency);
    const walletNameRaw = String(cols[5] || '').trim().slice(0, 100);
    const fallbackWalletName = existingWallets[0]?.name || 'Utama';
    const walletName = walletNameRaw || fallbackWalletName;

    if (!title) {
      throw new Error(formatMessage(
        csvErrors.emptyTitle || 'Baris {row}: judul transaksi tidak boleh kosong.',
        { row: i + 1 }
      ));
    }
    if (!Number.isFinite(amount) || amount < minAmount || amount > MAX_AMOUNT) {
      throw new Error(formatMessage(
        csvErrors.invalidAmount || 'Baris {row}: nominal "{value}" tidak valid (minimal {min}).',
        { row: i + 1, value: cols[4], min: minAmount }
      ));
    }

    const walletKey = walletName.toLowerCase();
    if (!walletMap.has(walletKey)) {
      const createdWallet = { name: walletName, balance: 0 };
      existingWallets.push(createdWallet);
      walletMap.set(walletKey, createdWallet);
      newWalletCount++;
    }

    const matchedWallet = walletMap.get(walletKey);
    importedTransactions.push({
      title,
      type,
      category,
      amount,
      wallet: matchedWallet.name,
      ...(matchedWallet.id && /^\d+$/.test(String(matchedWallet.id)) ? { wallet_id: Number(matchedWallet.id) } : {}),
      date,
    });
  }

  if (existingWallets.length > 500) {
    throw new Error(csvErrors.maxWallets || 'Total dompet melebihi batas maksimal (500).');
  }

  const mergedTransactions = [
    ...importedTransactions,
    ...(Array.isArray(existingData.transactions) ? existingData.transactions : []),
  ];

  if (mergedTransactions.length > MAX_TRANSACTIONS) {
    throw new Error(csvErrors.maxTransactions || 'Total transaksi melebihi batas maksimal (5.000).');
  }

  return {
    normalizedData: {
      wallets: existingWallets,
      transactions: mergedTransactions,
      budgets: Array.isArray(existingData.budgets) ? existingData.budgets : [],
      goals: Array.isArray(existingData.goals) ? existingData.goals : [],
    },
    addedCount: importedTransactions.length,
    newWalletCount,
  };
}

/**
 * Gabung ulang pratinjau impor CSV terhadap state server terbaru saat konflik versi (409).
 */
export function rebaseCsvImportPreview(importPreview, conflictPayload, currency = 'IDR', categoryMap = null, csvErrors = {}) {
  const nextVersion = Number(conflictPayload?.current_version);
  const freshState = conflictPayload?.state;
  if (!importPreview?.isCsv || !freshState || !Number.isFinite(nextVersion) || nextVersion <= 0) {
    return null;
  }
  const rebased = parseTransactionsCsv(
    importPreview.rawCsvText,
    freshState,
    currency,
    categoryMap,
    csvErrors
  );
  return {
    nextVersion,
    nextPreview: {
      ...importPreview,
      counts: {
        wallets: rebased.normalizedData.wallets.length,
        transactions: rebased.normalizedData.transactions.length,
        budgets: rebased.normalizedData.budgets.length,
        goals: rebased.normalizedData.goals.length,
      },
      normalizedData: rebased.normalizedData,
    },
  };
}
