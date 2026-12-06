import { isValidIsoDate, formatMessage } from './helpers.js';

const MAX_AMOUNT = 999999999999;
const MAX_TRANSACTIONS = 5000;

export function validateBackupPayload(parsed, v = {}, options = {}) {
  const raw = parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.data && typeof parsed.data === 'object'
    ? parsed.data
    : parsed;

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(v.rootObj || 'Format JSON backup tidak valid.');
  }

  const hasCurrentUser = options?.currentUserId !== undefined && options?.currentUserId !== null;
  const sourceUserId = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
    ? parsed.source_user_id
    : undefined;
  const stripCrossAccountIds = hasCurrentUser && (
    sourceUserId === undefined || sourceUserId === null || String(sourceUserId) !== String(options.currentUserId)
  );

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
  const seenWalletIds = new Set();
  const walletNameById = new Map();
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
    if (Number.isInteger(w.id)) {
      seenWalletIds.add(w.id);
      walletNameById.set(w.id, name);
    } else if (typeof w.id === 'string' && /^\d+$/.test(w.id.trim())) {
      const parsedWid = Number(w.id.trim());
      seenWalletIds.add(parsedWid);
      walletNameById.set(parsedWid, name);
    }
    return {
      ...(!stripCrossAccountIds && w.id !== undefined ? { id: w.id } : {}),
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
    let normalizedWalletName = null;
    if (t.wallet !== undefined && t.wallet !== null && t.wallet !== '') {
      if (typeof t.wallet !== 'string' || !t.wallet.trim()) {
        throw new Error(formatMessage(v.txWallet || 'Dompet transaksi #{idx} tidak ditemukan di daftar dompet.', { idx: idx + 1 }));
      }
      normalizedWalletName = t.wallet.trim().slice(0, 100);
      if (!seenWalletNames.has(normalizedWalletName.toLowerCase())) {
        throw new Error(formatMessage(v.txWallet || 'Dompet transaksi #{idx} tidak ditemukan di daftar dompet.', { idx: idx + 1 }));
      }
    }
    let normalizedWalletId = null;
    if (t.wallet_id !== undefined && t.wallet_id !== null && t.wallet_id !== '') {
      const parsedId = Number.isInteger(t.wallet_id)
        ? t.wallet_id
        : (typeof t.wallet_id === 'string' && /^\d+$/.test(t.wallet_id.trim()) ? Number(t.wallet_id.trim()) : null);
      if (parsedId === null || !seenWalletIds.has(parsedId)) {
        throw new Error(formatMessage(v.txWallet || 'Dompet transaksi #{idx} tidak ditemukan di daftar dompet.', { idx: idx + 1 }));
      }
      normalizedWalletId = parsedId;
    }
    const resolvedWalletName = normalizedWalletName
      || (stripCrossAccountIds && normalizedWalletId !== null ? walletNameById.get(normalizedWalletId) : null);
    return {
      ...(!stripCrossAccountIds && t.id !== undefined ? { id: t.id } : {}),
      title: t.title.trim().slice(0, 150),
      type: t.type,
      category: t.category.trim().slice(0, 80),
      amount: checkFinite(t.amount, formatMessage(v.txAmountLabel || 'Nominal transaksi #{idx}', { idx: idx + 1 }), 0.01),
      ...(resolvedWalletName ? { wallet: resolvedWalletName } : {}),
      ...(!stripCrossAccountIds && normalizedWalletId !== null ? { wallet_id: normalizedWalletId } : {}),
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
      ...(!stripCrossAccountIds && b.id !== undefined ? { id: b.id } : {}),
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
      ...(!stripCrossAccountIds && g.id !== undefined ? { id: g.id } : {}),
      title: g.title.trim().slice(0, 150),
      target,
      current,
    };
  });

  return { wallets, transactions, budgets, goals };
}
