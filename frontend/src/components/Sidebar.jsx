import React from 'react';
import { LayoutDashboard, ReceiptText, Wallet, SlidersHorizontal, Target, PieChart, Settings, CircleHelp, X, LogOut, ArrowRight, Loader2 } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { prefetchPage } from '../utils/pageLoaders';

export const navGroups = [
  { groupKey: 'financeGroup', label: 'KEUANGAN', items: [{ label: 'Dashboard', icon: LayoutDashboard }, { label: 'Transaksi', icon: ReceiptText }, { label: 'Dompet', icon: Wallet }, { label: 'Anggaran', icon: SlidersHorizontal }, { label: 'Target Tabungan', icon: Target }, { label: 'Laporan', icon: PieChart }] },
  { groupKey: 'otherGroup', label: 'LAINNYA', items: [{ label: 'Pengaturan', icon: Settings }, { label: 'Bantuan', icon: CircleHelp }] },
];

export default function Sidebar({ active, setActive, open, close, onLogout, user }) {
  const { appT, tr, translateNav } = useI18n();
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const handleRefresh = () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setTimeout(() => {
      window.location.reload();
    }, 700);
  };

  const handleLogoutClick = () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setTimeout(async () => {
      try {
        const ok = await onLogout();
        if (ok === false) setIsLoggingOut(false);
      } catch {
        setIsLoggingOut(false);
      }
    }, 550);
  };

  return <>
    {open && <button aria-label={appT.header.closeMenu} onClick={close} className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" />}
    
    <aside className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[260px] flex-col bg-[#050a1b]/94 backdrop-blur-md border-r border-white/[0.08] px-4 py-4 transition-transform print:hidden lg:sticky lg:top-0 lg:z-20 lg:translate-x-0 lg:backdrop-blur-none ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      
      {/* Brand / Logo Area */}
      <div className="mb-5 flex items-center justify-between px-2">
        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          title={appT.header.refreshTitle}
          className={`flex items-center gap-3 text-left group transition-all duration-500 cursor-pointer ${
            isRefreshing ? 'opacity-80 scale-95 pointer-events-none' : 'hover:scale-[1.02] active:scale-95'
          }`}
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md shadow-lg shadow-blue-950/50 shrink-0">
            <img
              src="/logo-ft.png?v=6"
              alt="FinTrack Logo"
              className={`h-7 w-7 object-contain drop-shadow transition-transform duration-700 ease-in-out ${
                isRefreshing ? 'rotate-[360deg] scale-110' : 'group-hover:rotate-6'
              }`}
            />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-white group-hover:text-cyan-300 transition-colors flex items-center gap-1.5">
              <span>FinTrack<span className="text-cyan-400">.</span></span>
              {isRefreshing && (
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-cyan-400 animate-ping" />
              )}
            </div>
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              {isRefreshing ? appT.header.refreshing : appT.header.financialManagement}
            </div>
          </div>
        </button>
        <button onClick={close} aria-label={appT.header.closeMenu} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"><X size={18}/></button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 min-h-0 space-y-3 overflow-y-auto pr-1">
        {navGroups.map(group => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-mono font-bold tracking-[0.18em] text-cyan-300/65">{appT.nav[group.groupKey] || group.label}</p>
            <nav className="space-y-1">
              {group.items.map(({ label, icon: Icon }) => {
                const isActive = active === label;
                return (
                  <button 
                    key={label} 
                    onMouseEnter={() => prefetchPage(label)}
                    onFocus={() => prefetchPage(label)}
                    onClick={() => { setActive(label); close(); }} 
                    className={`group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-250 ease-out active:scale-[0.98] ${
                      isActive 
                        ? 'bg-gradient-to-r from-cyan-400/18 via-blue-500/15 to-indigo-500/12 text-cyan-200 font-bold border border-cyan-400/35 shadow-[0_8px_24px_-8px_rgba(56,189,248,0.45)]' 
                        : 'border border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute left-1 top-1/2 -translate-y-1/2 w-0.5 rounded-full bg-cyan-300 transition-all duration-250 ease-out ${
                        isActive ? 'h-4 opacity-100 scale-y-100' : 'h-0 opacity-0 scale-y-50'
                      }`}
                    />
                    <Icon size={16} className={`transition-colors duration-200 ${isActive ? 'text-cyan-300' : 'text-slate-400 group-hover:text-cyan-200'}`}/>
                    {translateNav(label)}
                  </button>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      {/* Tombol Log Out dengan Animasi (Di Bawah Halaman Bantuan) */}
      <div className="mt-auto pt-3 border-t border-white/[0.06]">
        <button
          type="button"
          onClick={handleLogoutClick}
          disabled={isLoggingOut}
          title={appT.header.logoutTitle}
          className={`group relative flex w-full items-center justify-between overflow-hidden rounded-2xl border px-3.5 py-3 transition-all duration-300 cursor-pointer ${
            isLoggingOut
              ? 'border-rose-500/50 bg-rose-600/20 text-rose-300 scale-95 pointer-events-none'
              : 'border-rose-500/25 bg-rose-500/[0.07] text-rose-300 hover:border-rose-500/70 hover:bg-gradient-to-r hover:from-rose-600 hover:to-red-600 hover:text-white hover:shadow-xl hover:shadow-rose-600/30 hover:scale-[1.02] active:scale-95'
          }`}
        >
          {/* Subtle Ambient Glow Orb */}
          <div className="pointer-events-none absolute -right-3 -top-3 h-14 w-14 rounded-full bg-rose-500/20 blur-xl transition-all duration-500 group-hover:scale-150 group-hover:bg-rose-400/30" />

          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${
                isLoggingOut
                  ? 'bg-rose-500/30 text-rose-200'
                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/30 group-hover:bg-white/20 group-hover:text-white group-hover:border-white/40 group-hover:rotate-12'
              }`}
            >
              {isLoggingOut ? (
                <Loader2 size={16} className="animate-spin text-rose-300" />
              ) : (
                <LogOut size={16} className="transition-transform duration-300 group-hover:scale-110" />
              )}
            </div>

            <div className="text-left min-w-0">
              <span className="block truncate text-xs font-bold tracking-wide transition-colors">
                {isLoggingOut ? appT.header.loggingOut : appT.header.logoutLabel}
              </span>
              <span className="block truncate text-[10px] text-slate-400 group-hover:text-rose-100/90 transition-colors">
                {isLoggingOut ? appT.header.closingSession : (user?.name ? tr(appT.header.logoutSubUser, { name: user.name.split(' ')[0] }) : appT.header.logoutSubDefault)}
              </span>
            </div>
          </div>

          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 group-hover:text-white transition-all">
            <ArrowRight
              size={15}
              className={`transition-all duration-300 ${
                isLoggingOut ? 'opacity-0' : 'group-hover:translate-x-1'
              }`}
            />
          </div>
        </button>
      </div>

    </aside>
  </>;
}