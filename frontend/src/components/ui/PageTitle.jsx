import React from 'react';

export const PRIMARY_BTN =
  'inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm hover:brightness-110 active:scale-95 transition-all cursor-pointer';

export const SECONDARY_BTN =
  'inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-white hover:bg-white/[0.12] hover:border-cyan-400/40 active:scale-95 transition-all cursor-pointer';

export default function PageTitle({ title, subtitle = null, actions = null, stats = null }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
            {title}
          </h1>
          {subtitle ? <p className="mt-1 text-xs text-slate-400">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>

      {Array.isArray(stats) && stats.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {stats.map((item) => {
            const Icon = item.icon;
            const clickable = typeof item.onClick === 'function';
            const cls = `flex flex-col justify-between rounded-2xl border p-4 text-left transition-colors ${
              item.active
                ? 'border-cyan-400/50 bg-cyan-400/10 text-white'
                : 'border-white/[0.1] bg-[#081026]/80 text-white'
            } ${clickable ? 'hover:border-cyan-400/40 hover:bg-white/[0.06] cursor-pointer' : ''}`;
            const content = (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {item.label}
                  </span>
                  {Icon ? <Icon size={15} className="text-cyan-300 shrink-0" aria-hidden="true" /> : null}
                </div>
                <p className="mt-2.5 text-xl font-extrabold tracking-tight tabular-nums text-white">
                  {item.value}
                </p>
                {item.detail ? (
                  <p className="mt-1 text-[11px] text-slate-400 truncate">{item.detail}</p>
                ) : null}
              </>
            );
            return clickable ? (
              <button key={item.id} type="button" onClick={item.onClick} className={cls}>
                {content}
              </button>
            ) : (
              <div key={item.id} className={cls}>
                {content}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
