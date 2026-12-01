import React, { useMemo } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChartNoAxesCombined, PieChart as PieChartIcon, Wallet, AlertCircle } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Pie, PieChart as RechartsPieChart, Cell } from 'recharts';
import { getActiveCycleRange, isDateInCycleRange, isTransferTx, money, getLowBalanceThreshold, isPrivacyMode, normalizeCategoryKey } from '../utils/helpers';
import TransactionTable from '../components/TransactionTable';
import CinemaHeroBanner from '../components/CinemaHeroBanner';
import { useI18n } from '../i18n/I18nContext';

const chartColors = ['#38bdf8', '#3b82f6', '#818cf8', '#a855f7', '#06b6d4', '#f59e0b', '#ec4899'];

export default function Dashboard({ data, onAdd, setActive, paydayCycle = 25, notifyBudget80 = true, notifyLowBalance = true }) {
  const { appT, tr, translateNav, translateCategory, locationId, timezone } = useI18n();

  // 1. Rentang siklus gajian aktif (seragam dengan halaman Anggaran & Pengaturan)
  const activeCycleRange = useMemo(() => getActiveCycleRange(paydayCycle, new Date(), timezone), [paydayCycle, timezone]);

  const activePeriodLabel = activeCycleRange.label;

  const activeYear = activeCycleRange.year;

  // 2. Grafik bulanan dengan satu loop O(N) pada tahun aktif
  const monthly = useMemo(() => {
    const labels = appT.common.months || ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    const buckets = labels.map((label) => ({ month: label, income: 0, expense: 0 }));

    for (const t of data.transactions || []) {
      if (!t?.date || typeof t.date !== 'string' || isTransferTx(t)) continue;
      const parts = t.date.split('-');
      if (parts.length < 2 || parts[0] !== activeYear) continue;
      const monthIdx = parseInt(parts[1], 10) - 1;
      if (monthIdx < 0 || monthIdx >= buckets.length) continue;
      const amount = Number(t.amount || 0);
      if (t.type === 'income') buckets[monthIdx].income += amount;
      else if (t.type === 'expense') buckets[monthIdx].expense += amount;
    }

    return buckets;
  }, [data.transactions, appT.common.months, activeYear]);

  // 3. Agregasi total keseluruhan, periode aktif, kategori pie, dan spentByCategory dalam satu pass O(T)
  const {
    totalIncomeAll,
    totalExpenseAll,
    incomeThisMonth,
    expenseThisMonth,
    spentByCategory,
    byCategory,
  } = useMemo(() => {
    let incAll = 0;
    let expAll = 0;
    let incPeriod = 0;
    let expPeriod = 0;
    const catMap = new Map();
    const catLabelMap = new Map();

    for (const t of data.transactions || []) {
      const amount = Number(t.amount || 0);
      const isTransfer = isTransferTx(t);
      const inPeriod = isDateInCycleRange(t.date, activeCycleRange);
      if (t.type === 'income') {
        incAll += amount;
        if (inPeriod && !isTransfer) incPeriod += amount;
      } else if (t.type === 'expense') {
        expAll += amount;
        if (inPeriod && !isTransfer) {
          expPeriod += amount;
          const rawCat = String(t.category || '').trim() || 'Lainnya';
          const normCat = normalizeCategoryKey(rawCat) || 'lainnya';
          if (!catLabelMap.has(normCat)) catLabelMap.set(normCat, rawCat);
          catMap.set(normCat, (catMap.get(normCat) || 0) + amount);
        }
      }
    }

    const categories = Array.from(catMap, ([normKey, value]) => {
      const displayKey = catLabelMap.get(normKey) || normKey;
      return {
        key: displayKey,
        name: translateCategory(displayKey),
        value,
      };
    });

    return {
      totalIncomeAll: incAll,
      totalExpenseAll: expAll,
      incomeThisMonth: incPeriod,
      expenseThisMonth: expPeriod,
      spentByCategory: catMap,
      byCategory: categories,
    };
  }, [data.transactions, activeCycleRange, translateCategory]);

  const initialWalletsBalance = useMemo(
    () => (data.wallets || []).reduce((s, w) => s + Number(w.balance || 0), 0),
    [data.wallets]
  );

  const currentBalance = initialWalletsBalance + totalIncomeAll - totalExpenseAll;
  const netCashFlowThisMonth = incomeThisMonth - expenseThisMonth;

  const lowBalanceThreshold = getLowBalanceThreshold();
  const isLowBalance = Boolean(notifyLowBalance) && currentBalance < lowBalanceThreshold;

  const recentTransactions = useMemo(() => (
    [...(data.transactions || [])]
      .sort((a, b) => {
        const da = String(a.date || '');
        const db = String(b.date || '');
        if (db !== da) return db > da ? 1 : -1;
        return (Number(b.id) || 0) - (Number(a.id) || 0);
      })
      .slice(0, 5)
  ), [data.transactions]);

  const budgetAlerts = useMemo(() => {
    if (!notifyBudget80) return [];
    return (data.budgets || [])
      .filter((b) => Number(b.limit || 0) > 0)
      .map((b) => {
        const spent = spentByCategory.get(normalizeCategoryKey(b.category)) || 0;
        const limit = Number(b.limit || 0);
        const ratio = limit > 0 ? spent / limit : 0;
        return {
          id: b.id || b.category,
          category: translateCategory(b.category),
          percent: Math.round(ratio * 100),
          isOver: spent > limit,
          ratio,
        };
      })
      .filter((item) => item.ratio >= 0.8);
  }, [data.budgets, spentByCategory, notifyBudget80, translateCategory]);

  const dateFormatted = new Intl.DateTimeFormat(locationId, {
    timeZone: timezone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const metricCards = [
    {
      id: 'balance',
      label: appT.dashboard.cards.balance.label,
      detail: appT.dashboard.cards.balance.detail,
      value: money(currentBalance),
      icon: Wallet,
      tone: 'blue',
      insight: appT.dashboard.cards.balance.insight,
      targetPage: 'Dompet',
    },
    {
      id: 'income',
      label: appT.dashboard.cards.income.label,
      detail: tr(appT.dashboard.cards.income.detail, { month: activePeriodLabel }),
      value: money(incomeThisMonth),
      icon: ArrowDownLeft,
      tone: 'emerald',
      insight: tr(appT.dashboard.cards.income.insight, { month: activePeriodLabel }),
      targetPage: 'Transaksi',
    },
    {
      id: 'expense',
      label: appT.dashboard.cards.expense.label,
      detail: tr(appT.dashboard.cards.expense.detail, { net: money(netCashFlowThisMonth) }),
      value: money(expenseThisMonth),
      icon: ArrowUpRight,
      tone: 'amber',
      insight: tr(appT.dashboard.cards.expense.insight, { net: money(netCashFlowThisMonth) }),
      targetPage: 'Laporan',
    },
  ];

  return (
    <div className="space-y-6">
      {/* 🌟 Hero Banner: Dark Cinema HUD ala Login Page */}
      <CinemaHeroBanner
        badge={dateFormatted}
        title={appT.dashboard.heroTitle}
        cards={metricCards.map((card) => ({
          ...card,
          linkText: tr(appT.dashboard.goTo, { target: translateNav(card.targetPage) }),
        }))}
        onSelectCard={(_idx, card, wasActive) => {
          if (wasActive) setActive(card.targetPage);
        }}
      />

      {(isLowBalance || budgetAlerts.length > 0) && (
        <div className="space-y-2.5">
          {isLowBalance && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              <div className="flex items-center gap-2.5">
                <AlertCircle size={16} className="shrink-0 text-rose-400" aria-hidden="true" />
                <div>
                  <span className="font-bold text-rose-100 block">{appT.dashboard.alerts.lowBalanceTitle}</span>
                  <span className="text-rose-200/90">
                    {tr(appT.dashboard.alerts.lowBalanceDesc, {
                      balance: money(currentBalance),
                      threshold: money(lowBalanceThreshold, { ignorePrivacy: true }),
                    })}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActive('Dompet')}
                className="rounded-xl bg-rose-500/20 border border-rose-400/30 px-3 py-1.5 text-[11px] font-bold text-rose-100 hover:bg-rose-500/30 transition-all cursor-pointer"
              >
                {appT.dashboard.alerts.checkWallets}
              </button>
            </div>
          )}

          {budgetAlerts.length > 0 && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              <div className="flex items-center gap-2.5">
                <AlertCircle size={16} className="shrink-0 text-amber-400" aria-hidden="true" />
                <div>
                  <span className="font-bold text-amber-100 block">{appT.dashboard.alerts.budgetAlertTitle}</span>
                  <span className="text-amber-200/90">
                    {tr(appT.dashboard.alerts.budgetAlertDesc, {
                      items: budgetAlerts.map((a) => `${a.category} (${a.percent}%)`).join(', '),
                    })}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActive('Anggaran')}
                className="rounded-xl bg-amber-500/20 border border-amber-400/30 px-3 py-1.5 text-[11px] font-bold text-amber-100 hover:bg-amber-500/30 transition-all cursor-pointer"
              >
                {appT.dashboard.alerts.checkBudgets}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 📊 Grid Grafik: Nuansa Dark Cinema Glass ala Login */}
      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <section className="group relative overflow-hidden rounded-2xl border border-white/[0.11] bg-[#081026]/90 p-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)] transition-[transform,border-color,box-shadow] duration-200 hover:border-cyan-400/35 hover:shadow-2xl hover:shadow-cyan-950/35 hover:-translate-y-0.5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-sm font-bold text-white transition-colors group-hover:text-cyan-300">
                {appT.dashboard.chartCashflowTitle}
              </h2>
              <p className="mt-1 text-xs text-slate-400">{appT.dashboard.chartCashflowSub}</p>
            </div>
            <ChartNoAxesCombined className="text-cyan-400 transition-transform duration-300 group-hover:scale-110" size={18}/>
          </div>
          <div className="mt-5 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly} margin={{top:8,right:8,left:-8,bottom:0}}>
                <defs>
                  <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35}/>
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#818cf8" stopOpacity={0.25}/>
                    <stop offset="100%" stopColor="#818cf8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 5" vertical={false}/>
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill:'#8290a0',fontSize:10}}/>
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={44}
                  tick={{fill:'#8290a0',fontSize:10}}
                  tickFormatter={(v) => {
                    if (isPrivacyMode()) return '•••';
                    const abs = Math.abs(Number(v) || 0);
                    if (abs === 0) return '0';
                    const sign = v < 0 ? '-' : '';
                    if (abs >= 1000000000) {
                      const bn = abs / 1000000000;
                      return `${sign}${Number.isInteger(bn) ? bn : bn.toFixed(1)}B`;
                    }
                    if (abs >= 1000000) {
                      const jt = abs / 1000000;
                      return `${sign}${Number.isInteger(jt) ? jt : jt.toFixed(1)}${appT.common.chartM}`;
                    }
                    if (abs >= 1000) {
                      const rb = abs / 1000;
                      return `${sign}${rb >= 10 || Number.isInteger(rb) ? Math.round(rb) : rb.toFixed(1)}${appT.common.chartK}`;
                    }
                    return `${sign}${Math.round(abs)}`;
                  }}
                />
                <Tooltip
                  contentStyle={{
                    background: '#081026',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    borderRadius: 12,
                    color: '#f8fafc',
                    fontSize: 11,
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.65)'
                  }}
                  formatter={v=>money(v)}
                />
                <Area dataKey="income" name={appT.dashboard.chartIncomeName} stroke="#38bdf8" fill="url(#incGrad)" strokeWidth={2.5}/>
                <Area dataKey="expense" name={appT.dashboard.chartExpenseName} stroke="#818cf8" fill="url(#expGrad)" strokeWidth={2}/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="group relative overflow-hidden rounded-2xl border border-white/[0.11] bg-[#081026]/90 p-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)] transition-[transform,border-color,box-shadow] duration-200 hover:border-cyan-400/35 hover:shadow-2xl hover:shadow-cyan-950/35 hover:-translate-y-0.5">
          <div>
            <h2 className="text-sm font-bold text-white transition-colors group-hover:text-cyan-300">
              {appT.dashboard.chartCompTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-400">{appT.dashboard.chartCompSub} ({activePeriodLabel})</p>
          </div>
          {byCategory.length ? (
            <>
              <div className="relative mx-auto mt-3 h-[190px] max-w-[230px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={58} outerRadius={83} paddingAngle={3} stroke="none">
                      {byCategory.map((x, i) => <Cell key={x.key} fill={chartColors[i % chartColors.length]}/>)}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: '#081026',
                        border: '1px solid rgba(56, 189, 248, 0.35)',
                        borderRadius: 12,
                        color: '#f8fafc',
                        fontSize: 11
                      }}
                      formatter={v => money(v)}
                    />
                  </RechartsPieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10px] text-slate-400">{appT.dashboard.totalOut}</span>
                  <strong className="mt-1 text-sm text-white">{money(expenseThisMonth)}</strong>
                </div>
              </div>
              <div className="space-y-2 mt-3">
                {byCategory.map((x, i) => (
                  <div key={x.key} className="flex items-center justify-between text-xs transition-colors hover:text-white">
                    <span className="flex items-center gap-2 text-slate-300">
                      <i className="h-2 w-2 rounded-full" style={{background: chartColors[i % chartColors.length]}}/>
                      {x.name}
                    </span>
                    <b className="font-medium text-slate-200">{money(x.value)}</b>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex h-[230px] flex-col items-center justify-center text-center">
              <PieChartIcon size={25} className="text-slate-600"/>
              <p className="mt-3 text-xs text-slate-400">{appT.dashboard.noExpense}</p>
            </div>
          )}
        </section>
      </div>

      {/* 🧾 Tabel Transaksi Terbaru dengan Efek Transisi Baris */}
      <section className="group overflow-hidden rounded-2xl border border-white/[0.11] bg-[#081026]/90 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)] transition-[border-color,box-shadow] duration-200 hover:border-cyan-400/30">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-white transition-colors group-hover:text-cyan-300">
              {appT.dashboard.recentTitle}
            </h2>
            <p className="mt-1 text-[11px] text-slate-400">{appT.dashboard.recentSub}</p>
          </div>
          <button
            onClick={() => setActive('Transaksi')}
            className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition-all duration-200 hover:translate-x-1"
          >
            {appT.dashboard.viewAll}
          </button>
        </div>
        <TransactionTable
          transactions={recentTransactions}
          compact
        />
      </section>
    </div>
  );
}
