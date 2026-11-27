import { normalizeAmountInput, getCurrencyFractionDigits, isValidIsoDate } from './helpers.js';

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

function splitCsvLine(line, delimiter) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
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

function normalizeType(raw, rowNum) {
  const s = String(raw || '').trim().toLowerCase();
  if (INCOME_KEYWORDS.has(s)) return 'income';
  if (EXPENSE_KEYWORDS.has(s)) return 'expense';
  throw new Error(`Baris ${rowNum}: tipe "${raw}" tidak valid.`);
}

function parseNumericAmount(raw, currency) {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^\d.,-]/g, '');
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
export function parseTransactionsCsv(csvText, existingData = {}, currency = 'IDR', categoryMap = null) {
  const cleanText = String(csvText || '').replace(/^\uFEFF/, '');
  const rawLines = cleanText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (rawLines.length < 2) {
    throw new Error('File CSV harus memiliki baris header dan minimal 1 baris transaksi.');
  }

  const headerLine = rawLines[0];
  const commaCols = splitCsvLine(headerLine, ',').length;
  const semiCols = splitCsvLine(headerLine, ';').length;
  const delimiter = semiCols > commaCols ? ';' : ',';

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

  const minAmount = String(currency || 'IDR').toUpperCase() === 'IDR' ? 1 : 0.01;
  const importedTransactions = [];
  let newWalletCount = 0;

  for (let i = 1; i < rawLines.length; i++) {
    const cols = splitCsvLine(rawLines[i], delimiter);
    if (cols.length < 5) {
      throw new Error(`Baris ${i + 1}: format kolom CSV tidak lengkap (minimal 5 kolom: Tanggal, Judul, Kategori, Tipe, Nominal, Dompet).`);
    }

    const date = normalizeDate(cols[0]);
    if (!date) {
      throw new Error(`Baris ${i + 1}: tanggal "${cols[0]}" tidak valid (gunakan format YYYY-MM-DD atau DD/MM/YYYY).`);
    }
    const title = String(cols[1] || '').trim().slice(0, 150);
    const rawCategory = String(cols[2] || '').trim().slice(0, 80);
    const category = (rawCategory && reverseCategoryMap.get(rawCategory.toLowerCase())) || rawCategory || 'Lainnya';
    const type = normalizeType(cols[3], i + 1);
    const amount = parseNumericAmount(cols[4], currency);
    const walletNameRaw = String(cols[5] || '').trim().slice(0, 100);
    const fallbackWalletName = existingWallets[0]?.name || 'Utama';
    const walletName = walletNameRaw || fallbackWalletName;

    if (!title) {
      throw new Error(`Baris ${i + 1}: judul transaksi tidak boleh kosong.`);
    }
    if (!Number.isFinite(amount) || amount < minAmount || amount > MAX_AMOUNT) {
      throw new Error(`Baris ${i + 1}: nominal "${cols[4]}" tidak valid (minimal ${minAmount}).`);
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
    throw new Error('Total dompet melebihi batas maksimal (500).');
  }

  const mergedTransactions = [
    ...importedTransactions,
    ...(Array.isArray(existingData.transactions) ? existingData.transactions : []),
  ];

  if (mergedTransactions.length > MAX_TRANSACTIONS) {
    throw new Error('Total transaksi melebihi batas maksimal (5.000).');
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
