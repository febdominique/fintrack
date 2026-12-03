import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Plus, Trash2, CreditCard, Pencil, Wallet as WalletIcon, Building, Coins, X, ArrowLeftRight } from 'lucide-react';
import { computeWalletStats, localTodayStr, money, getCurrencySymbol, getCurrencyStep, normalizeAmountInput, getEditableAmountStep, normalizeEditableAmount } from '../utils/helpers';
import { COUNTRY_WALLET_PRESETS, classifyWalletCategory, getWalletLogo } from '../utils/constants';
import { stateService } from '../services/stateService';
import { apiErrorMessage } from '../services/api';
import { useI18n } from '../i18n/I18nContext';
import CinemaHeroBanner, { CINEMA_PRIMARY_BTN, CINEMA_SECONDARY_BTN } from '../components/CinemaHeroBanner';

export default function Wallets({ data, commitGranularState, runGranularAction }) {
  const { appT, tr, timezone, currentLocation } = useI18n();
  const [showModal, setShowModal] = useState(false);
  const [walletPickerCategory, setWalletPickerCategory] = useState(null);
  const [form, setForm] = useState({ name: '', balance: '' });
  const [editingWalletId, setEditingWalletId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [walletError, setWalletError] = useState('');
  const [walletNotice, setWalletNotice] = useState('');
  const [pendingDeleteWalletId, setPendingDeleteWalletId] = useState(null);
  const [deletingWalletId, setDeletingWalletId] = useState(null);
  const [deleteWalletError, setDeleteWalletError] = useState('');
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferForm, setTransferForm] = useState({ fromId: '', toId: '', amount: '' });
  const [transferSaving, setTransferSaving] = useState(false);
  const [transferError, setTransferError] = useState('');

  useEffect(() => {
    if (!showModal && !showTransferModal && !pendingDeleteWalletId) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (walletPickerCategory) setWalletPickerCategory(null);
      else if (pendingDeleteWalletId !== null && deletingWalletId === null) {
        setPendingDeleteWalletId(null);
        setDeleteWalletError('');
      }
      else if (showModal && !loading) setShowModal(false);
      else if (showTransferModal && !transferSaving) setShowTransferModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showModal, loading, showTransferModal, transferSaving, pendingDeleteWalletId, deletingWalletId, walletPickerCategory]);

  const txMatchesWallet = (t, w) => {
    if (!t || !w) return false;
    if (t.wallet_id !== undefined && t.wallet_id !== null && w.id !== undefined && w.id !== null) {
      return String(t.wallet_id) === String(w.id);
    }
    const txWallet = String(t.wallet || '').trim().toLowerCase();
    const wName = String(w.name || '').trim().toLowerCase();
    return txWallet !== '' && txWallet === wName;
  };

  const handleSaveWallet = async (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName || loading) return;
    setWalletError('');
    setLoading(true);
    try {
      const normalizedTarget = trimmedName.toLowerCase();
      const duplicate = data.wallets.some(w =>
        String(w.name || '').trim().toLowerCase() === normalizedTarget &&
        (!editingWalletId || String(w.id) !== String(editingWalletId))
      );
      if (duplicate) {
        setWalletError(appT.wallets.duplicateAlert);
        return;
      }

      const isEdit = Boolean(editingWalletId);
      const oldWallet = isEdit
        ? data.wallets.find(w => String(w.id) === String(editingWalletId))
        : null;
      const balanceNum = normalizeEditableAmount(form.balance, oldWallet?.balance);
      let savedWallet = null;
      let nextVersion = null;
      await runGranularAction(async () => {
        const res = isEdit
          ? await stateService.updateWallet(editingWalletId, { name: trimmedName, balance: balanceNum })
          : await stateService.createWallet({ name: trimmedName, balance: balanceNum });
        savedWallet = res.item;
        nextVersion = res.stateVersion;
      });

      commitGranularState((d) => {
        if (isEdit) {
          const updatedWallets = (d.wallets || []).map((w) =>
            String(w.id) === String(editingWalletId) ? savedWallet : w
          );
          const updatedTransactions = (d.transactions || []).map((t) =>
            (oldWallet ? txMatchesWallet(t, oldWallet) : (t.wallet_id !== undefined && t.wallet_id !== null && String(t.wallet_id) === String(editingWalletId)))
              ? { ...t, wallet: savedWallet.name }
              : t
          );
          return { ...d, wallets: updatedWallets, transactions: updatedTransactions };
        }
        return { ...d, wallets: [...(d.wallets || []), savedWallet] };
      }, nextVersion);
      setForm({ name: '', balance: '' });
      setEditingWalletId(null);
      setWalletError('');
      setShowModal(false);
    } catch (err) {
      setWalletError(apiErrorMessage(err, appT.api?.saveServerFailed || 'Gagal menyimpan dompet.'));
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEdit = (w) => {
    setEditingWalletId(w.id);
    setForm({ name: w.name, balance: w.balance });
    setWalletError('');
    setWalletPickerCategory(null);
    setShowModal(true);
  };

  const handleOpenTransfer = () => {
    const first = data.wallets?.[0];
    const second = data.wallets?.[1];
    setTransferForm({
      fromId: first ? String(first.id) : '',
      toId: second ? String(second.id) : '',
      amount: '',
    });
    setTransferError('');
    setShowTransferModal(true);
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (transferSaving) return;
    if (!transferForm.fromId || !transferForm.toId || transferForm.fromId === transferForm.toId) {
      setTransferError(appT.wallets.transfer.errSameWallet);
      return;
    }
    const amountNum = normalizeAmountInput(transferForm.amount);
    if (!amountNum || amountNum <= 0) {
      setTransferError(appT.wallets.transfer.errInvalidAmount);
      return;
    }
    const fromStat = walletsWithStats.find((w) => String(w.id) === String(transferForm.fromId));
    if (fromStat && fromStat.currentBalance + 0.00001 < amountNum) {
      setTransferError(appT.wallets.transfer.errInsufficientBalance);
      return;
    }

    setTransferSaving(true);
    setTransferError('');
    try {
      let newTransactions = [];
      let nextVersion = null;
      await runGranularAction(async () => {
        const res = await stateService.transferWallet({
          from_wallet_id: Number(transferForm.fromId),
          to_wallet_id: Number(transferForm.toId),
          amount: amountNum,
          date: localTodayStr(new Date(), timezone),
        });
        newTransactions = (res.transactions || []).map((t) => ({ ...t, id: String(t.id) }));
        nextVersion = res.stateVersion;
      });
      commitGranularState((d) => ({
        ...d,
        transactions: [...newTransactions, ...(d.transactions || [])],
      }), nextVersion);
      setShowTransferModal(false);
      setTransferForm({ fromId: '', toId: '', amount: '' });
    } catch (err) {
      setTransferError(apiErrorMessage(err, appT.wallets.transfer.errFailed));
    } finally {
      setTransferSaving(false);
    }
  };

  const handleDeleteWallet = (id) => {
    if (deletingWalletId !== null || loading) return;
    setWalletNotice('');
    if (data.wallets.length <= 1) {
      setWalletNotice(appT.wallets.minOneAlert);
      return;
    }
    const targetWallet = data.wallets.find(w => String(w.id) === String(id));
    const hasTransactions = (data.transactions || []).some(
      t => targetWallet
        ? txMatchesWallet(t, targetWallet)
        : (t.wallet_id !== undefined && t.wallet_id !== null && String(t.wallet_id) === String(id))
    );
    if (hasTransactions) {
      setWalletNotice(appT.wallets.hasTxAlert);
      return;
    }
    setDeleteWalletError('');
    setPendingDeleteWalletId(id);
  };

  const handleConfirmDeleteWallet = async () => {
    if (pendingDeleteWalletId === null || deletingWalletId !== null) return;
    const id = pendingDeleteWalletId;
    setDeletingWalletId(String(id));
    setDeleteWalletError('');
    try {
      let nextVersion = null;
      await runGranularAction(async () => {
        const res = await stateService.deleteWallet(id);
        nextVersion = res.stateVersion;
      });
      commitGranularState((d) => ({
        ...d,
        wallets: (d.wallets || []).filter((w) => String(w.id) !== String(id)),
      }), nextVersion);
      setPendingDeleteWalletId(null);
      setDeleteWalletError('');
    } catch (err) {
      setDeleteWalletError(apiErrorMessage(err, appT.api.saveServerFailed));
    } finally {
      setDeletingWalletId(null);
    }
  };

  const walletsWithStats = useMemo(
    () => computeWalletStats(data.wallets, data.transactions),
    [data.wallets, data.transactions]
  );

  // Hitung total saldo akumulasi & dompet saldo tertinggi
  const totalBalanceAllWallets = walletsWithStats.reduce((s, w) => s + w.currentBalance, 0);
  const topWallet = walletsWithStats.reduce(
    (best, w) => (!best || w.currentBalance > best.currentBalance ? w : best),
    null
  );

  const metricCards = [
    {
      id: 'total_balance',
      label: appT.wallets.cards.totalBalance.label,
      detail: appT.wallets.cards.totalBalance.detail,
      value: money(totalBalanceAllWallets),
      icon: WalletIcon,
      insight: tr(appT.wallets.cards.totalBalance.insight, { amount: money(totalBalanceAllWallets) }),
    },
    {
      id: 'connected_accounts',
      label: appT.wallets.cards.connected.label,
      detail: appT.wallets.cards.connected.detail,
      value: tr(appT.wallets.cards.connected.value, { count: data.wallets.length }),
      icon: Building,
      insight: tr(appT.wallets.cards.connected.insight, { count: data.wallets.length }),
    },
    {
      id: 'top_wallet',
      label: appT.wallets.cards.topWallet.label,
      detail: topWallet ? topWallet.name : '-',
      value: topWallet ? money(topWallet.currentBalance) : money(0),
      icon: Coins,
      insight: topWallet
        ? tr(appT.wallets.cards.topWallet.insight, { name: topWallet.name, amount: money(topWallet.currentBalance) })
        : appT.wallets.cards.topWallet.emptyInsight,
    },
  ];

  const cardGradients = [
    'linear-gradient(135deg, rgba(37,99,235,0.92) 0%, rgba(67,56,202,0.92) 52%, rgba(12,21,54,0.98) 100%)',
    'linear-gradient(135deg, rgba(109,40,217,0.9) 0%, rgba(88,28,135,0.92) 52%, rgba(23,18,64,0.98) 100%)',
    'linear-gradient(135deg, rgba(5,150,105,0.9) 0%, rgba(15,118,110,0.92) 52%, rgba(7,39,45,0.98) 100%)',
    'linear-gradient(135deg, rgba(14,116,144,0.92) 0%, rgba(29,78,216,0.9) 52%, rgba(8,16,38,0.98) 100%)',
  ];

  const activeCountryCode = currentLocation?.code || 'ID';
  const pickerOptions = useMemo(() => {
    const list = COUNTRY_WALLET_PRESETS[activeCountryCode] || COUNTRY_WALLET_PRESETS.ID;
    return walletPickerCategory ? list.filter((item) => item.category === walletPickerCategory) : [];
  }, [activeCountryCode, walletPickerCategory]);
  const selectedFormLogo = getWalletLogo(form.name);
  const editingWallet = editingWalletId !== null
    ? (data.wallets || []).find((w) => String(w.id) === String(editingWalletId))
    : null;
  const walletBalanceStep = getEditableAmountStep(form.balance, editingWallet?.balance);

  return (
    <div className="space-y-6">
      {/* 🌟 Hero Banner: Dark Cinema HUD ala Login Page */}
      <CinemaHeroBanner
        badge={appT.wallets.heroBadge}
        actions={
          <>
            {(data.wallets || []).length >= 2 && (
              <button
                type="button"
                onClick={handleOpenTransfer}
                className={CINEMA_SECONDARY_BTN}
              >
                <ArrowLeftRight size={15} className="text-cyan-300" />
                <span>{appT.wallets.transfer.btn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => { setEditingWalletId(null); setForm({ name: '', balance: '' }); setWalletError(''); setWalletPickerCategory(null); setShowModal(true); }}
              className={CINEMA_PRIMARY_BTN}
            >
              <Plus size={15} />
              <span>{appT.wallets.addWallet}</span>
            </button>
          </>
        }
        title={appT.wallets.heroTitle}
        cards={metricCards}
      />

      {walletNotice && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0 text-amber-400" />
            <span>{walletNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setWalletNotice('')}
            aria-label={appT.common.close}
            className="rounded-lg p-1 opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Grid Kartu Dompet Berdesain ala Kartu Keuangan */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {walletsWithStats.map((w, idx) => {
          const { walletIncome, walletExpense, currentBalance } = w;
          const walletLogo = getWalletLogo(w.name);
          const walletCategory = classifyWalletCategory(w.name, [
            appT.wallets?.presets?.cashDefault,
            appT.wallets?.presets?.cash,
            appT.txForm?.defaultCash,
          ]);
          const isCash = walletCategory === 'cash';
          const walletCategoryLabel = walletCategory === 'ewallet'
            ? appT.wallets.presets.ewallet
            : isCash
              ? appT.wallets.presets.cash
              : appT.wallets.presets.bank;

          return (
            <div
              key={w.id || w.name}
              className="group relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 text-white shadow-xl transition-[transform,box-shadow] duration-200 hover:-translate-y-1.5 hover:shadow-2xl min-h-[220px]"
              style={{
                background: cardGradients[idx % cardGradients.length],
              }}
            >
              {/* Subtle light glow inside card */}
              <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl transition-all group-hover:scale-125" />

              {/* Top Row: Card Title & Actions */}
              <div className="relative z-10 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 items-center justify-center rounded-2xl shadow-md shrink-0 transition-transform duration-300 group-hover:scale-105 overflow-hidden ${
                      walletLogo
                        ? 'w-12 bg-white p-1.5 border border-white/60'
                        : 'w-11 bg-white/20 backdrop-blur-md border border-white/30'
                    }`}
                  >
                    {walletLogo ? (
                      <img
                        src={walletLogo}
                        alt={w.name}
                        className="h-full w-full object-contain"
                        loading="lazy"
                      />
                    ) : isCash ? (
                      <Coins size={20} className="text-amber-200" />
                    ) : (
                      <CreditCard size={20} className="text-white" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-bold tracking-tight text-white drop-shadow-sm">
                      {w.name}
                    </h3>
                    <p className="text-[10px] text-blue-100 mt-0.5 font-medium">
                      {walletCategoryLabel}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 bg-black/20 backdrop-blur-md rounded-xl p-1 border border-white/15">
                  <button
                    onClick={() => handleOpenEdit(w)}
                    title={appT.wallets.editTitle}
                    className="rounded-lg p-1.5 text-white/80 hover:bg-white/20 hover:text-white transition-all cursor-pointer"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => handleDeleteWallet(w.id)}
                    title={appT.wallets.deleteTitle}
                    className="rounded-lg p-1.5 text-white/80 hover:bg-rose-500/30 hover:text-rose-200 transition-all cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Middle Chip Visual */}
              <div className="relative z-10 my-4 flex items-center justify-between">
                <div className="h-7 w-10 rounded-md bg-amber-400/80 border border-amber-300/40 shadow-inner flex items-center justify-center">
                  <div className="h-4 w-6 border border-amber-600/50 rounded-sm" />
                </div>
              </div>

              {/* Bottom Row: Saldo & Mutasi */}
              <div className="relative z-10 pt-3 border-t border-white/20 flex items-end justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-blue-100/90">
                    {appT.wallets.activeBalance}
                  </span>
                  <p className="text-2xl font-bold tracking-tight text-white drop-shadow-sm">
                    {money(currentBalance)}
                  </p>
                </div>
                <div className="text-right text-[10px] text-white/80">
                  <span className="block text-emerald-200 font-medium">{tr(appT.wallets.inPrefix, { amount: money(walletIncome) })}</span>
                  <span className="block text-rose-200 font-medium">{tr(appT.wallets.outPrefix, { amount: money(walletExpense) })}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Tambah/Edit Dompet */}
      {showModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md transition-all duration-300"
          onMouseDown={e => e.target === e.currentTarget && !loading && setShowModal(false)}
        >
          <form
            onSubmit={handleSaveWallet}
            className="modal-enter relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-white/[0.14] bg-[#081026]/92 backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all duration-300"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent" />
            {/* Header matching Login Dark-Glass HUD */}
            <div className="relative border-b border-white/[0.08] bg-gradient-to-br from-cyan-500/12 via-blue-600/12 to-indigo-600/10 p-6 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/15 text-cyan-300">
                    <WalletIcon size={17} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight">
                      {editingWalletId ? appT.wallets.modalEditTitle : appT.wallets.modalCreateTitle}
                    </h2>
                    <p className="text-xs text-slate-300/80">
                      {appT.wallets.modalSubtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={loading}
                  aria-label={appT.common.close}
                  className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Tipe / Kategori Dompet Preset Pills */}
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-white/[0.04] p-1.5 backdrop-blur-md border border-white/12">
                {[
                  { key: 'bank', label: appT.wallets.presets.bank, icon: Building },
                  { key: 'ewallet', label: appT.wallets.presets.ewallet, icon: CreditCard },
                  { key: 'cash', label: appT.wallets.presets.cash, icon: Coins, defaultName: appT.wallets.presets.cashDefault },
                ].map((type) => {
                  const isActive =
                    walletPickerCategory === type.key
                    || (type.key === 'cash' && form.name.trim().toLowerCase() === String(type.defaultName || '').trim().toLowerCase());
                  return (
                    <button
                      key={type.key}
                      type="button"
                      onClick={() => {
                        if (type.key === 'cash') {
                          setWalletPickerCategory(null);
                          setForm((f) => ({ ...f, name: type.defaultName }));
                        } else {
                          setWalletPickerCategory((prev) => (prev === type.key ? null : type.key));
                        }
                      }}
                      className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold active:scale-95 transition-all duration-200 cursor-pointer ${
                        isActive
                          ? 'bg-cyan-400/20 text-white border border-cyan-400/40'
                          : 'text-slate-200 hover:text-white hover:bg-cyan-400/15 border border-transparent'
                      }`}
                    >
                      <type.icon size={13} className="text-cyan-300" />
                      <span>{type.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Form Body */}
            <div className="p-6 space-y-4 text-xs">
              {walletError && (
                <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-rose-200 font-medium">
                  {walletError}
                </div>
              )}
              {/* Saldo Awal (Rp) */}
              <div>
                <label htmlFor="wallet-initial-balance" className="mb-1.5 block font-semibold text-slate-200">
                  {appT.wallets.initialBalanceLabel}
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 font-bold text-slate-400">{getCurrencySymbol()}</span>
                  <input
                    id="wallet-initial-balance"
                    type="number"
                    step={walletBalanceStep}
                    min="-999999999999"
                    max="999999999999"
                    value={form.balance}
                    onChange={e => setForm({ ...form, balance: e.target.value })}
                    required
                    placeholder="0"
                    className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-11 pr-4 py-3 font-semibold text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Nama Dompet */}
              <div>
                <label htmlFor="wallet-name" className="mb-1.5 block font-semibold text-slate-200">
                  {appT.wallets.walletNameLabel}
                </label>
                <div className="relative flex items-center">
                  {selectedFormLogo ? (
                    <span className="absolute left-3 flex h-6 w-7 items-center justify-center rounded-md bg-white p-0.5 shadow-sm">
                      <img src={selectedFormLogo} alt="" className="h-full w-full object-contain" />
                    </span>
                  ) : (
                    <Building size={16} className="absolute left-4 text-slate-400" aria-hidden="true" />
                  )}
                  <input
                    id="wallet-name"
                    type="text"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    required
                    placeholder={appT.wallets.walletNamePlaceholder}
                    className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-12 pr-4 py-3 font-medium text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={loading}
                  className="rounded-xl border border-white/12 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.1] hover:text-white transition-all cursor-pointer"
                >
                  {appT.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-6 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 hover:-translate-y-0.5 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                >
                  {loading ? appT.common.saving : (editingWalletId ? appT.wallets.saveEdit : appT.wallets.saveCreate)}
                </button>
              </div>
            </div>
          </form>

          {/* Pop-up Pilihan Bank & Dompet Digital */}
          {walletPickerCategory && (
            <div
              className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in"
              onMouseDown={(e) => e.target === e.currentTarget && setWalletPickerCategory(null)}
            >
              <div
                role="dialog"
                aria-modal="true"
                className="modal-enter relative w-full max-w-md rounded-3xl border border-white/[0.16] bg-[#0a1430]/95 p-5 text-white shadow-[0_30px_90px_-15px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
              >
                <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-white/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/15 text-cyan-300">
                      {walletPickerCategory === 'bank' ? <Building size={16} /> : <CreditCard size={16} />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white truncate">
                        {walletPickerCategory === 'bank' ? appT.wallets.presets.bank : appT.wallets.presets.ewallet}
                      </h3>
                      <p className="text-[11px] text-slate-400 truncate">
                        {appT.wallets.walletNameLabel}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {currentLocation && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
                        <span>{currentLocation.flag}</span>
                        <span>{currentLocation.code}</span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setWalletPickerCategory(null)}
                      aria-label={appT.common.close}
                      className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 max-h-[55vh] overflow-y-auto pr-0.5">
                  {pickerOptions.map((item) => {
                    const selected = form.name.trim().toLowerCase() === item.key.toLowerCase();
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setForm((f) => ({ ...f, name: item.key }));
                          setWalletPickerCategory(null);
                        }}
                        className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-cyan-400/75 bg-cyan-400/15 text-white shadow-sm'
                            : 'border-white/12 bg-white/[0.04] text-slate-200 hover:bg-white/[0.09] hover:border-cyan-400/40'
                        }`}
                      >
                        <div
                          className={`flex h-10 w-11 shrink-0 items-center justify-center rounded-xl overflow-hidden ${
                            item.logo
                              ? 'bg-white p-1.5 border border-white/60 shadow-sm'
                              : 'bg-cyan-400/10 border border-cyan-400/25 text-cyan-300'
                          }`}
                        >
                          {item.logo ? (
                            <img src={item.logo} alt={item.label} className="h-full w-full object-contain" />
                          ) : item.category === 'ewallet' ? (
                            <CreditCard size={18} />
                          ) : (
                            <Building size={18} />
                          )}
                        </div>
                        <span className="text-xs font-bold leading-snug break-words min-w-0">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>,
        document.body
      )}

      {/* Modal Transfer Antar-Dompet */}
      {showTransferModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md transition-all duration-300 print:hidden"
          onMouseDown={(e) => e.target === e.currentTarget && !transferSaving && setShowTransferModal(false)}
        >
          <form
            onSubmit={handleTransferSubmit}
            className="modal-enter relative w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.14] bg-[#081026]/92 backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)]"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent" />
            <div className="relative border-b border-white/[0.08] bg-gradient-to-br from-cyan-500/12 via-blue-600/12 to-indigo-600/10 p-6 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/15 text-cyan-300">
                    <ArrowLeftRight size={17} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold tracking-tight">{appT.wallets.transfer.modalTitle}</h2>
                    <p className="text-xs text-slate-300/80">{appT.wallets.transfer.modalSubtitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={transferSaving}
                  onClick={() => setShowTransferModal(false)}
                  aria-label={appT.common.close}
                  className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {transferError && (
                <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-rose-200 font-medium">
                  {transferError}
                </div>
              )}

              <div>
                <label htmlFor="transfer-from" className="mb-1.5 block font-semibold text-slate-200">{appT.wallets.transfer.fromLabel}</label>
                <select
                  id="transfer-from"
                  value={transferForm.fromId}
                  onChange={(e) => setTransferForm((f) => ({ ...f, fromId: e.target.value }))}
                  className="w-full rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-3 font-medium text-white hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20"
                >
                  {walletsWithStats.map((w) => (
                    <option key={w.id} value={String(w.id)} className="bg-[#081026] text-white">
                      {w.name} ({money(w.currentBalance)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="transfer-to" className="mb-1.5 block font-semibold text-slate-200">{appT.wallets.transfer.toLabel}</label>
                <select
                  id="transfer-to"
                  value={transferForm.toId}
                  onChange={(e) => setTransferForm((f) => ({ ...f, toId: e.target.value }))}
                  className="w-full rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-3 font-medium text-white hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20"
                >
                  {walletsWithStats.map((w) => (
                    <option key={w.id} value={String(w.id)} className="bg-[#081026] text-white">
                      {w.name} ({money(w.currentBalance)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="transfer-amount" className="mb-1.5 block font-semibold text-slate-200">{appT.wallets.transfer.amountLabel}</label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 font-bold text-slate-400">{getCurrencySymbol()}</span>
                  <input
                    id="transfer-amount"
                    type="number"
                    step={getCurrencyStep()}
                    min={getCurrencyStep()}
                    value={transferForm.amount}
                    onChange={(e) => setTransferForm((f) => ({ ...f, amount: e.target.value }))}
                    required
                    placeholder="0"
                    className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-11 pr-4 py-3 text-sm font-bold text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  disabled={transferSaving}
                  onClick={() => setShowTransferModal(false)}
                  className="rounded-xl border border-white/12 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.1] hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  {appT.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={transferSaving}
                  className="rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-6 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  {transferSaving ? appT.common.saving : appT.wallets.transfer.submitBtn}
                </button>
              </div>
            </div>
          </form>
        </div>,
        document.body
      )}
      {/* Modal Konfirmasi Hapus Dompet */}
      {pendingDeleteWalletId !== null && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md print:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && deletingWalletId === null) {
              setPendingDeleteWalletId(null);
              setDeleteWalletError('');
            }
          }}
        >
          <div className="modal-enter relative w-full max-w-sm overflow-hidden rounded-3xl border border-rose-500/30 bg-[#081026]/92 p-6 backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)] space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-rose-400">
                <AlertCircle size={18} />
                <h2 className="text-base font-bold text-white">{appT.wallets.deleteTitle}</h2>
              </div>
              <button
                type="button"
                disabled={deletingWalletId !== null}
                onClick={() => { setPendingDeleteWalletId(null); setDeleteWalletError(''); }}
                aria-label={appT.common.close}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <p className="text-slate-300 leading-relaxed">{appT.wallets.confirmDelete}</p>
            {deleteWalletError && (
              <div role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-rose-200 font-medium">
                {deleteWalletError}
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                disabled={deletingWalletId !== null}
                onClick={() => { setPendingDeleteWalletId(null); setDeleteWalletError(''); }}
                className="rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 font-semibold text-slate-300 hover:bg-white/[0.1] hover:text-white disabled:opacity-50 cursor-pointer"
              >
                {appT.common.cancel}
              </button>
              <button
                type="button"
                disabled={deletingWalletId !== null}
                onClick={handleConfirmDeleteWallet}
                className="rounded-xl bg-rose-600 px-5 py-2 font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {deletingWalletId !== null ? appT.common.saving : appT.wallets.deleteTitle}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
