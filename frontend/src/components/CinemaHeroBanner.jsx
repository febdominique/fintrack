import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

export const CINEMA_PRIMARY_BTN =
  'group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 transition-all duration-300 hover:brightness-110 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-cyan-500/35 active:scale-95 cursor-pointer';

export const CINEMA_SECONDARY_BTN =
  'inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md shadow-lg shadow-black/20 transition-all duration-300 hover:bg-white/[0.12] hover:border-cyan-400/40 hover:-translate-y-0.5 active:scale-95 cursor-pointer';

export default function CinemaHeroBanner({
  badge,
  actions = null,
  title,
  insight,
  cards = [],
  activeIndex: controlledIndex,
  onSelectCard,
  autoRotate = true,
  cardsContainerProps = {},
}) {
  const isControlled = controlledIndex !== undefined;
  const [internalIndex, setInternalIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const activeIndex = isControlled ? controlledIndex : internalIndex;

  useEffect(() => {
    if (!autoRotate || isControlled || paused || cards.length <= 1) return undefined;
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }
    const timer = setInterval(() => {
      setInternalIndex((prev) => (prev + 1) % cards.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [autoRotate, isControlled, paused, cards.length]);

  const resolvedInsight = insight !== undefined ? insight : (cards[activeIndex]?.insight || '');
  const { onMouseEnter, onMouseLeave, onFocus, onBlur, ...restContainerProps } = cardsContainerProps;
  return (
    <div className="relative overflow-hidden rounded-[28px] border border-white/[0.13] bg-[#081026]/78 p-6 sm:p-8 lg:p-10 text-white backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all duration-500">
      {/* Subtle Top Luminescent Cyan Edge (matching Login card) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/80 to-transparent"
      />

      {/* Ambient Cinema Glow Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-72 w-72 rounded-full bg-blue-600/28 blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 right-1/4 h-64 w-64 rounded-full bg-cyan-400/20 blur-[95px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-20 h-72 w-72 rounded-full bg-indigo-600/28 blur-[105px]"
      />

      {/* Ambient Telemetry Wave Ribbon (matching LoginShowreelStage) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-[210px] opacity-30"
      >
        <defs>
          <linearGradient id="heroWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
            <stop offset="30%" stopColor="#38bdf8" stopOpacity="0.85" />
            <stop offset="68%" stopColor="#818cf8" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0,155 C200,95 340,195 560,130 C780,65 950,165 1200,75"
          fill="none"
          stroke="url(#heroWaveGrad)"
          strokeWidth="2"
        />
        <path
          d="M0,180 C240,145 420,205 680,150 C920,98 1060,175 1200,120"
          fill="none"
          stroke="rgba(56,189,248,0.22)"
          strokeWidth="1.2"
          strokeDasharray="6 6"
        />
      </svg>

      {/* Top Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-1.5 text-xs font-semibold text-cyan-200 backdrop-blur-md shadow-sm cursor-default">
          <span>{badge}</span>
          <Sparkles size={13} className="text-cyan-300 animate-spin" style={{ animationDuration: '10s' }} />
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>

      {/* Hero Title & Dynamic Insight */}
      <div className="relative z-10 mt-6 max-w-2xl">
        <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-black tracking-tight text-white leading-tight">
          {title}
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-slate-300/85 leading-relaxed min-h-[38px] transition-all duration-500 ease-in-out">
          {resolvedInsight}
        </p>
      </div>

      {/* 3 Metric Cards in Dark-Glass HUD Style */}
      <div
        className={`relative z-10 mt-8 grid grid-cols-1 ${cards.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-3.5`}
        onMouseEnter={(e) => { setPaused(true); onMouseEnter?.(e); }}
        onMouseLeave={(e) => { setPaused(false); onMouseLeave?.(e); }}
        onFocus={(e) => { setPaused(true); onFocus?.(e); }}
        onBlur={(e) => { setPaused(false); onBlur?.(e); }}
        {...restContainerProps}
      >
        {cards.map((card, idx) => {
          const isActive = activeIndex === idx;
          const CardIcon = card.icon;

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                const wasActive = activeIndex === idx;
                if (!isControlled) setInternalIndex(idx);
                if (onSelectCard) onSelectCard(idx, card, wasActive);
              }}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 text-left min-h-[145px] transition-all duration-500 ease-out cursor-pointer ${
                isActive
                  ? 'border border-cyan-400/55 bg-gradient-to-br from-cyan-400/20 via-blue-600/22 to-indigo-600/22 text-white shadow-[0_20px_50px_-15px_rgba(56,189,248,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] -translate-y-1.5 scale-[1.02]'
                  : 'border border-white/[0.1] bg-white/[0.04] text-white backdrop-blur-md hover:bg-white/[0.08] hover:border-white/20 hover:-translate-y-0.5 hover:shadow-xl'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/90 to-transparent"
                />
              )}

              <div className="flex items-center justify-between w-full">
                <span
                  className={`text-[11px] font-mono font-bold uppercase tracking-wider transition-colors duration-300 ${
                    isActive ? 'text-cyan-200' : 'text-slate-300/80'
                  }`}
                >
                  {card.label}
                </span>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-500 ${
                    isActive
                      ? 'bg-gradient-to-br from-cyan-400 to-blue-500 text-slate-950 shadow-lg shadow-cyan-500/35 scale-110'
                      : 'border border-white/10 bg-white/[0.07] text-cyan-300'
                  }`}
                >
                  <CardIcon size={15} />
                </div>
              </div>

              <div className="mt-4">
                <p className="text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums text-white">
                  {card.value}
                </p>
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className={`transition-colors duration-300 ${
                      isActive ? 'text-slate-200/90 font-medium' : 'text-slate-400'
                    }`}
                  >
                    {card.detail}
                  </span>
                  {card.linkText && (
                    <span
                      className={`font-bold whitespace-nowrap shrink-0 transition-all ${
                        isActive ? 'text-cyan-300 underline' : 'text-cyan-300/60 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {card.linkText}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
