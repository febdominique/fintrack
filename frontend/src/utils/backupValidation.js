import { isValidIsoDate, formatMessage } from './helpers.js';

const MAX_AMOUNT = 999999999999;
const MAX_TRANSACTIONS = 5000;

export function validateBackupPayload(parsed, v = {}) {
  const raw = parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.data && typeof parsed.data === 'object'
    ? parsed.data
    : parsed;

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(v.rootObj || 'Format JSON backup tidak valid.');
  }

  if (!Array.isArray(raw.wallets) || raw.wallets.length === 0 || raw.wallets.length > 500) {
    throw new Error(v.walletsArray || 'Daftar dompet tidak valid.');
  }

  const checkFinite = (val, label, min = 0) => {
    const num = Number(val);
    if (!Number.isFinite(num) || num < min || num > MAX_AMOUNT) {
      throw new Error(formatMessage(v.finiteRange || '{label} harus di antara {min} dan {max}.', { label, min, max: MAX_AMOUNT }));
    }
    return Math.round(num * 100) / 100;
  };

  const seenWalletNames = new Set();
  const wallets = raw.wallets.map((w, idx) => {
    if (!w || typeof w !== 'object' || typeof w.name !== 'string' || !w.name.trim()) {
      throw new Error(formatMessage(v.walletName || 'Nama dompet #{idx} tidak valid.', { idx: idx + 1 }));
    }
    const name = w.name.trim().slice(0, 100);
    const lowerName = name.toLowerCase();
    if (seenWalletNames.has(lowerName)) {
      throw new Error(formatMessage(v.walletDuplicate || 'Nama dompet "{name}" duplikat.', { idx: idx + 1, name }));
    }
    seenWalletNames.add(lowerName);
    return {
      ...(w.id !== undefined ? { id: w.id } : {}),
      name,
      balance: w.balance === undefined || w.balance === null
        ? 0
        : checkFinite(w.balance, formatMessage(v.walletBalanceLabel || 'Saldo dompet #{idx}', { idx: idx + 1 }), -MAX_AMOUNT),
    };
  });

  const txSource = raw.transactions ?? [];
  if (!Array.isArray(txSource) || txSource.length > MAX_TRANSACTIONS) {
    throw new Error(v.txArray || 'Daftar transaksi tidak valid.');
  }
  const transactions = txSource.map((t, idx) => {
    if (!t || typeof t !== 'object') throw new Error(formatMessage(v.txObject || 'Transaksi #{idx} tidak valid.', { idx: idx + 1 }));
    if (typeof t.title !== 'string' || !t.title.trim()) throw new Error(formatMessage(v.txTitle || 'Judul transaksi #{idx} tidak valid.', { idx: idx + 1 }));
    if (t.type !== 'income' && t.type !== 'expense') throw new Error(formatMessage(v.txType || 'Tipe transaksi #{idx} tidak valid.', { idx: idx + 1 }));
    if (typeof t.category !== 'string' || !t.category.trim()) throw new Error(formatMessage(v.txCategory || 'Kategori transaksi #{idx} tidak valid.', { idx: idx + 1 }));
    if (t.date !== undefined && t.date !== null) {
      if (!isValidIsoDate(t.date)) {
        throw new Error(formatMessage(v.txDate || 'Tanggal transaksi #{idx} tidak valid.', { idx: idx + 1 }));
      }
    }
    return {
      ...(t.id !== undefined ? { id: t.id } : {}),
      title: t.title.trim().slice(0, 150),
      type: t.type,
      category: t.category.trim().slice(0, 80),
      amount: checkFinite(t.amount, formatMessage(v.txAmountLabel || 'Nominal transaksi #{idx}', { idx: idx + 1 }), 0.01),
      ...(typeof t.wallet === 'string' && t.wallet.trim() ? { wallet: t.wallet.trim().slice(0, 100) } : {}),
      ...(Number.isInteger(t.wallet_id) ? { wallet_id: t.wallet_id } : {}),
      ...(t.date ? { date: t.date } : {}),
      ...(typeof t.transfer_group_id === 'string' && t.transfer_group_id.trim()
        ? { transfer_group_id: t.transfer_group_id.trim().slice(0, 36) }
        : {}),
    };
  });

  const budgetSource = raw.budgets ?? [];
  if (!Array.isArray(budgetSource) || budgetSource.length > 500) {
    throw new Error(v.budgetArray || 'Daftar anggaran tidak valid.');
  }
  const seenBudgetCategories = new Set();
  const budgets = budgetSource.map((b, idx) => {
    if (!b || typeof b !== 'object' || typeof b.category !== 'string' || !b.category.trim()) {
      throw new Error(formatMessage(v.budgetCategory || 'Kategori anggaran #{idx} tidak valid.', { idx: idx + 1 }));
    }
    const category = b.category.trim().slice(0, 80);
    const lowerCategory = category.toLowerCase();
    if (seenBudgetCategories.has(lowerCategory)) {
      throw new Error(formatMessage(v.budgetDuplicate || 'Kategori anggaran "{category}" duplikat.', { idx: idx + 1, category }));
    }
    seenBudgetCategories.add(lowerCategory);
    const rawLimit = b.limit ?? b.limit_amount ?? 0;
    return {
      ...(b.id !== undefined ? { id: b.id } : {}),
      category,
      limit: checkFinite(rawLimit, formatMessage(v.budgetLimitLabel || 'Limit anggaran #{idx}', { idx: idx + 1 }), 0.01),
    };
  });

  const goalSource = raw.goals ?? [];
  if (!Array.isArray(goalSource) || goalSource.length > 500) {
    throw new Error(v.goalArray || 'Daftar target tidak valid.');
  }
  const goals = goalSource.map((g, idx) => {
    if (!g || typeof g !== 'object' || typeof g.title !== 'string' || !g.title.trim()) {
      throw new Error(formatMessage(v.goalTitle || 'Judul target #{idx} tidak valid.', { idx: idx + 1 }));
    }
    const target = checkFinite(g.target ?? 0, formatMessage(v.goalTargetLabel || 'Target #{idx}', { idx: idx + 1 }), 0.01);
    const current = checkFinite(g.current ?? 0, formatMessage(v.goalCurrentLabel || 'Saldo target #{idx}', { idx: idx + 1 }), 0);
    if (current > target) {
      throw new Error(formatMessage(v.goalExceed || 'Saldo target #{idx} melebihi target.', { idx: idx + 1 }));
    }
    return {
      ...(g.id !== undefined ? { id: g.id } : {}),
      title: g.title.trim().slice(0, 150),
      target,
      current,
    };
  });

  return { wallets, transactions, budgets, goals };
}
