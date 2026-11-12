import React from 'react';

export default function Stat({ title, value, icon: Icon, tone='blue', detail }) { 
  const tones = {
    blue: 'bg-blue-600/15 text-blue-400 border-blue-500/25',
    sky: 'bg-sky-500/15 text-sky-400 border-sky-500/25',
    emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    purple: 'bg-violet-500/15 text-violet-400 border-violet-500/25'
  }; 
  
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0c152a]/80 p-5 backdrop-blur-xl shadow-xl transition-all duration-300 hover:border-blue-500/30 hover:shadow-2xl hover:shadow-blue-950/40 hover:-translate-y-1">
      {/* Soft blue glow on hover */}
      <div className="absolute -right-10 -top-10 h-24 w-24 rounded-full bg-blue-500/5 blur-2xl transition-all group-hover:bg-blue-500/15" />
      
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold tracking-wide text-slate-400">{title}</p>
        <div className={`grid h-10 w-10 place-items-center rounded-xl border ${tones[tone] || tones.blue} shadow-sm transition-transform duration-300 group-hover:scale-110`}>
          <Icon size={18}/>
        </div>
      </div>
      
      <p className="mt-4 text-[clamp(1.2rem,2vw,1.6rem)] font-bold tracking-tight text-white">{value}</p>
      <p className="mt-1.5 text-[11px] text-slate-400">{detail}</p>
    </div>
  ); 
}
