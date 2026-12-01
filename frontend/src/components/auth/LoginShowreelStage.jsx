import React, { useState, useEffect, useRef, memo } from 'react';
import {
  TrendingUp, ShieldCheck,
  ArrowUpRight, Layers, Activity, Target, Zap
} from 'lucide-react';

const SCENE_MS = 5000;
const SCENE_COUNT = 4;
const SCENE2_WIDTH = 600;
const SCENE2_START_Y = 106;
const SCENE2_END_Y = 14;
const SCENE2_CURVE_PATH =
  'M0,106 C65,92 105,74 160,82 C220,90 265,44 330,52 C395,60 440,22 505,28 C545,32 575,18 600,14';
const SCENE2_BAR_HEIGHTS = [18, 25, 33, 35, 31, 42, 56, 64, 60, 58, 70, 82, 85, 81, 88, 96];

// Precompute exact cubic Bezier arc-length table once at module load (0 DOM reads per frame)
const SCENE2_SEGMENTS = [
  [[0, 106], [65, 92], [105, 74], [160, 82]],
  [[160, 82], [220, 90], [265, 44], [330, 52]],
  [[330, 52], [395, 60], [440, 22], [505, 28]],
  [[505, 28], [545, 32], [575, 18], [600, 14]],
];

const SCENE2_SAMPLES = (() => {
  const pts = [];
  const stepsPerSeg = 40;
  let accLen = 0;
  let prevX = 0;
  let prevY = 106;
  for (let s = 0; s < SCENE2_SEGMENTS.length; s++) {
    const [p0, p1, p2, p3] = SCENE2_SEGMENTS[s];
    const startI = s === 0 ? 0 : 1;
    for (let i = startI; i <= stepsPerSeg; i++) {
      const t = i / stepsPerSeg;
      const mt = 1 - t;
      const x = mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0];
      const y = mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1];
      if (pts.length > 0) {
        accLen += Math.hypot(x - prevX, y - prevY);
      }
      pts.push({ x, y, len: accLen });
      prevX = x;
      prevY = y;
    }
  }
  return { pts, totalLen: accLen };
})();

function sampleScene2(ratio) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const targetLen = clamped * SCENE2_SAMPLES.totalLen;
  const pts = SCENE2_SAMPLES.pts;
  let lo = 0;
  let hi = pts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].len < targetLen) lo = mid + 1;
    else hi = mid;
  }
  const curr = pts[lo];
  const prev = pts[Math.max(0, lo - 1)];
  const span = curr.len - prev.len || 1;
  const f = Math.max(0, Math.min(1, (targetLen - prev.len) / span));
  return {
    x: prev.x + (curr.x - prev.x) * f,
    y: prev.y + (curr.y - prev.y) * f,
    len: targetLen,
    totalLen: SCENE2_SAMPLES.totalLen,
  };
}

const SCENE_ACCENTS = [
  'from-cyan-400 to-blue-500',
  'from-blue-400 to-indigo-400',
  'from-violet-400 to-fuchsia-400',
  'from-emerald-400 to-cyan-400',
];

// Minimal Contactless NFC SVG icon for tactile bank cards
function ContactlessIcon({ className = 'w-4 h-4 text-white/60' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M8.5 16.5a5 5 0 0 1 0-9" />
      <path d="M12 19a8.5 8.5 0 0 1 0-14" />
      <path d="M15.5 21.5a12 12 0 0 1 0-19" />
    </svg>
  );
}

