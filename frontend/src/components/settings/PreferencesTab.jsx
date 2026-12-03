import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, DollarSign, Globe, PieChart } from 'lucide-react';
import {
  CURRENCY_OPTIONS,
  getActiveCycleRange,
  getCurrencySampleAmount,
  getLowBalanceThreshold,
  isDateInCycleRange,
  isTransferTx,
  money,
} from '../../utils/helpers';
import { authService } from '../../services/authService';
import { apiErrorMessage } from '../../services/api';
import { useI18n } from '../../i18n/I18nContext';

export default function PreferencesTab({ user, setUser, data }) {
  const { appT, tr, locationId, locationOptions, setLocationById, timezone } = useI18n();
  const userPrefs = user?.preferences || {};

  const [currency, setCurrency] = useState(user?.currency || 'IDR');
  const [numberFormat, setNumberFormat] = useState(userPrefs.number_format === 'comma' ? 'en-US' : 'id-ID');
  const [paydayCycle, setPaydayCycle] = useState(String(user?.payday_cycle || 25));
  const [ratioNeeds, setRatioNeeds] = useState(userPrefs.ratio_needs ?? 50);
  const [ratioWants, setRatioWants] = useState(userPrefs.ratio_wants ?? 30);
  const [ratioSavings, setRatioSavings] = useState(userPrefs.ratio_savings ?? 20);
  const [notifyBudget80, setNotifyBudget80] = useState(userPrefs.notify_budget_80 ?? true);
  const [notifyLowBalance, setNotifyLowBalance] = useState(userPrefs.notify_low_balance ?? true);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsMsg, setPrefsMsg] = useState('');
  const [prefsMsgType, setPrefsMsgType] = useState('success');
  const msgTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(msgTimerRef.current), []);

  useEffect(() => {
    if (!user) return;
    const prefs = user.preferences || {};
    setCurrency(user.currency || 'IDR');
    setPaydayCycle(String(user.payday_cycle || 25));
    setNumberFormat(prefs.number_format === 'comma' ? 'en-US' : 'id-ID');
    setRatioNeeds(prefs.ratio_needs ?? 50);
    setRatioWants(prefs.ratio_wants ?? 30);
    setRatioSavings(prefs.ratio_savings ?? 20);
    setNotifyBudget80(prefs.notify_budget_80 ?? true);
    setNotifyLowBalance(prefs.notify_low_balance ?? true);
  }, [
    user?.id,
    user?.currency,
    user?.payday_cycle,
    user?.preferences?.number_format,
    user?.preferences?.ratio_needs,
    user?.preferences?.ratio_wants,
    user?.preferences?.ratio_savings,
    user?.preferences?.notify_budget_80,
    user?.preferences?.notify_low_balance,
  ]);

  const previewFormat = numberFormat === 'en-US' ? 'comma' : 'dot';
  const sampleAmount = getCurrencySampleAmount(currency);
  const dotPreview = money(sampleAmount, { currency, numberFormat: 'dot', ignorePrivacy: true });
  const commaPreview = money(sampleAmount, { currency, numberFormat: 'comma', ignorePrivacy: true });

  const ratioTotal = Number(ratioNeeds) + Number(ratioWants) + Number(ratioSavings);
  const activeCycleRange = useMemo(() => getActiveCycleRange(paydayCycle, new Date(), timezone), [paydayCycle, timezone]);
  const monthlyCycleIncome = useMemo(() => (
    (data.transactions || [])
      .filter((t) => t.type === 'income' && !isTransferTx(t) && isDateInCycleRange(t.date, activeCycleRange))
      .reduce((sum, t) => sum + Number(t.amount || 0), 0)
  ), [data.transactions, activeCycleRange]);

  const handleSavePreferences = async () => {
    clearTimeout(msgTimerRef.current);
    const paydayNum = Number(paydayCycle);
    if (!Number.isInteger(paydayNum) || paydayNum < 1 || paydayNum > 31) {
      setPrefsMsgType('error');
      setPrefsMsg(appT.settings.preferences.paydayHint || 'Siklus gajian harus antara tanggal 1 hingga 31.');
      return;
    }
    if (ratioTotal !== 100) {
      setPrefsMsgType('error');
      setPrefsMsg(appT.settings.preferences.ratioError);
      return;
    }
    setPrefsSaving(true);
    setPrefsMsg('');
    try {
      const updated = await authService.updatePreferences({
        currency,
        payday_cycle: paydayNum,
        preferences: {
          number_format: numberFormat === 'en-US' ? 'comma' : 'dot',
          ratio_needs: Number(ratioNeeds),
          ratio_wants: Number(ratioWants),
          ratio_savings: Number(ratioSavings),
          notify_budget_80: Boolean(notifyBudget80),
          notify_low_balance: Boolean(notifyLowBalance),
        },
      });
      if (setUser) setUser(updated);
      setPrefsMsgType('success');
      setPrefsMsg(appT.settings.preferences.savedSuccess);
      clearTimeout(msgTimerRef.current);
      msgTimerRef.current = setTimeout(() => setPrefsMsg(''), 3000);
    } catch (err) {
      setPrefsMsgType('error');
      setPrefsMsg(apiErrorMessage(err, appT.settings.preferences.saveFailed));
    } finally {
      setPrefsSaving(false);
    }
  };

  return (
    <div className="page-enter grid gap-6 md:grid-cols-2">
      <div className="md:col-span-2 rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 backdrop-blur-xl shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30 shrink-0">
              <Globe size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{appT.settings.preferences.languageTitle}</h3>
              <p className="text-[11px] text-slate-400">{appT.settings.preferences.languageSubtitle}</p>
            </div>
          </div>
          <div className="sm:w-72">
            <label htmlFor="settings-language-select" className="sr-only">{appT.settings.preferences.languageLabel}</label>
            <select
              id="settings-language-select"
              value={locationId}
              onChange={(e) => setLocationById(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-white focus:border-cyan-400 focus:outline-none cursor-pointer"
            >
              {locationOptions.map((loc) => (
                <option key={loc.id} value={loc.id} className="bg-[#081026] text-white">
                  {loc.flag} {loc.country} — {loc.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 backdrop-blur-xl space-y-5 shadow-xl">
        <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
            <DollarSign size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{appT.settings.preferences.currencyTitle}</h3>
            <p className="text-[11px] text-slate-400">{appT.settings.preferences.currencySubtitle}</p>
          </div>
        </div>

        <div className="space-y-4 text-xs">
          <div>
            <label htmlFor="settings-currency-select" className="text-slate-400 block mb-1.5 font-semibold">
              {appT.settings.preferences.mainCurrencyLabel}
            </label>
            <select
              id="settings-currency-select"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-white focus:border-cyan-400 focus:outline-none cursor-pointer"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="bg-[#081026] text-white">
                  {opt.flag} {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span id="settings-payday-label" className="text-slate-400 font-semibold">
                {appT.settings.preferences.paydayLabel}
              </span>
              <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <span>#</span>
                <input
                  id="settings-payday-custom"
                  type="number"
                  min={1}
                  max={31}
                  aria-label={appT.settings.preferences.paydayLabel}
                  value={paydayCycle}
                  onChange={(e) => setPaydayCycle(e.target.value)}
                  className="w-12 rounded-lg border border-white/15 bg-white/[0.06] px-1.5 py-0.5 text-center text-xs font-bold text-cyan-200 focus:border-cyan-400 focus:outline-none"
                />
              </label>
            </div>
            <div role="group" aria-labelledby="settings-payday-label" className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                { val: '1', label: appT.settings.preferences.payday1 },
                { val: '15', label: appT.settings.preferences.payday15 },
                { val: '25', label: appT.settings.preferences.payday25 },
                { val: '28', label: appT.settings.preferences.payday28 },
              ].map((cycle) => (
                <button
                  key={cycle.val}
                  type="button"
                  onClick={() => setPaydayCycle(cycle.val)}
                  className={`rounded-xl px-2 py-2 text-center text-[11px] font-bold transition-all border cursor-pointer ${
                    String(paydayCycle) === cycle.val
                      ? 'border-cyan-400/70 bg-cyan-400/15 text-cyan-200'
                      : 'border-white/10 bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]'
                  }`}
                >
                  {cycle.label}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 mt-1">{appT.settings.preferences.paydayHint}</p>
          </div>

          <div>
            <span id="settings-separator-label" className="text-slate-400 block mb-1.5 font-semibold">{appT.settings.preferences.separatorLabel}</span>
            <div role="group" aria-labelledby="settings-separator-label" className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNumberFormat('id-ID')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  numberFormat === 'id-ID'
                    ? 'border-cyan-400/60 bg-cyan-400/15 text-white font-bold'
                    : 'border-white/10 bg-white/[0.06] text-slate-400'
                }`}
              >
                <span className="block font-bold">{appT.settings.preferences.dotTitle}</span>
                <span className="text-[10px] text-slate-400 tabular-nums">{dotPreview}</span>
              </button>
              <button
                type="button"
                onClick={() => setNumberFormat('en-US')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  numberFormat === 'en-US'
                    ? 'border-cyan-400/60 bg-cyan-400/15 text-white font-bold'
                    : 'border-white/10 bg-white/[0.06] text-slate-400'
                }`}
              >
                <span className="block font-bold">{appT.settings.preferences.commaTitle}</span>
                <span className="text-[10px] text-slate-400 tabular-nums">{commaPreview}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 backdrop-blur-xl space-y-5 shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30">
              <PieChart size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{appT.settings.preferences.allocatorTitle}</h3>
              <p className="text-[11px] text-slate-400">{appT.settings.preferences.allocatorSubtitle}</p>
            </div>
          </div>
          <span
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border ${
              ratioTotal === 100
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
            }`}
          >
            {tr(appT.settings.preferences.ratioTotalLabel || 'Total: {total}%', { total: ratioTotal })}
          </span>
        </div>

        <div className="space-y-4 text-xs">
          <div>
            <div className="flex justify-between text-[11px] mb-1.5 font-bold">
              <span className="text-blue-400">{tr(appT.settings.preferences.needsShort, { pct: ratioNeeds })}</span>
              <span className="text-amber-400">{tr(appT.settings.preferences.wantsShort, { pct: ratioWants })}</span>
              <span className="text-emerald-400">{tr(appT.settings.preferences.savingsShort, { pct: ratioSavings })}</span>
            </div>
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-white/10">
              <div style={{ width: `${ratioNeeds}%` }} className="bg-blue-500 transition-all duration-300" />
              <div style={{ width: `${ratioWants}%` }} className="bg-amber-400 transition-all duration-300" />
              <div style={{ width: `${ratioSavings}%` }} className="bg-emerald-500 transition-all duration-300" />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.06] px-3 py-2 text-[11px] text-slate-300">
            <span>{activeCycleRange.label}</span>
            <span className="font-bold text-white">{money(monthlyCycleIncome, { currency, numberFormat: previewFormat })}</span>
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <label htmlFor="pref-ratio-needs">{appT.settings.preferences.needsLabel}</label>
                <span className="font-bold text-blue-400">{ratioNeeds}% ({money(monthlyCycleIncome * (ratioNeeds / 100), { currency, numberFormat: previewFormat })})</span>
              </div>
              <input
                id="pref-ratio-needs"
                type="range"
                min="0"
                max="100"
                value={ratioNeeds}
                onChange={(e) => setRatioNeeds(Number(e.target.value))}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <label htmlFor="pref-ratio-wants">{appT.settings.preferences.wantsLabel}</label>
                <span className="font-bold text-amber-400">{ratioWants}% ({money(monthlyCycleIncome * (ratioWants / 100), { currency, numberFormat: previewFormat })})</span>
              </div>
              <input
                id="pref-ratio-wants"
                type="range"
                min="0"
                max="100"
                value={ratioWants}
                onChange={(e) => setRatioWants(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <label htmlFor="pref-ratio-savings">{appT.settings.preferences.savingsLabel}</label>
                <span className="font-bold text-emerald-400">{ratioSavings}% ({money(monthlyCycleIncome * (ratioSavings / 100), { currency, numberFormat: previewFormat })})</span>
              </div>
              <input
                id="pref-ratio-savings"
                type="range"
                min="0"
                max="100"
                value={ratioSavings}
                onChange={(e) => setRatioSavings(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="md:col-span-2 rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 backdrop-blur-xl space-y-4 shadow-xl">
        <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Bell size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{appT.settings.notifications.quotaTitle}</h3>
            <p className="text-[11px] text-slate-400">{appT.settings.notifications.quotaSubtitle}</p>
          </div>
        </div>

        <div className="grid gap-3.5 md:grid-cols-2 text-xs">
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
            <label htmlFor="setting-notify-budget-80" className="cursor-pointer pr-3">
              <span className="font-semibold text-white block">{appT.settings.notifications.quota80Title}</span>
              <span className="text-[10px] text-slate-400">{appT.settings.notifications.quota80Desc}</span>
            </label>
            <input
              id="setting-notify-budget-80"
              type="checkbox"
              checked={notifyBudget80}
              onChange={(e) => setNotifyBudget80(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-transparent text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
            <label htmlFor="setting-notify-low-balance" className="cursor-pointer pr-3">
              <span className="font-semibold text-white block">{appT.settings.notifications.lowBalanceTitle}</span>
              <span className="text-[10px] text-slate-400">
                {tr(appT.settings.notifications.lowBalanceDesc, { amount: money(getLowBalanceThreshold(currency), { currency, numberFormat: previewFormat, ignorePrivacy: true }) })}
              </span>
            </label>
            <input
              id="setting-notify-low-balance"
              type="checkbox"
              checked={notifyLowBalance}
              onChange={(e) => setNotifyLowBalance(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-transparent text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
            />
          </div>
        </div>
      </div>

      <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.11] bg-[#081026]/78 px-5 py-3.5 text-xs">
        <span className={prefsMsg && prefsMsgType === 'error' ? 'text-rose-300 font-semibold' : 'text-slate-300'}>
          {prefsMsg || appT.settings.preferences.hintText}
        </span>
        <button
          type="button"
          disabled={prefsSaving}
          onClick={handleSavePreferences}
          className="rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-5 py-2 font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
        >
          {prefsSaving ? appT.common.saving : appT.settings.preferences.saveBtn}
        </button>
      </div>
    </div>
  );
}
