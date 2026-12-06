import React, { useState, useEffect } from 'react';
import { X, ArrowDownLeft, ArrowUpRight, Tag, CreditCard, AlignLeft, Sparkles } from 'lucide-react';
import { localTodayStr, getCurrencySymbol, getEditableAmountStep } from '../utils/helpers';
import { useI18n } from '../i18n/I18nContext';
import PrivacyVerifyModal from './PrivacyVerifyModal';

export default function TransactionForm({ initial, wallets, user, onSave, onClose }) {
  const { appT, timezone } = useI18n();
  const initialDate = localTodayStr(new Date(), timezone);
  const [initialYear, initialMonth, initialDay] = initialDate.split('-');

  const [formData, setFormData] = useState({
    title: '',
    type: 'expense',
    category: '',
    amount: '',
    wallet: wallets[0]?.name || appT.txForm.defaultCash,
    date: initialDate,
  });

  const [day, setDay] = useState(initialDay);
  const [month, setMonth] = useState(initialMonth);
  const [year, setYear] = useState(initialYear);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [privacyUnlocked, setPrivacyUnlocked] = useState(false);

  useEffect(() => {
    setPrivacyUnlocked(false);
  }, [initial?.id]);

  const needsPrivacyVerify = Boolean(initial) && Boolean(user?.privacy_mode) && !privacyUnlocked;

  useEffect(() => {
    if (initial && initial.date) {
      const matchedWallet = initial.wallet_id !== undefined && initial.wallet_id !== null
        ? (wallets || []).find((w) => String(w.id) === String(initial.wallet_id))
        : null;
      setFormData({
        ...initial,
        wallet: matchedWallet?.name || initial.wallet,
      });
      const parts = initial.date.split('-');
      if (parts.length === 3) {
        setYear(parts[0]);
        setMonth(parts[1]);
        setDay(parts[2]);
      }
    }
  }, [initial, wallets]);

  const daysInMonth = (y, m) => new Date(Number(y), Number(m), 0).getDate();

  const handleDateChange = (newDay, newMonth, newYear) => {
    const maxDay = daysInMonth(newYear, newMonth);
    const clampedDay = String(Math.min(Number(newDay) || 1, maxDay)).padStart(2, '0');
    const paddedMonth = String(newMonth).padStart(2, '0');
    setDay(clampedDay);
    setMonth(paddedMonth);
    setYear(String(newYear));
    const formattedDate = `${newYear}-${paddedMonth}-${clampedDay}`;
    setFormData(prev => ({ ...prev, date: formattedDate }));
  };

  const daysCount = daysInMonth(year, month);
  const currentYearNum = Number(initialYear);
  const yearSet = new Set();
  for (let y = currentYearNum - 5; y <= currentYearNum + 2; y++) {
    yearSet.add(String(y));
  }
  if (year) yearSet.add(String(year));
  const yearOptions = Array.from(yearSet).sort();

  useEffect(() => {
    if (needsPrivacyVerify) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [needsPrivacyVerify, saving, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const cleanTitle = String(formData.title || '').trim();
    if (!cleanTitle) {
      setFormError(appT.txForm.titleRequired);
      return;
    }
    const cleanCategory = String(formData.category || '').trim();
    if (!cleanCategory) {
      setFormError(appT.txForm.categoryRequired);
      return;
    }
    setFormError('');
    setSaving(true);
    try {
      await onSave({
        ...formData,
        title: cleanTitle,
        category: cleanCategory,
        amount: Number(formData.amount),
      });
    } catch (err) {
      setFormError(err?.message || appT.api?.saveServerFailed || 'Gagal menyimpan transaksi.');
    } finally {
      setSaving(false);
    }
  };

  const isIncome = formData.type === 'income';
  const amountStep = getEditableAmountStep(formData.amount, initial?.amount);

  if (needsPrivacyVerify) {
    return (
      <PrivacyVerifyModal
        open
        user={user}
        onVerified={() => setPrivacyUnlocked(true)}
        onClose={onClose}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md transition-all duration-300 print:hidden"
      onMouseDown={e => e.target === e.currentTarget && !saving && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        className="modal-enter relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-white/[0.14] bg-[#081026]/92 backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all duration-300"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent" />
        {/* Header matching Login Dark-Glass HUD */}
        <div className="relative border-b border-white/[0.08] bg-gradient-to-br from-cyan-500/12 via-blue-600/12 to-indigo-600/10 p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/15 text-cyan-300">
                <Sparkles size={17} />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold tracking-tight">
                  {initial ? appT.txForm.editTitle : appT.txForm.createTitle}
                </h2>
                <p className="text-xs text-slate-300/80">{appT.txForm.subtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label={appT.common.close}
              className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-all"
            >
              <X size={18} />
            </button>
          </div>

          {/* Toggle Type (Pemasukan / Pengeluaran) */}
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-white/[0.04] p-1.5 backdrop-blur-md border border-white/12">
            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, type: 'income' }))}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                isIncome
                  ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-lg shadow-emerald-500/25 scale-[1.01]'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <ArrowDownLeft size={16} className={isIncome ? 'text-slate-950' : 'text-emerald-400'} />
              <span>{appT.txForm.income}</span>
            </button>

            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, type: 'expense' }))}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                !isIncome
                  ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-lg shadow-rose-500/25 scale-[1.01]'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <ArrowUpRight size={16} className={!isIncome ? 'text-white' : 'text-rose-400'} />
              <span>{appT.txForm.expense}</span>
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-4 text-xs">
          {formError && (
            <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200">
              {formError}
            </div>
          )}
          {/* Nominal */}
          <div>
            <label htmlFor="tx-amount" className="mb-1.5 block font-semibold text-slate-200">
              {appT.txForm.amountLabel}
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-bold text-slate-400">{getCurrencySymbol()}</span>
              <input
                id="tx-amount"
                type="number"
                step={amountStep}
                min={amountStep}
                value={formData.amount}
                onChange={e => setFormData({ ...formData, amount: e.target.value })}
                required
                className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-12 pr-4 py-3 text-sm font-bold text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all"
                placeholder="0"
              />
            </div>
          </div>

          {/* Judul Transaksi */}
          <div>
            <label htmlFor="tx-title" className="mb-1.5 block font-semibold text-slate-200">
              {appT.txForm.titleLabel}
            </label>
            <div className="relative flex items-center">
              <AlignLeft size={15} className="absolute left-4 text-slate-400" aria-hidden="true" />
              <input
                id="tx-title"
                type="text"
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                required
                className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-11 pr-4 py-3 font-medium text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all"
                placeholder={appT.txForm.titlePlaceholder}
              />
            </div>
          </div>

          {/* Kategori & Dompet */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tx-category" className="mb-1.5 block font-semibold text-slate-200">
                {appT.txForm.categoryLabel}
              </label>
              <div className="relative flex items-center">
                <Tag size={15} className="absolute left-4 text-slate-400" aria-hidden="true" />
                <input
                  id="tx-category"
                  type="text"
                  maxLength={80}
                  required
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                  placeholder={appT.txForm.categoryLabel}
                  className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-11 pr-4 py-3 font-medium text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="tx-wallet" className="mb-1.5 block font-semibold text-slate-200">
                {appT.txForm.walletLabel}
              </label>
              <div className="relative flex items-center">
                <CreditCard size={15} className="absolute left-4 text-slate-400" aria-hidden="true" />
                <select
                  id="tx-wallet"
                  value={formData.wallet}
                  onChange={e => setFormData({ ...formData, wallet: e.target.value })}
                  className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-11 pr-4 py-3 font-medium text-white hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all"
                >
                  {wallets.map(w => (
                    <option key={w.id || w.name} value={w.name} className="bg-[#081026] text-white">
                      {w.name}
                    </option>
                  ))}
                  {formData.wallet && !wallets.some(w => w.name === formData.wallet) && (
                    <option value={formData.wallet} className="bg-[#081026] text-white">
                      {formData.wallet}
                    </option>
                  )}
                </select>
              </div>
            </div>
          </div>

          {/* Tanggal Terpisah (Hari, Bulan, Tahun) */}
          <div>
            <label htmlFor="tx-date-day" className="mb-1.5 block font-semibold text-slate-200">
              {appT.txForm.dateLabel}
            </label>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <select
                  id="tx-date-day"
                  aria-label={`${appT.txForm.dateLabel} (DD)`}
                  value={day}
                  onChange={e => handleDateChange(e.target.value, month, year)}
                  className="w-full rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2.5 font-medium text-white hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none"
                >
                  {Array.from({ length: daysCount }, (_, i) => {
                    const d = (i + 1).toString().padStart(2, '0');
                    return <option key={d} value={d} className="bg-[#081026]">{d}</option>;
                  })}
                </select>
              </div>

              <div>
                <select
                  id="tx-date-month"
                  aria-label={`${appT.txForm.dateLabel} (MM)`}
                  value={month}
                  onChange={e => handleDateChange(day, e.target.value, year)}
                  className="w-full rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2.5 font-medium text-white hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none"
                >
                  {['01','02','03','04','05','06','07','08','09','10','11','12'].map((m, i) => (
                    <option key={m} value={m} className="bg-[#081026]">{appT.common.months[i] ? `${appT.common.months[i]} (${m})` : `${appT.txForm.monthPrefix} ${m}`}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  id="tx-date-year"
                  aria-label={`${appT.txForm.dateLabel} (YYYY)`}
                  value={year}
                  onChange={e => handleDateChange(day, month, e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2.5 font-medium text-white hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none"
                >
                  {yearOptions.map(y => (
                    <option key={y} value={y} className="bg-[#081026]">{y}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-white/12 bg-white/[0.04] px-5 py-3 text-xs font-semibold text-slate-300 hover:bg-white/[0.1] hover:text-white disabled:opacity-50 transition-all cursor-pointer"
            >
              {appT.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-6 py-3 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
            >
              {saving ? appT.common.saving : (initial ? appT.txForm.submitEdit : appT.txForm.submitCreate)}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
