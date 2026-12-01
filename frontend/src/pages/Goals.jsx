import React from 'react';
import {
  Plus,
  Trash2,
  Target,
  Pencil,
  Coins,
  ShieldCheck,
} from 'lucide-react';
import { money } from '../utils/helpers';
import { useI18n } from '../i18n/I18nContext';
import CinemaHeroBanner, { CINEMA_PRIMARY_BTN } from '../components/CinemaHeroBanner';

/**
 * Halaman Target Tabungan (Impian finansial & progres akumulasi dana).
 */
export default function Goals({ data, onOpenCreateGoal, onOpenEditGoal, onDeleteGoal }) {
  const { appT, tr } = useI18n();

  const totalGoalsTarget = (data.goals || []).reduce((s, g) => s + Number(g.target || 0), 0);
  const totalGoalsCurrent = (data.goals || []).reduce((s, g) => s + Number(g.current || 0), 0);
  const avgGoalPercent = totalGoalsTarget ? Math.min(Math.round((totalGoalsCurrent / totalGoalsTarget) * 100), 100) : 0;

  const goalMetricCards = [
    {
      id: 'current',
      label: appT.goals.cards.current.label,
      detail: appT.goals.cards.current.detail,
      value: money(totalGoalsCurrent),
      icon: Coins,
      insight: tr(appT.goals.cards.current.insight, { amount: money(totalGoalsCurrent) }),
    },
    {
      id: 'target',
      label: appT.goals.cards.target.label,
      detail: tr(appT.goals.cards.target.detail, { count: data.goals?.length || 0 }),
      value: money(totalGoalsTarget),
      icon: Target,
      insight: tr(appT.goals.cards.target.insight, { amount: money(totalGoalsTarget) }),
    },
    {
      id: 'percent',
      label: appT.goals.cards.percent.label,
      detail: appT.goals.cards.percent.detail,
      value: `${avgGoalPercent}%`,
      icon: ShieldCheck,
      insight: tr(appT.goals.cards.percent.insight, { percent: avgGoalPercent }),
    },
  ];

  return (
    <div className="space-y-6">
      <CinemaHeroBanner
        badge={appT.goals.heroBadge}
        actions={
          <button
            type="button"
            onClick={onOpenCreateGoal}
            className={CINEMA_PRIMARY_BTN}
          >
            <Plus size={15} />
            <span>{appT.goals.addBtn}</span>
          </button>
        }
        title={appT.goals.heroTitle}
        cards={goalMetricCards}
      />

      {(data.goals || []).length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-white/[0.11] bg-[#081026]/78 py-14 px-6 text-center backdrop-blur-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)]">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/15 border border-cyan-400/30 text-cyan-300 mb-3">
            <Target size={22} />
          </div>
          <p className="text-sm font-bold text-white">{appT.goals.emptyTitle}</p>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">{appT.goals.emptyDesc}</p>
          <button
            type="button"
            onClick={onOpenCreateGoal}
            className={`mt-4 ${CINEMA_PRIMARY_BTN}`}
          >
            <Plus size={14} />
            <span>{appT.goals.addBtn}</span>
          </button>
        </div>
      ) : (
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {(data.goals || []).map((g) => {
          const percent = g.target ? Math.min(Math.round((g.current / g.target) * 100), 100) : 0;
          return (
            <div
              key={g.id}
              className="group relative overflow-hidden rounded-3xl border border-white/[0.11] bg-[#081026]/90 p-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)] transition-[transform,border-color,box-shadow] duration-250 hover:border-cyan-400/35 hover:-translate-y-1 hover:shadow-2xl flex flex-col justify-between min-h-[210px]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/15 text-cyan-300 border border-cyan-400/30 shadow-md">
                      <Target size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                        {g.title}
                      </h3>
                      <span className="text-[10px] text-slate-400">{appT.goals.itemType}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenEditGoal(g)}
                      title={appT.goals.editTitle}
                      className="rounded-lg p-2 text-slate-400 hover:bg-cyan-400/15 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(g.id)}
                      title={appT.goals.deleteTitle}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex justify-between text-xs">
                  <div>
                    <span className="text-[11px] text-slate-400 block">{appT.goals.collectedLabel}</span>
                    <strong className="text-base font-bold text-emerald-400">{money(g.current)}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 block">{appT.goals.finalTargetLabel}</span>
                    <strong className="text-base font-bold text-white">{money(g.target)}</strong>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex justify-between text-[11px] mb-2">
                  <span className="text-slate-400">{appT.goals.progressLabel}</span>
                  <span className="font-bold text-cyan-200">{percent}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-emerald-400 shadow-sm transition-all duration-700 ease-out"
                    style={{ width: `${percent}%` }}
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