// Isolated Scene 02: purely visual 60fps cashflow curve (no fake account balance)
const Scene2Telemetry = memo(function Scene2Telemetry({
  isActive,
  prefersReducedMotion,
  sr,
  step2Title,
}) {
  const pathRef = useRef(null);
  const clipRectRef = useRef(null);
  const haloRef = useRef(null);
  const dotRef = useRef(null);
  const pctRef = useRef(null);
  const barsRef = useRef([]);

  useEffect(() => {
    const applyRatio = (drawRatio) => {
      const pt = sampleScene2(drawRatio);
      if (pathRef.current) {
        pathRef.current.style.strokeDashoffset = String(pt.totalLen - pt.len);
      }
      if (clipRectRef.current) {
        clipRectRef.current.setAttribute('width', pt.x.toFixed(2));
      }
      if (haloRef.current) {
        haloRef.current.setAttribute('cx', pt.x.toFixed(2));
        haloRef.current.setAttribute('cy', pt.y.toFixed(2));
      }
      if (dotRef.current) {
        dotRef.current.setAttribute('cx', pt.x.toFixed(2));
        dotRef.current.setAttribute('cy', pt.y.toFixed(2));
      }
      const normH = Math.max(0, Math.min(1, (SCENE2_START_Y - pt.y) / (SCENE2_START_Y - SCENE2_END_Y)));
      const growth = normH * 34.8;
      if (pctRef.current) pctRef.current.textContent = `+${growth.toFixed(1)}%`;

      const dotRatioX = pt.x / SCENE2_WIDTH;
      const count = SCENE2_BAR_HEIGHTS.length;
      for (let i = 0; i < count; i++) {
        const el = barsRef.current[i];
        if (!el) continue;
        const startFrac = i / count;
        const endFrac = (i + 1) / count;
        const reached = dotRatioX >= startFrac;
        const leading = dotRatioX >= startFrac && dotRatioX < endFrac;
        el.style.height = reached ? `${SCENE2_BAR_HEIGHTS[i]}%` : '14%';
        el.dataset.state = leading ? 'lead' : reached ? 'on' : 'off';
      }
    };

    if (!isActive) return undefined;
    if (prefersReducedMotion) {
      applyRatio(1);
      return undefined;
    }

    let rafId = null;
    const start = performance.now();
    const drawDurationMs = SCENE_MS * 0.85;
    applyRatio(0);

    const step = (now) => {
      const ratio = Math.min(1, (now - start) / drawDurationMs);
      applyRatio(ratio);
      if (ratio < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isActive, prefersReducedMotion]);

  return (
    <div className="relative flex-1 min-w-0 flex flex-col justify-between py-4 gap-4">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300 truncate">
            {sr.liquidityLabel || 'NET LIQUIDITY STREAM'}
          </p>
          <p className="mt-1 text-xl xl:text-2xl font-extrabold tracking-tight text-white truncate">
            {step2Title}
          </p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold tabular-nums text-emerald-300 shrink-0">
          <ArrowUpRight size={14} />
          <span ref={pctRef}>+0.0%</span>
        </div>
      </div>

      <div className="relative rounded-2xl border border-white/10 bg-[#050b1f]/80 p-4 overflow-hidden">
        <svg viewBox="0 0 600 130" className="w-full h-auto block overflow-visible">
          <defs>
            <linearGradient id="srLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
            <linearGradient id="srAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
            <clipPath id="srAreaClip">
              <rect ref={clipRectRef} x="0" y="0" width="0" height="130" />
            </clipPath>
          </defs>
          {[25, 60, 95].map((y) => (
            <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" />
          ))}
          <path
            d={`${SCENE2_CURVE_PATH} L600,130 L0,130 Z`}
            fill="url(#srAreaGrad)"
            clipPath="url(#srAreaClip)"
          />
          <path
            ref={pathRef}
            d={SCENE2_CURVE_PATH}
            fill="none"
            stroke="url(#srLineGrad)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={SCENE2_SAMPLES.totalLen}
            style={{ strokeDashoffset: SCENE2_SAMPLES.totalLen }}
          />
          <circle ref={haloRef} cx="0" cy={SCENE2_START_Y} r="10" fill="rgba(52,211,153,0.22)" />
          <circle
            ref={dotRef}
            cx="0"
            cy={SCENE2_START_Y}
            r="5"
            fill="#34d399"
            stroke="#ecfdf5"
            strokeWidth="1.5"
            style={{ filter: 'drop-shadow(0 0 8px #34d399)' }}
          />
        </svg>

        <div className="mt-2.5 flex items-end gap-1.5 h-8">
          {SCENE2_BAR_HEIGHTS.map((_, i) => (
            <span
              key={i}
              ref={(el) => { barsRef.current[i] = el; }}
              data-state="off"
              className="flex-1 rounded-t-sm transition-[height,background-color] duration-300 data-[state=off]:bg-white/[0.08] data-[state=on]:bg-gradient-to-t data-[state=on]:from-blue-600/55 data-[state=on]:to-cyan-300/85 data-[state=lead]:bg-gradient-to-t data-[state=lead]:from-blue-500/80 data-[state=lead]:via-cyan-300 data-[state=lead]:to-emerald-300"
              style={{ height: '14%' }}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs text-slate-300">
        <span className="inline-flex items-center gap-2 font-semibold text-white truncate">
          <Activity size={15} className="text-cyan-400 shrink-0" />
          <span className="truncate">{step2Title}</span>
        </span>
      </div>
    </div>
  );
});

const SHOWREEL_CARDS = {
  US: {
    left: { label: 'Venmo', color: '#008CFF' },
    right: { label: 'PayPal', color: '#003087' },
    center: { label: 'Chase', color: '#117ACA' },
  },
  CN: {
    left: { label: '支付宝', color: '#1677FF' },
    right: { label: '微信支付', color: '#07C160' },
    center: { label: 'ICBC 工商银行', color: '#C8102E' },
  },
  JP: {
    left: { label: 'PayPay', color: '#FF0033' },
    right: { label: 'Suica', color: '#009944' },
    center: { label: 'MUFG 三菱UFJ', color: '#E60012' },
  },
  FR: {
    left: { label: 'Lydia', color: '#0180FF' },
    right: { label: 'PayPal', color: '#003087' },
    center: { label: 'BNP Paribas', color: '#00915A' },
  },
  ES: {
    left: { label: 'Bizum', color: '#05C3DD' },
    right: { label: 'Revolut', color: '#191C1F' },
    center: { label: 'Santander', color: '#EC0000' },
  },
  DE: {
    left: { label: 'PayPal', color: '#003087' },
    right: { label: 'Klarna', color: '#0A0B09' },
    center: { label: 'Sparkasse', color: '#FF0000' },
  },
};

// Isolated Scene 03: purely visual tactile bank cards with official logos (no fake balances/card numbers)
const Scene3Portfolio = memo(function Scene3Portfolio({
  isActive,
  prefersReducedMotion,
  sr,
  step1Title,
  countryCode = 'ID',
}) {
  const customCards = SHOWREEL_CARDS[countryCode];
  const [ringsReady, setRingsReady] = useState(prefersReducedMotion);

  useEffect(() => {
    if (!isActive) {
      if (!prefersReducedMotion) setRingsReady(false);
      return undefined;
    }
    if (prefersReducedMotion) {
      setRingsReady(true);
      return undefined;
    }
    const raf = requestAnimationFrame(() => setRingsReady(true));
    return () => cancelAnimationFrame(raf);
  }, [isActive, prefersReducedMotion]);

  const rings = [
    { label: sr.ringNeeds || 'Needs', target: 78, stroke: '#38bdf8' },
    { label: sr.ringSavings || 'Savings', target: 92, stroke: '#34d399' },
    { label: sr.ringLifestyle || 'Lifestyle', target: 64, stroke: '#a78bfa' },
  ];

  return (
    <div className="relative flex-1 min-w-0 flex flex-col justify-between py-4 gap-4">
      <div className="relative h-[168px] flex items-center justify-center" style={{ perspective: '900px' }}>
        {/* Left Back Card: OVO (pure visual card) */}
        <div
          className="absolute w-52 h-[132px] overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-violet-700/90 via-purple-800/90 to-indigo-950/95 p-4 shadow-2xl flex flex-col justify-between"
          style={{
            transform: 'translateX(-106px) translateY(8px) rotate(-10deg) rotateY(16deg) scale(0.92)',
          }}
        >
          <div aria-hidden="true" className="pointer-events-none absolute -right-8 -bottom-8 h-24 w-24 rounded-full bg-fuchsia-400/20 blur-xl" />
          <div className="relative flex items-center justify-between gap-2">
            {customCards ? (
              <div
                className="flex h-6 w-auto items-center justify-center rounded-lg bg-white/95 px-2 py-0.5 text-[10px] font-extrabold tracking-tight whitespace-nowrap shadow-sm border border-white/70 overflow-hidden"
                style={{ color: customCards.left.color }}
              >
                {customCards.left.label}
              </div>
            ) : (
              <div className="flex h-6 w-11 items-center justify-center rounded-lg bg-white/95 px-1.5 py-0.5 shadow-sm border border-white/70 overflow-hidden">
                <img src="/logos/ovo.png" alt="OVO" className="h-full w-full object-contain" />
              </div>
            )}
            <ContactlessIcon className="h-4 w-4 text-violet-200/60" />
          </div>
          <div className="relative space-y-2">
            <div className="h-5 w-7 rounded-md border border-amber-200/40 bg-gradient-to-br from-amber-200/70 via-yellow-100/50 to-amber-400/60" />
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-12 rounded-full bg-white/30" />
              <span className="h-1.5 w-6 rounded-full bg-white/15" />
            </div>
          </div>
        </div>

        {/* Right Back Card: GoPay (pure visual card) */}
        <div
          className="absolute w-52 h-[132px] overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-emerald-600/90 via-teal-700/90 to-teal-950/95 p-4 shadow-2xl flex flex-col justify-between"
          style={{
            transform: 'translateX(106px) translateY(8px) rotate(10deg) rotateY(-16deg) scale(0.92)',
          }}
        >
          <div aria-hidden="true" className="pointer-events-none absolute -left-8 -bottom-8 h-24 w-24 rounded-full bg-cyan-300/20 blur-xl" />
          <div className="relative flex items-center justify-between gap-2">
            <ContactlessIcon className="h-4 w-4 text-emerald-100/60 rotate-180" />
            {customCards ? (
              <div
                className="flex h-6 w-auto items-center justify-center rounded-lg bg-white/95 px-2 py-0.5 text-[10px] font-extrabold tracking-tight whitespace-nowrap shadow-sm border border-white/70 overflow-hidden"
                style={{ color: customCards.right.color }}
              >
                {customCards.right.label}
              </div>
            ) : (
              <div className="flex h-6 w-12 items-center justify-center rounded-lg bg-white/95 px-1.5 py-0.5 shadow-sm border border-white/70 overflow-hidden">
                <img src="/logos/gopay.png" alt="GoPay" className="h-full w-full object-contain" />
              </div>
            )}
          </div>
          <div className="relative flex flex-col items-end space-y-2">
            <div className="h-5 w-7 rounded-md border border-emerald-100/40 bg-gradient-to-br from-cyan-100/70 via-white/50 to-emerald-300/60" />
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-6 rounded-full bg-white/15" />
              <span className="h-1.5 w-12 rounded-full bg-white/30" />
            </div>
          </div>
        </div>

        {/* Front Center Card: BCA (pure tactile EMV card visual) */}
        <div className="relative z-10 w-64 h-[152px] overflow-hidden rounded-2xl border border-white/30 bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-950 p-4 shadow-[0_22px_50px_-10px_rgba(37,99,235,0.65)] flex flex-col justify-between">
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 sr-card-glint" />
          {/* Decorative contour wave inside card */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 150"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
            preserveAspectRatio="none"
          >
            <path d="M-10,120 C60,70 140,145 270,55" fill="none" stroke="#93c5fd" strokeWidth="1.5" />
            <path d="M-10,138 C80,95 160,155 270,82" fill="none" stroke="#67e8f9" strokeWidth="1" />
          </svg>

          <div className="relative flex items-center justify-between gap-2">
            {customCards ? (
              <div
                className="flex h-7 w-auto shrink-0 items-center justify-center rounded-xl bg-white/95 px-2.5 py-1 text-[11px] font-extrabold tracking-tight whitespace-nowrap shadow-md border border-white/70 overflow-hidden"
                style={{ color: customCards.center.color }}
              >
                {customCards.center.label}
              </div>
            ) : (
              <div className="flex h-7 w-13 shrink-0 items-center justify-center rounded-xl bg-white/95 px-2 py-1 shadow-md border border-white/70 overflow-hidden">
                <img src="/logos/bca.png" alt="BCA" className="h-full w-full object-contain" />
              </div>
            )}
            <ContactlessIcon className="h-5 w-5 text-blue-100/75" />
          </div>

          {/* Tactile EMV Smart Chip + Decorative Card Surface Lines */}
          <div className="relative flex items-end justify-between gap-4">
            <div className="space-y-2.5">
              <div className="relative h-7 w-9 rounded-md border border-amber-200/60 bg-gradient-to-br from-amber-200 via-yellow-100 to-amber-400/90 shadow-inner overflow-hidden">
                <span className="absolute inset-y-0 left-1/3 w-px bg-amber-700/30" />
                <span className="absolute inset-y-0 right-1/3 w-px bg-amber-700/30" />
                <span className="absolute inset-x-0 top-1/2 h-px bg-amber-700/30" />
              </div>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-8 rounded-full bg-white/40" />
                <span className="h-1.5 w-8 rounded-full bg-white/30" />
                <span className="h-1.5 w-8 rounded-full bg-white/25" />
              </div>
            </div>
            <div className="flex items-center -space-x-2">
              <span className="h-6 w-6 rounded-full bg-cyan-300/75 backdrop-blur-xs" />
              <span className="h-6 w-6 rounded-full bg-indigo-300/70 backdrop-blur-xs" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {rings.map((ring) => {
          const r = 18;
          const c = 2 * Math.PI * r;
          const dash = ringsReady ? c - (ring.target / 100) * c : c;
          return (
            <div
              key={ring.label}
              className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 min-w-0"
            >
              <svg width="44" height="44" viewBox="0 0 44 44" className="shrink-0 -rotate-90">
                <circle cx="22" cy="22" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
                <circle
                  cx="22"
                  cy="22"
                  r={r}
                  fill="none"
                  stroke={ring.stroke}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={c}
                  style={{
                    strokeDashoffset: dash,
                    transition: prefersReducedMotion ? 'none' : 'stroke-dashoffset 1.35s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </svg>
              <div className="min-w-0">
                <p className="text-sm font-black tabular-nums text-white">{ring.target}%</p>
                <p className="text-[10px] text-slate-400 truncate">{ring.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-3 text-xs text-slate-300">
        <span className="inline-flex items-center gap-2 font-semibold text-white truncate">
          <Layers size={15} className="text-violet-300 shrink-0" />
          <span className="truncate">{step1Title}</span>
        </span>
      </div>
    </div>
  );
});

// Isolated Scene 04: smooth direct-ref counter
const Scene4Finale = memo(function Scene4Finale({
  isActive,
  prefersReducedMotion,
  t,
  tr,
  sr,
  step2Desc,
}) {
  const pctSpanRef = useRef(null);
  const template = sr.onTrackLabel || '{pct}% ON TRACK';

  useEffect(() => {
    const setVal = (pct) => {
      if (!pctSpanRef.current) return;
      pctSpanRef.current.textContent =
        typeof tr === 'function' ? tr(template, { pct }) : `${pct}%`;
    };
    if (!isActive) return undefined;
    if (prefersReducedMotion) {
      setVal(100);
      return undefined;
    }
    let rafId = null;
    const start = performance.now();
    const dur = 1600;
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(18 + eased * 82));
      if (p < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isActive, prefersReducedMotion, tr, template]);

  return (
    <div className="relative flex-1 min-w-0 flex flex-col items-center justify-center text-center py-4">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span className="h-44 w-44 rounded-full border border-emerald-400/25 sr-radar-1" />
        <span className="absolute h-64 w-64 rounded-full border border-cyan-400/18 sr-radar-2" />
      </div>

      <div className="relative z-10 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3.5 py-1 text-[11px] font-bold tabular-nums text-emerald-300">
        <TrendingUp size={13} />
        <span ref={pctSpanRef}>
          {typeof tr === 'function' ? tr(template, { pct: 100 }) : '100%'}
        </span>
      </div>

      <div className="relative z-10 mt-3 overflow-hidden">
        <h2 className="text-3xl xl:text-[34px] font-black tracking-tight leading-tight text-white">
          {t?.heroTitle || 'Start Your Journey'}
        </h2>
      </div>

      <p className="relative z-10 mt-2 max-w-sm text-xs leading-relaxed text-slate-300">
        {step2Desc || t?.loginSubtitle}
      </p>

      <div className="relative z-10 mt-5 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-semibold text-white">
          <ShieldCheck size={13} className="text-emerald-400 shrink-0" />
          {sr.badgePin || '6-Digit PIN Guard'}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-semibold text-white">
          <Zap size={13} className="text-cyan-300 shrink-0" />
          {sr.badgeSync || 'Instant Sync'}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-semibold text-white">
          <Target size={13} className="text-blue-300 shrink-0" />
          {sr.badgeGoals || 'Smart Goals'}
        </span>
      </div>
    </div>
  );
});

export default function LoginShowreelStage({ t, tr, prefersReducedMotion, countryCode = 'ID', headerRight, children }) {
  // Only updates once every 5 seconds — zero 60fps parent re-renders!
  const [activeScene, setActiveScene] = useState(0);
  const [sceneTick, setSceneTick] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const id = setInterval(() => {
      setActiveScene((prev) => (prev + 1) % SCENE_COUNT);
      setSceneTick((n) => n + 1);
    }, SCENE_MS);
    return () => clearInterval(id);
  }, [prefersReducedMotion]);

  const sr = t?.showreel || {};
  const step0 = t?.steps?.[0] || { title: '', desc: '' };
  const step1 = t?.steps?.[1] || { title: '', desc: '' };
  const step2 = t?.steps?.[2] || { title: '', desc: '' };

  const sceneLayerCls = (idx) =>
    `absolute inset-0 flex flex-col transition-[opacity,transform] duration-700 ease-out will-change-[opacity,transform] ${
      activeScene === idx
        ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto z-10'
        : 'opacity-0 translate-y-3 scale-[0.985] pointer-events-none z-0'
    }`;

  return (
    <main
      aria-label={t?.brand || 'FinTrack'}
      className="relative flex h-dvh w-full flex-col justify-between overflow-hidden bg-[#040714] text-white selection:bg-cyan-400 selection:text-slate-950"
    >
      {/* =========================================================
          FULL-BLEED GPU-COMPOSITED MOTION GRAPHICS CANVAS
         ========================================================= */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Pre-rendered opacity-only ambient glows (zero blur re-rasterization on transition) */}
        <div
          className={`absolute -top-36 -left-28 h-[540px] w-[540px] rounded-full bg-blue-600/35 blur-[130px] transition-opacity duration-1000 will-change-[opacity] ${
            activeScene === 0 || activeScene === 1 ? 'opacity-100' : 'opacity-35'
          }`}
        />
        <div
          className={`absolute -top-24 left-1/4 h-[480px] w-[480px] rounded-full bg-cyan-500/28 blur-[130px] transition-opacity duration-1000 will-change-[opacity] ${
            activeScene === 1 || activeScene === 3 ? 'opacity-100' : 'opacity-20'
          }`}
        />
        <div
          className={`absolute -bottom-36 -right-24 h-[580px] w-[580px] rounded-full bg-indigo-600/32 blur-[140px] transition-opacity duration-1000 will-change-[opacity] ${
            activeScene === 0 || activeScene === 2 ? 'opacity-100' : 'opacity-35'
          }`}
        />
        <div
          className={`absolute -bottom-24 right-1/4 h-[500px] w-[500px] rounded-full bg-emerald-500/24 blur-[130px] transition-opacity duration-1000 will-change-[opacity] ${
            activeScene === 3 ? 'opacity-100' : 'opacity-15'
          }`}
        />

        {/* Full-Width Animated 3D Perspective Grid */}
        <div
          className="absolute inset-x-[-20%] bottom-[-20%] h-[58%] opacity-35 sr-perspective-grid"
          style={{ transform: 'perspective(760px) rotateX(67deg)' }}
        />

        {/* Full-Width Ambient Background Wave Ribbon */}
        <svg
          viewBox="0 0 1440 360"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-[360px] opacity-25"
        >
          <defs>
            <linearGradient id="srFullWave" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
              <stop offset="30%" stopColor="#38bdf8" stopOpacity="0.8" />
              <stop offset="65%" stopColor="#818cf8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0,240 C220,170 360,290 600,210 C840,130 1040,260 1240,150 C1340,95 1400,115 1440,100"
            fill="none"
            stroke="url(#srFullWave)"
            strokeWidth="2.5"
          />
          <path
            d="M0,275 C260,235 440,310 720,245 C980,185 1180,275 1440,185"
            fill="none"
            stroke="rgba(56,189,248,0.2)"
            strokeWidth="1.5"
            strokeDasharray="8 8"
          />
        </svg>

        {/* Subtle Kinetic Watermark Spanning the Whole Page */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden whitespace-nowrap font-black text-[150px] xl:text-[190px] leading-none tracking-tighter text-white/[0.022] select-none">
          <div className="inline-flex sr-marquee">
            <span className="pr-20">FINTRACK FINANCIAL MANAGEMENT</span>
            <span className="pr-20">FINTRACK FINANCIAL MANAGEMENT</span>
          </div>
        </div>

        {/* Studio Scanlines + Cinema Vignette */}
        <div className="absolute inset-0 sr-scanlines opacity-25" />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, transparent 34%, rgba(3,6,18,0.84) 100%)',
          }}
        />
      </div>

      {/* =========================================================
          TOP UNIFIED HUD HEADER
         ========================================================= */}
      <header className="relative z-20 mx-auto flex w-full max-w-7xl shrink-0 items-center justify-between gap-3 px-5 pt-3.5 sm:px-8 lg:px-10 lg:pt-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md shadow-lg shadow-blue-950/50 shrink-0">
            <img
              src="/logo-ft.png?v=6"
              alt="FinTrack Logo"
              className="h-7 w-7 sm:h-8 sm:w-8 object-contain drop-shadow"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
              {t?.brand || 'FinTrack'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {headerRight}
        </div>
      </header>

      {/* =========================================================
          UNIFIED CENTER COMPOSITION (ALL 4 SCENES PERMANENTLY MOUNTED FOR SILKY CROSSFADES)
         ========================================================= */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl min-h-0 flex-1 flex-col lg:grid lg:grid-cols-12 items-center justify-center gap-6 lg:gap-10 px-5 py-2 sm:px-8 lg:px-10 lg:py-0 lg:pb-6">
        {/* LEFT KINETIC SHOWREEL SHOWCASE */}
        <div className="hidden lg:flex lg:col-span-7 min-w-0 flex-col justify-center">
          <div className="relative w-full min-w-0 h-[410px] py-2 pr-2 xl:pr-6 flex flex-col justify-between">
            {/* Stacked Crossfade Stage (all 4 scenes stay mounted — zero unmount/image-decode hitch) */}
            <div className="relative flex-1 min-w-0">
              {/* SCENE 01: KINETIC TYPOGRAPHY & ORBITAL IGNITION */}
              <div className={sceneLayerCls(0)} aria-hidden={activeScene !== 0}>
                <div className="relative flex-1 min-w-0 flex flex-col justify-center py-4">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-52 w-52 xl:h-56 xl:w-56 flex items-center justify-center"
                  >
                    <div className="absolute inset-0 rounded-full border border-dashed border-cyan-400/40 sr-orbit-slow">
                      <span className="absolute -top-[0.5px] left-1/2 -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full bg-cyan-300 shadow-[0_0_14px_#67e8f9]" />
                    </div>
                    <div className="absolute inset-5 rounded-full border border-blue-400/30 sr-orbit-reverse">
                      <span className="absolute -bottom-[0.5px] left-1/2 -translate-x-1/2 translate-y-1/2 h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_12px_#60a5fa]" />
                    </div>
                    <div className="absolute inset-12 rounded-full border border-white/20 bg-gradient-to-br from-blue-500/25 to-cyan-400/15 backdrop-blur-md flex items-center justify-center shadow-[0_0_55px_rgba(56,189,248,0.32)]">
                      <img src="/logo-ft.png?v=6" alt="" className="h-14 w-14 object-contain sr-logo-pulse" />
                    </div>
                  </div>

                  <div className="relative z-10 max-w-[330px] space-y-1.5">
                    <p className="text-[11px] font-mono uppercase tracking-[0.24em] text-cyan-300">
                      {t?.heroBadge || 'FINANCE IN MOTION'}
                    </p>
                    <h1 className="text-[36px] xl:text-[40px] font-black tracking-tight leading-[1.04] text-white">
                      {sr.kinetic1 || 'CLARITY.'}
                    </h1>
                    <h1 className="text-[36px] xl:text-[40px] font-black tracking-tight leading-[1.04] bg-gradient-to-r from-cyan-300 via-blue-300 to-indigo-300 bg-clip-text text-transparent">
                      {sr.kinetic2 || 'VELOCITY.'}
                    </h1>
                    <h1 className="text-[36px] xl:text-[40px] font-black tracking-tight leading-[1.04] text-white/90">
                      {sr.kinetic3 || 'CONTROL.'}
                    </h1>
                    <p className="pt-2 text-xs leading-relaxed text-slate-300">
                      {step0.desc || t?.loginSubtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* SCENE 02: LIVE CASHFLOW WAVEFORM & EQUALIZER */}
              <div className={sceneLayerCls(1)} aria-hidden={activeScene !== 1}>
                <Scene2Telemetry
                  isActive={activeScene === 1}
                  prefersReducedMotion={prefersReducedMotion}
                  sr={sr}
                  step2Title={step2.title}
                />
              </div>

              {/* SCENE 03: 3D HOLOGRAPHIC CARD FAN & BUDGET RINGS */}
              <div className={sceneLayerCls(2)} aria-hidden={activeScene !== 2}>
                <Scene3Portfolio
                  isActive={activeScene === 2}
                  prefersReducedMotion={prefersReducedMotion}
                  sr={sr}
                  step1Title={step1.title}
                  countryCode={countryCode}
                />
              </div>

              {/* SCENE 04: GOAL VELOCITY & FINALE LOCKUP */}
              <div className={sceneLayerCls(3)} aria-hidden={activeScene !== 3}>
                <Scene4Finale
                  isActive={activeScene === 3}
                  prefersReducedMotion={prefersReducedMotion}
                  t={t}
                  tr={tr}
                  sr={sr}
                  step2Desc={step2.desc}
                />
              </div>
            </div>

            {/* GPU Compositor-Driven Scene Progress Bar (zero React ticks) */}
            <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                key={`bar-${sceneTick}`}
                className={`h-full w-full rounded-full bg-gradient-to-r ${SCENE_ACCENTS[activeScene]} ${
                  prefersReducedMotion ? '' : 'sr-bar-fill'
                }`}
              />
            </div>
          </div>
        </div>

        {/* FLOATING GLASS AUTH CARD DIRECTLY ON THE SAME FULL-BLEED CANVAS */}
        <div className="w-full lg:col-span-5 min-w-0 flex justify-center">
          {children}
        </div>
      </div>
    </main>
  );
}
