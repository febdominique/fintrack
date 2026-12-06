import React, { useMemo } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  AlertCircle,
  Sparkles,
  SlidersHorizontal,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react';
import { getActiveCycleRange, isDateInCycleRange, isOverBudget, isTransferTx, money, normalizeAmountInput, normalizeCategoryKey } from '../utils/helpers';
import { useI18n } from '../i18n/I18nContext';
import CinemaHeroBanner, { CINEMA_PRIMARY_BTN } from '../components/CinemaHeroBanner';

/**
 * Halaman Anggaran Belanja per kategori dengan pemantauan siklus gajian aktif.
 */
export default function Budgets({ data, paydayCycle = 25, notifyBudget80 = true, ratios = { needs: 50, wants: 30, savings: 20 }, onOpenBudgetModal, onApplySuggestion, onEditBudget, onDeleteBudget }) {
  const { appT, tr, translateCategory, timezone } = useI18n();

  const activeCycleRange = useMemo(() => getActiveCycleRange(paydayCycle, new Date(), timezone), [paydayCycle, timezone]);

  const { spentByCategory, cycleIncome } = useMemo(() => {
    const byCat = new Map();
    let income = 0;
    for (const t of data.transactions || []) {
      if (!t || isTransferTx(t) || !isDateInCycleRange(t.date, activeCycleRange)) continue;
      const amount = Number(t.amount || 0);
      if (t.type === 'expense') {
        const key = normalizeCategoryKey(t.category);
        if (key) byCat.set(key, (byCat.get(key) || 0) + amount);
      } else if (t.type === 'income') {
        income += amount;
      }
    }
    return { spentByCategory: byCat, cycleIncome: income };
  }, [data.transactions, activeCycleRange]);

  const totalBudgetLimit = (data.budgets || []).reduce((s, b) => s + Number(b.limit || 0), 0);
  const totalBudgetSpent = (data.budgets || []).reduce((s, b) => s + (spentByCategory.get(normalizeCategoryKey(b.category)) || 0), 0);

  const ratioNeeds = Number(ratios?.needs ?? 50);
  const ratioWants = Number(ratios?.wants ?? 30);
  const ratioSavings = Number(ratios?.savings ?? 20);
  const needsBudget = normalizeAmountInput(cycleIncome * (ratioNeeds / 100));
  const wantsBudget = normalizeAmountInput(cycleIncome * (ratioWants / 100));
  const savingsTarget = normalizeAmountInput(cycleIncome * (ratioSavings / 100));

  const categorySuggestions = useMemo(() => {
    if (cycleIncome <= 0) return [];
    return [
      { category: 'Makanan', bucket: 'needs', amount: normalizeAmountInput(needsBudget * 0.45) },
      { category: 'Tagihan', bucket: 'needs', amount: normalizeAmountInput(needsBudget * 0.35) },
      { category: 'Transportasi', bucket: 'needs', amount: normalizeAmountInput(needsBudget * 0.20) },
      { category: 'Belanja', bucket: 'wants', amount: normalizeAmountInput(wantsBudget * 0.60) },
      { category: 'Hiburan', bucket: 'wants', amount: normalizeAmountInput(wantsBudget * 0.40) },
    ].filter((s) => s.amount > 0);
  }, [cycleIncome, needsBudget, wantsBudget]);

  const budgetMetricCards = [
    {
      id: 'limit',
      label: appT.budgets.cards.limit.label,
      detail: tr(appT.budgets.cards.limit.detail, { count: data.budgets?.length || 0 }),
      value: money(totalBudgetLimit),
      icon: SlidersHorizontal,
      insight: tr(appT.budgets.cards.limit.insight, { amount: money(totalBudgetLimit) }),
    },
    {
      id: 'spent',
      label: appT.budgets.cards.spent.label,
      detail: tr(appT.budgets.cards.spent.detail, { percent: totalBudgetLimit ? Math.round((totalBudgetSpent / totalBudgetLimit) * 100) : 0 }),
      value: money(totalBudgetSpent),
      icon: ArrowUpRight,
      insight: tr(appT.budgets.cards.spent.insight, { amount: money(totalBudgetSpent) }),
    },
    {
      id: 'safe',
      label: appT.budgets.cards.safe.label,
      detail: appT.budgets.cards.safe.detail,
      value: money(Math.max(0, totalBudgetLimit - totalBudgetSpent)),
      icon: ShieldCheck,
      insight: tr(appT.budgets.cards.safe.insight, { amount: money(Math.max(0, totalBudgetLimit - totalBudgetSpent)) }),
    },
  ];

  return (
    <div className="space-y-6">
      <CinemaHeroBanner
        badge={appT.budgets.heroBadge}
        actions={
          <button
            type="button"
            onClick={onOpenBudgetModal}
            className={CINEMA_PRIMARY_BTN}
          >
            <Plus size={15} />
            <span>{appT.budgets.createBtn}</span>
          </button>
        }
        title={appT.budgets.heroTitle}
        cards={budgetMetricCards}
      />

      {cycleIncome > 0 && categorySuggestions.length > 0 && (
        <div className="rounded-3xl border border-cyan-400/20 bg-[#081026]/78 p-5 backdrop-blur-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles size={15} className="text-cyan-300" />
                <span>{tr(appT.budgets.autoSuggestTitle || 'Saran Plafon Otomatis ({needs}/{wants}/{savings})', { needs: ratioNeeds, wants: ratioWants, savings: ratioSavings })}</span>
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {tr(appT.budgets.autoSuggestSub || 'Berdasarkan pemasukan siklus aktif ({period}):', { period: activeCycleRange.label })} <strong className="text-slate-200">{money(cycleIncome)}</strong>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-cyan-200 font-semibold">
                {tr(appT.budgets.needsTag || 'Needs {pct}%: {amount}', { pct: ratioNeeds, amount: money(needsBudget) })}
              </span>
              <span className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-amber-300 font-semibold">
                {tr(appT.budgets.wantsTag || 'Wants {pct}%: {amount}', { pct: ratioWants, amount: money(wantsBudget) })}
              </span>
              <span className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-300 font-semibold">
                {tr(appT.budgets.savingsTag || 'Savings {pct}%: {amount}', { pct: ratioSavings, amount: money(savingsTarget) })}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {categorySuggestions.map((item) => (
              <button
                key={item.category}
                type="button"
                onClick={() => onApplySuggestion && onApplySuggestion(item.category, item.amount)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-xs text-slate-200 hover:border-cyan-400/45 hover:bg-cyan-400/12 hover:text-white transition-all cursor-pointer"
              >
                <span className="font-bold">{translateCategory(item.category)}</span>
                <span className="text-cyan-300 font-semibold">{money(item.amount)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {(data.budgets || []).length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-white/[0.11] bg-[#081026]/78 py-14 px-6 text-center backdrop-blur-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)]">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/15 border border-cyan-400/30 text-cyan-300 mb-3">
            <SlidersHorizontal size={22} />
          </div>
          <p className="text-sm font-bold text-white">{appT.budgets.emptyTitle}</p>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">{appT.budgets.emptyDesc}</p>
          <button
            type="button"
            onClick={onOpenBudgetModal}
            className={`mt-4 ${CINEMA_PRIMARY_BTN}`}
          >
            <Plus size={14} />
            <span>{appT.budgets.createBtn}</span>
          </button>
        </div>
      ) : (
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {(data.budgets || []).map((b) => {
          const spent = spentByCategory.get(normalizeCategoryKey(b.category)) || 0;
          const limit = Number(b.limit || 0);
          const rawPercent = limit ? Math.round((spent / limit) * 100) : 0;
          const barPercent = Math.min(rawPercent, 100);
          const isOver = isOverBudget(spent, limit);
          const isNearLimit = Boolean(notifyBudget80) && !isOver && limit > 0 && (spent / limit) >= 0.8 - 1e-9;

          return (
            <div
              key={b.id}
              className="group relative overflow-hidden rounded-3xl border border-white/[0.11] bg-[#081026]/90 p-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)] transition-[transform,border-color,box-shadow] duration-250 hover:border-cyan-400/35 hover:-translate-y-1 hover:shadow-2xl flex flex-col justify-between min-h-[190px]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-xl bg-cyan-400/15 px-3 py-1.5 text-xs font-bold text-cyan-200 border border-cyan-400/30">
                    {translateCategory(b.category)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditBudget(b)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-cyan-400/15 hover:text-cyan-300 transition-colors cursor-pointer"
                      title={appT.budgets?.editTitle || 'Edit'}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBudget(b.id)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/20 hover:text-rose-400 transition-colors cursor-pointer"
                      title={appT.budgets.deleteTitle}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex justify-between text-xs">
                  <span className="text-slate-400">
                    {appT.budgets.usedLabel} <strong className="text-white text-sm font-bold block mt-0.5">{money(spent)}</strong>
                  </span>
                  <span className="text-right text-slate-400">
                    {appT.budgets.limitLabel} <strong className="text-slate-200 text-sm font-bold block mt-0.5">{money(b.limit)}</strong>
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex justify-between text-[11px] mb-2">
                  <span className={isOver ? 'text-rose-400 font-bold' : isNearLimit ? 'text-amber-400 font-bold' : 'text-slate-400'}>
                    {tr(appT.budgets.ofLimit, { percent: rawPercent })}
                  </span>
                  {isOver ? (
                    <span className="text-rose-400 font-bold flex items-center gap-1 animate-pulse">
                      <AlertCircle size={13} /> {appT.budgets.overBudget}
                    </span>
                  ) : isNearLimit ? (
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <AlertCircle size={13} /> {appT.budgets.nearLimit}
                    </span>
                  ) : null}
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isOver
                        ? 'bg-gradient-to-r from-amber-500 to-rose-500 shadow-sm shadow-rose-500/50'
                        : isNearLimit
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500 shadow-sm shadow-amber-500/40'
                          : 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-400'
                    }`}
                    style={{ width: `${barPercent}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
}
