import React, { useEffect, useMemo, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import {
  Sparkles,
  Printer,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Lock,
  X,
  Calendar,
} from 'lucide-react';
import { getActiveCycleRange, isDateInCycleRange, isPrivacyMode, isTransferTx, localTodayStr, money } from '../utils/helpers';
import { authService } from '../services/authService';
import { apiErrorMessage } from '../services/api';
import { useI18n } from '../i18n/I18nContext';
import CinemaHeroBanner, { CINEMA_PRIMARY_BTN } from '../components/CinemaHeroBanner';

/**
 * Halaman Laporan Keuangan & Dokumen Cetak Resmi FinTrack.
 */
export default function Reports({ data, user, paydayCycle = 25 }) {
  const { appT, tr, translateCategory, locationId, timezone } = useI18n();
  const [periodMode, setPeriodMode] = useState('all'); // 'all' | 'cycle' | 'month'
  const [selectedMonth, setSelectedMonth] = useState(() => localTodayStr().slice(0, 7));
  const [showPrintPinModal, setShowPrintPinModal] = useState(false);
  const [printPin, setPrintPin] = useState('');
  const [printPinError, setPrintPinError] = useState('');
  const [printPinVerifying, setPrintPinVerifying] = useState(false);
  const [printPinVerified, setPrintPinVerified] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [printRequested, setPrintRequested] = useState(false);

  const privacyActive = Boolean(user?.privacy_mode) || isPrivacyMode();
  const revealPrintAmounts = !privacyActive || printPinVerified;

  const activeCycleRange = useMemo(() => getActiveCycleRange(paydayCycle), [paydayCycle]);

  const availableMonths = useMemo(() => {
    const months = new Set([localTodayStr().slice(0, 7)]);
    (data.transactions || []).forEach((t) => {
      const ym = String(t.date || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym)) months.add(ym);
    });
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [data.transactions]);

  const filteredTransactions = useMemo(() => {
    const list = data.transactions || [];
    if (periodMode === 'cycle') {
      return list.filter((t) => isDateInCycleRange(t.date, activeCycleRange));
    }
    if (periodMode === 'month') {
      return list.filter((t) => String(t.date || '').startsWith(selectedMonth));
    }
    return list;
  }, [data.transactions, periodMode, activeCycleRange, selectedMonth]);

  const periodLabel = periodMode === 'cycle'
    ? activeCycleRange.label
    : periodMode === 'month'
      ? selectedMonth
      : 'Semua Periode';

  const periodIncome = useMemo(
    () => filteredTransactions.filter((t) => t.type === 'income' && !isTransferTx(t)).reduce((s, t) => s + Number(t.amount || 0), 0),
    [filteredTransactions]
  );
  const periodExpense = useMemo(
    () => filteredTransactions.filter((t) => t.type === 'expense' && !isTransferTx(t)).reduce((s, t) => s + Number(t.amount || 0), 0),
    [filteredTransactions]
  );
  const sortedExpenseCategories = useMemo(() => {
    const grouped = filteredTransactions.reduce((acc, t) => {
      if (t.type === 'expense' && !isTransferTx(t)) {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount || 0);
      }
      return acc;
    }, {});
    return Object.entries(grouped).sort((a, b) => b[1] - a[1]);
  }, [filteredTransactions]);

  const sortedPrintTransactions = useMemo(() => {
    if (!isPrinting) return [];
    return [...filteredTransactions].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [filteredTransactions, isPrinting]);

  useEffect(() => {
    const handleBeforePrint = () => {
      flushSync(() => setIsPrinting(true));
    };
    const handleAfterPrint = () => {
      setIsPrinting(false);
      setPrintPinVerified(false);
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  useEffect(() => {
    if (!printRequested) return undefined;
    const frame = requestAnimationFrame(() => {
      setPrintRequested(false);
      window.print();
    });
    return () => cancelAnimationFrame(frame);
  }, [printRequested]);

  useEffect(() => {
    if (!showPrintPinModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !printPinVerifying) setShowPrintPinModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showPrintPinModal, printPinVerifying]);

  const handlePrintClick = () => {
    if (privacyActive && user?.has_pin) {
      setPrintPin('');
      setPrintPinError('');
      setShowPrintPinModal(true);
      return;
    }
    setIsPrinting(true);
    setPrintRequested(true);
  };

  const handleConfirmPrintWithPin = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(printPin)) {
      setPrintPinError(appT.settings?.backup?.pinRequired || 'Masukkan 6 digit PIN keamanan.');
      return;
    }
    setPrintPinVerifying(true);
    setPrintPinError('');
    try {
      await authService.verifyPin(printPin);
      setShowPrintPinModal(false);
      setPrintPin('');
      setPrintPinVerified(true);
      setIsPrinting(true);
      setPrintRequested(true);
    } catch (err) {
      setPrintPinError(apiErrorMessage(err, appT.settings?.backup?.pinMismatch || 'PIN keamanan 6-digit tidak cocok.'));
    } finally {
      setPrintPinVerifying(false);
    }
  };

  const initialWalletsBalance = useMemo(
    () => (data.wallets || []).reduce((s, w) => s + Number(w.balance || 0), 0),
    [data.wallets]
  );
  const currentTotalBalance = useMemo(() => {
    const allTimeNet = (data.transactions || []).reduce(
      (s, t) => s + (t.type === 'income' ? Number(t.amount || 0) : -Number(t.amount || 0)),
      0
    );
    return initialWalletsBalance + allTimeNet;
  }, [data.transactions, initialWalletsBalance]);
  const periodNetFlow = periodIncome - periodExpense;
  const totalBalanceWithInitial = currentTotalBalance;

  const reportMetricCards = [
    {
      id: 'net',
      label: periodMode === 'all'
        ? (appT.reports.cards.net.currentBalanceLabel || 'Total Saldo Saat Ini')
        : (appT.reports.cards.net.periodLabel || 'Arus Kas Bersih Periode'),
      detail: `${periodLabel} · ${appT.reports.cards.net.detail}`,
      value: money(periodMode === 'all' ? totalBalanceWithInitial : periodNetFlow),
      icon: Wallet,
      insight: appT.reports.cards.net.insight,
    },
    {
      id: 'income_wallets',
      label: appT.reports.cards.incomeWallets.label,
      detail: tr(appT.reports.cards.incomeWallets.detail, { amount: money(initialWalletsBalance) }),
      value: money(periodIncome),
      icon: ArrowDownLeft,
      insight: tr(appT.reports.cards.incomeWallets.insight, { amount: money(periodIncome) }),
    },
    {
      id: 'expense_total',
      label: appT.reports.cards.expenseTotal.label,
      detail: `${periodLabel} · ${appT.reports.cards.expenseTotal.detail}`,
      value: money(periodExpense),
      icon: ArrowUpRight,
      insight: tr(appT.reports.cards.expenseTotal.insight, { amount: money(periodExpense) }),
    },
  ];

  return (
    <>
      <div className="space-y-6 print:hidden">
        <CinemaHeroBanner
          badge={appT.reports.heroBadge}
          actions={
            <button
              type="button"
              onClick={handlePrintClick}
              className={CINEMA_PRIMARY_BTN}
            >
              <Printer size={15} />
              <span>{appT.reports.printBtn}</span>
            </button>
          }
          title={appT.reports.heroTitle}
          cards={reportMetricCards}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.11] bg-[#081026]/78 p-3.5 backdrop-blur-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)]">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Calendar size={15} className="text-cyan-400" aria-hidden="true" />
            <span className="font-semibold text-white">{periodLabel}</span>
            <span className="text-slate-400">({filteredTransactions.length})</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1 rounded-xl bg-white/[0.05] p-1 border border-white/12">
              <button
                type="button"
                onClick={() => setPeriodMode('all')}
                className={`rounded-lg px-3 py-1.5 font-bold transition-all cursor-pointer ${
                  periodMode === 'all' ? 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-slate-950 shadow-md shadow-cyan-500/25' : 'text-slate-300 hover:text-white'
                }`}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => setPeriodMode('cycle')}
                className={`rounded-lg px-3 py-1.5 font-bold transition-all cursor-pointer ${
                  periodMode === 'cycle' ? 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-slate-950 shadow-md shadow-cyan-500/25' : 'text-slate-300 hover:text-white'
                }`}
              >
                Siklus Aktif
              </button>
              <button
                type="button"
                onClick={() => setPeriodMode('month')}
                className={`rounded-lg px-3 py-1.5 font-bold transition-all cursor-pointer ${
                  periodMode === 'month' ? 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-slate-950 shadow-md shadow-cyan-500/25' : 'text-slate-300 hover:text-white'
                }`}
              >
                Per Bulan
              </button>
            </div>
            {periodMode === 'month' && (
              <select
                aria-label="Pilih bulan laporan"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-white hover:border-white/25 focus:border-cyan-400 focus:outline-none"
              >
                {availableMonths.map((ym) => (
                  <option key={ym} value={ym} className="bg-[#081026] text-white">
                    {ym}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 backdrop-blur-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)]">
          <h3 className="text-base font-bold text-white mb-5">{appT.reports.breakdownTitle}</h3>
          {sortedExpenseCategories.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center px-4">
              <p className="text-sm font-semibold text-white">{appT.reports.emptyTitle}</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">{appT.reports.emptyDesc}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedExpenseCategories.map(([cat, amount]) => {
                const percentage = periodExpense ? Math.round((amount / periodExpense) * 100) : 0;
                return (
                  <div key={cat} className="space-y-1.5 border-b border-white/[0.06] pb-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-white text-sm">{translateCategory(cat)}</span>
                        <span className="text-[11px] text-slate-400 ml-2">{tr(appT.reports.ofTotalExpense, { percent: percentage })}</span>
                      </div>
                      <strong className="text-slate-100 text-sm font-bold">{money(amount)}</strong>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-400"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="hidden print:block print-receipt w-full text-slate-900 bg-white font-sans text-xs p-4">
        <div className="border-b-2 border-slate-900 pb-3 mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo-ft.png?v=6" alt="FinTrack" className="h-10 w-10 object-contain" />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">FinTrack.</h1>
              <p className="text-[10px] uppercase font-bold tracking-widest text-slate-600 mt-1">
                {appT.reports.print.subtitle} · {periodLabel}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="inline-block rounded border border-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-900">
              {appT.reports.print.badge}
            </span>
            <p className="text-[10px] font-semibold text-slate-600 mt-1">
              ID: #FT-{localTodayStr().replace(/-/g, '')}-{filteredTransactions.length}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border border-slate-300 rounded-lg p-3 mb-4 bg-slate-50 text-xs">
          <div>
            <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-wider">{appT.reports.print.ownerLabel}</p>
            <p className="font-bold text-slate-900 text-sm mt-0.5">{user?.name || appT.reports.print.userFallback}</p>
            <p className="text-slate-600 text-[11px]">{user?.email || '-'}</p>
          </div>
          <div className="text-right">
            <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-wider">{appT.reports.print.printTimeLabel}</p>
            <p className="font-bold text-slate-900 mt-0.5">
              {new Intl.DateTimeFormat(locationId, { timeZone: timezone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date())}
            </p>
            <p className="text-slate-600 text-[11px]">{appT.reports.print.auditVerified}</p>
          </div>
        </div>

        <div className="mb-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 mb-1.5 border-b border-slate-300 pb-1">
            {appT.reports.print.sec1Title}
          </h2>
          <table className="w-full text-xs border border-slate-300 border-collapse">
            <tbody>
              {periodMode === 'all' && (
                <tr className="border-b border-slate-200">
                  <td className="py-1.5 px-3 text-slate-700">{appT.reports.print.initialWalletRow}</td>
                  <td className="py-1.5 px-3 text-right font-bold text-slate-900">{money(initialWalletsBalance, { ignorePrivacy: revealPrintAmounts })}</td>
                </tr>
              )}
              <tr className="border-b border-slate-200">
                <td className="py-1.5 px-3 text-emerald-700 font-semibold">{appT.reports.print.totalIncomeRow}</td>
                <td className="py-1.5 px-3 text-right font-bold text-emerald-700">+{money(periodIncome, { ignorePrivacy: revealPrintAmounts })}</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="py-1.5 px-3 text-rose-700 font-semibold">{appT.reports.print.totalExpenseRow}</td>
                <td className="py-1.5 px-3 text-right font-bold text-rose-700">-{money(periodExpense, { ignorePrivacy: revealPrintAmounts })}</td>
              </tr>
              <tr className="bg-slate-100 font-bold border-t-2 border-slate-400">
                <td className="py-2 px-3 text-slate-900 text-sm">
                  {periodMode === 'all'
                    ? (appT.reports.print.currentBalanceRow || 'Total Saldo Saat Ini')
                    : (appT.reports.print.periodNetCashflowRow || 'Arus Kas Bersih Periode')}
                </td>
                <td className="py-2 px-3 text-right text-slate-900 text-sm">{money(periodMode === 'all' ? totalBalanceWithInitial : periodNetFlow, { ignorePrivacy: revealPrintAmounts })}</td>
              </tr>
            </tbody>
          </table>
          {periodMode !== 'all' && (
            <div className="mt-1.5 flex items-center justify-between border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-700">
              <span>{appT.reports.print.currentBalanceRow || 'Total Saldo Saat Ini'}</span>
              <strong className="text-slate-900">{money(currentTotalBalance, { ignorePrivacy: revealPrintAmounts })}</strong>
            </div>
          )}
        </div>

        <div className="mb-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 mb-1.5 border-b border-slate-300 pb-1">
            {appT.reports.print.sec2Title}
          </h2>
          <table className="w-full text-xs border border-slate-300 border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300 text-left font-bold text-slate-800">
                <th className="py-1.5 px-3 w-10 text-center">{appT.reports.print.colNo}</th>
                <th className="py-1.5 px-3">{appT.reports.print.colCategory}</th>
                <th className="py-1.5 px-3 text-center">{appT.reports.print.colShare}</th>
                <th className="py-1.5 px-3 text-right">{appT.reports.print.colSubtotal}</th>
              </tr>
            </thead>
            <tbody>
              {sortedExpenseCategories.map(([cat, amount], idx) => {
                const percentage = periodExpense ? Math.round((amount / periodExpense) * 100) : 0;
                return (
                  <tr key={cat} className="border-b border-slate-200">
                    <td className="py-1.5 px-3 text-center text-slate-500">{idx + 1}</td>
                    <td className="py-1.5 px-3 font-semibold text-slate-800">{translateCategory(cat)}</td>
                    <td className="py-1.5 px-3 text-center text-slate-600 font-medium">{percentage}%</td>
                    <td className="py-1.5 px-3 text-right font-bold text-slate-900">{money(amount, { ignorePrivacy: revealPrintAmounts })}</td>
                  </tr>
                );
              })}
              <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                <td colSpan={3} className="py-2 px-3 text-right text-slate-800">{appT.reports.print.totalRecordedRow}</td>
                <td className="py-2 px-3 text-right text-rose-700 font-bold">{money(periodExpense, { ignorePrivacy: revealPrintAmounts })}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mb-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 mb-1.5 border-b border-slate-300 pb-1">
            {appT.reports.print.sec3Title}
          </h2>
          <table className="w-full text-[11px] border border-slate-300 border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300 text-left font-bold text-slate-800">
                <th className="py-1.5 px-2 text-center w-8">{appT.reports.print.colNo}</th>
                <th className="py-1.5 px-2 w-20">{appT.reports.print.colDate}</th>
                <th className="py-1.5 px-3">{appT.reports.print.colTxTitle}</th>
                <th className="py-1.5 px-2">{appT.reports.print.colCatShort}</th>
                <th className="py-1.5 px-2">{appT.reports.print.colWallet}</th>
                <th className="py-1.5 px-2 text-center">{appT.reports.print.colType}</th>
                <th className="py-1.5 px-3 text-right">{appT.reports.print.colAmount}</th>
              </tr>
            </thead>
            <tbody>
              {isPrinting && sortedPrintTransactions.map((t, idx) => {
                const isInc = t.type === 'income';
                return (
                  <tr key={t.id || idx} className="border-b border-slate-200">
                    <td className="py-1.5 px-2 text-center text-slate-500">{idx + 1}</td>
                    <td className="py-1.5 px-2 text-slate-700 whitespace-nowrap">{t.date}</td>
                    <td className="py-1.5 px-3 font-semibold text-slate-900">{t.title}</td>
                    <td className="py-1.5 px-2 text-slate-700">{translateCategory(t.category)}</td>
                    <td className="py-1.5 px-2 text-slate-600">{t.wallet}</td>
                    <td className="py-1.5 px-2 text-center">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        isInc ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {isInc ? appT.reports.print.typeIn : appT.reports.print.typeOut}
                      </span>
                    </td>
                    <td className={`py-1.5 px-3 text-right font-bold ${isInc ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {isInc ? `+${money(t.amount, { ignorePrivacy: revealPrintAmounts })}` : `-${money(t.amount, { ignorePrivacy: revealPrintAmounts })}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 border-t-2 border-dashed border-slate-400 pt-3 flex items-start justify-between text-[10px] text-slate-600">
          <div>
            <p className="font-bold text-slate-900">{appT.reports.print.footerBrand}</p>
            <p className="text-slate-500 mt-0.5">{appT.reports.print.footerAuto}</p>
            <p className="text-slate-500">{appT.reports.print.footerPrivacy}</p>
          </div>
          <div className="text-right">
            <p className="font-bold text-slate-800">{appT.reports.print.signedBy}</p>
            <div className="h-10"></div>
            <p className="font-bold text-slate-900 underline">({user?.name || appT.reports.print.userFallback})</p>
            <p className="text-slate-500 text-[9px]">{appT.reports.print.ownerRole}</p>
          </div>
        </div>
      </div>

      {showPrintPinModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md print:hidden"
          onMouseDown={(e) => e.target === e.currentTarget && !printPinVerifying && setShowPrintPinModal(false)}
        >
          <form
            onSubmit={handleConfirmPrintWithPin}
            className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-white/[0.14] bg-[#081026]/92 p-6 backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] space-y-4 text-xs"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-cyan-300">
                <Lock size={18} />
                <h2 className="text-base font-bold text-white">{appT.reports.printBtn}</h2>
              </div>
              <button
                type="button"
                disabled={printPinVerifying}
                onClick={() => setShowPrintPinModal(false)}
                aria-label={appT.common.close}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <p className="text-slate-300 leading-relaxed">
              {appT.settings?.security?.privacyPinLabel || 'Masukkan PIN keamanan 6-digit untuk menampilkan nominal asli saat mencetak laporan.'}
            </p>
            <div>
              <label htmlFor="report-print-pin" className="mb-1.5 block font-semibold text-slate-200">
                {appT.settings?.backup?.pinLabel || 'PIN Keamanan 6-Digit'}
              </label>
              <input
                id="report-print-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                autoFocus
                value={printPin}
                onChange={(e) => {
                  setPrintPin(e.target.value.replace(/\D/g, ''));
                  if (printPinError) setPrintPinError('');
                }}
                placeholder="••••••"
                className="w-full rounded-xl border border-white/12 bg-white/[0.06] px-4 py-2.5 text-center tracking-[0.4em] font-bold text-white placeholder-slate-400 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20"
              />
              {printPinError && (
                <p className="mt-1.5 text-[11px] font-semibold text-rose-400">{printPinError}</p>
              )}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={printPinVerifying}
                onClick={() => setShowPrintPinModal(false)}
                className="rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 font-semibold text-slate-300 hover:bg-white/[0.1] hover:text-white disabled:opacity-60 cursor-pointer"
              >
                {appT.common.cancel}
              </button>
              <button
                type="submit"
                disabled={printPinVerifying}
                className="rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-5 py-2 font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                {printPinVerifying ? (appT.settings?.backup?.pinVerifying || 'Memverifikasi...') : appT.reports.printBtn}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </>
  );
}
