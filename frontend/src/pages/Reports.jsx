import React, { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  Printer,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
} from 'lucide-react';
import { aggregateCategorySpending, compareTransactionsDesc, getActiveCycleRange, isDateInCycleRange, isTransferTx, localTodayStr, money } from '../utils/helpers';
import { useI18n } from '../i18n/I18nContext';
import CinemaHeroBanner, { CINEMA_PRIMARY_BTN } from '../components/CinemaHeroBanner';

/**
 * Halaman Laporan Keuangan & Dokumen Cetak Resmi FinTrack.
 */
export default function Reports({ data, totals, user, paydayCycle = 25 }) {
  const { appT, tr, translateNav, translateCategory, locationId, timezone } = useI18n();
  const [periodMode, setPeriodMode] = useState('all'); // 'all' | 'cycle' | 'month'
  const [selectedMonth, setSelectedMonth] = useState(() => localTodayStr(new Date(), timezone).slice(0, 7));
  const [isPrinting, setIsPrinting] = useState(false);
  const [printRequested, setPrintRequested] = useState(false);
  const isPrintingRef = useRef(false);
  const prevTitleRef = useRef(null);

  const activeCycleRange = useMemo(() => getActiveCycleRange(paydayCycle, new Date(), timezone), [paydayCycle, timezone]);

  const availableMonths = useMemo(() => {
    const months = new Set([localTodayStr(new Date(), timezone).slice(0, 7)]);
    (data.transactions || []).forEach((t) => {
      const ym = String(t.date || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym)) months.add(ym);
    });
    return Array.from(months).sort((a, b) => (b > a ? 1 : (b < a ? -1 : 0)));
  }, [data.transactions, timezone]);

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
      : (appT.reports.periodAll || 'Semua Periode');

  const { periodIncome, periodExpense } = useMemo(() => {
    if (periodMode === 'all' && totals) {
      return {
        periodIncome: Number(totals.income || 0),
        periodExpense: Number(totals.expense || 0),
      };
    }
    let income = 0;
    let expense = 0;
    for (const t of filteredTransactions) {
      if (!t || isTransferTx(t)) continue;
      const amount = Number(t.amount || 0);
      if (t.type === 'income') income += amount;
      else if (t.type === 'expense') expense += amount;
    }
    return { periodIncome: income, periodExpense: expense };
  }, [periodMode, totals, filteredTransactions]);
  const sortedExpenseCategories = useMemo(
    () => aggregateCategorySpending(filteredTransactions).categories.map((c) => [c.key, c.value]).sort((a, b) => b[1] - a[1]),
    [filteredTransactions]
  );

  const sortedPrintTransactions = useMemo(
    () => [...filteredTransactions].sort(compareTransactionsDesc),
    [filteredTransactions]
  );

  const printDocTitle = useMemo(() => {
    const baseLabel = String(translateNav('Laporan'))
      .trim()
      .replace(/[\\/:*?"<>|\s]+/g, '-');
    const suffix = periodMode === 'month'
      ? selectedMonth
      : periodMode === 'cycle'
        ? `${activeCycleRange.start}_${activeCycleRange.nextStart}`
        : localTodayStr(new Date(), timezone);
    return `FinTrack-${baseLabel}-${suffix}`;
  }, [translateNav, periodMode, selectedMonth, activeCycleRange.start, activeCycleRange.nextStart, timezone]);

  const applyPrintTitle = () => {
    if (prevTitleRef.current === null) {
      prevTitleRef.current = document.title;
    }
    document.title = printDocTitle;
  };

  const restorePrintTitle = () => {
    if (prevTitleRef.current !== null) {
      document.title = prevTitleRef.current;
      prevTitleRef.current = null;
    }
  };

  useEffect(() => {
    const handleBeforePrint = () => {
      applyPrintTitle();
      if (!isPrintingRef.current) {
        isPrintingRef.current = true;
        flushSync(() => setIsPrinting(true));
      }
    };
    const handleAfterPrint = () => {
      isPrintingRef.current = false;
      setIsPrinting(false);
      restorePrintTitle();
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
      restorePrintTitle();
    };
  }, [printDocTitle]);

  useEffect(() => {
    if (!printRequested) return undefined;
    let innerFrame = 0;
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        setPrintRequested(false);
        window.print();
      });
    });
    return () => {
      cancelAnimationFrame(outerFrame);
      if (innerFrame) cancelAnimationFrame(innerFrame);
    };
  }, [printRequested]);

  const handlePrintClick = () => {
    applyPrintTitle();
    isPrintingRef.current = true;
    setIsPrinting(true);
    setPrintRequested(true);
  };

  const initialWalletsBalance = Number(totals?.initialWalletsBalance ?? 0);
  const currentTotalBalance = Number(totals?.balance ?? 0);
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
                {appT.reports.periodAllBtn || 'Semua'}
              </button>
              <button
                type="button"
                onClick={() => setPeriodMode('cycle')}
                className={`rounded-lg px-3 py-1.5 font-bold transition-all cursor-pointer ${
                  periodMode === 'cycle' ? 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-slate-950 shadow-md shadow-cyan-500/25' : 'text-slate-300 hover:text-white'
                }`}
              >
                {appT.reports.periodCycleBtn || 'Siklus Aktif'}
              </button>
              <button
                type="button"
                onClick={() => setPeriodMode('month')}
                className={`rounded-lg px-3 py-1.5 font-bold transition-all cursor-pointer ${
                  periodMode === 'month' ? 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-slate-950 shadow-md shadow-cyan-500/25' : 'text-slate-300 hover:text-white'
                }`}
              >
                {appT.reports.periodMonthBtn || 'Per Bulan'}
              </button>
            </div>
            {periodMode === 'month' && (
              <select
                aria-label={appT.reports.selectMonthAria || 'Pilih bulan laporan'}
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
              ID: #FT-{localTodayStr(new Date(), timezone).replace(/-/g, '')}-{filteredTransactions.length}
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
                  <td className="py-1.5 px-3 text-right font-bold text-slate-900">{money(initialWalletsBalance)}</td>
                </tr>
              )}
              <tr className="border-b border-slate-200">
                <td className="py-1.5 px-3 text-emerald-700 font-semibold">{appT.reports.print.totalIncomeRow}</td>
                <td className="py-1.5 px-3 text-right font-bold text-emerald-700">+{money(periodIncome)}</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="py-1.5 px-3 text-rose-700 font-semibold">{appT.reports.print.totalExpenseRow}</td>
                <td className="py-1.5 px-3 text-right font-bold text-rose-700">-{money(periodExpense)}</td>
              </tr>
              <tr className="bg-slate-100 font-bold border-t-2 border-slate-400">
                <td className="py-2 px-3 text-slate-900 text-sm">
                  {periodMode === 'all'
                    ? (appT.reports.print.currentBalanceRow || 'Total Saldo Saat Ini')
                    : (appT.reports.print.periodNetCashflowRow || 'Arus Kas Bersih Periode')}
                </td>
                <td className="py-2 px-3 text-right text-slate-900 text-sm">{money(periodMode === 'all' ? totalBalanceWithInitial : periodNetFlow)}</td>
              </tr>
            </tbody>
          </table>
          {periodMode !== 'all' && (
            <div className="mt-1.5 flex items-center justify-between border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-700">
              <span>{appT.reports.print.currentBalanceRow || 'Total Saldo Saat Ini'}</span>
              <strong className="text-slate-900">{money(currentTotalBalance)}</strong>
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
                    <td className="py-1.5 px-3 text-right font-bold text-slate-900">{money(amount)}</td>
                  </tr>
                );
              })}
              <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                <td colSpan={3} className="py-2 px-3 text-right text-slate-800">{appT.reports.print.totalRecordedRow}</td>
                <td className="py-2 px-3 text-right text-rose-700 font-bold">{money(periodExpense)}</td>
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
                      {isInc ? `+${money(t.amount)}` : `-${money(t.amount)}`}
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
    </>
  );
}
