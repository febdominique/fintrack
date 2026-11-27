import React from 'react';
import { Globe, Search, X, Check, ShieldCheck } from 'lucide-react';

export function LanguageModal({
  open,
  onClose,
  t,
  langSearch,
  setLangSearch,
  locationOptions,
  selectedLocation,
  setLocationById,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lang-modal-title"
        className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-white/[0.14] bg-[#081026]/92 p-6 sm:p-8 text-white backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all max-h-[90vh] flex flex-col modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent"
        />

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-400/15 text-cyan-300">
              <Globe size={20} />
            </div>
            <div>
              <h3 id="lang-modal-title" className="text-lg font-bold text-white">
                {t.selectLanguage}
              </h3>
              <p className="text-xs text-slate-300/80">
                {t.selectLanguageSub}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeModal || 'Tutup pilihan bahasa'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Search Filter */}
        <div className="relative mt-4">
          <label htmlFor="lang-search" className="sr-only">
            {t.searchPlaceholder}
          </label>
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="lang-search"
            name="lang_search"
            type="text"
            placeholder={t.searchPlaceholder}
            value={langSearch}
            onChange={(e) => setLangSearch(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-white/12 bg-white/[0.06] py-2.5 pl-10 pr-12 text-xs font-medium text-white placeholder-slate-400 focus:bg-white/[0.1] focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 transition-all"
          />
          {langSearch && (
            <button
              type="button"
              onClick={() => setLangSearch('')}
              aria-label={t.clearSearch || 'Hapus pencarian'}
              className="absolute right-0.5 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-lg text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Regions Grid */}
        <div className="mt-5 flex-1 overflow-y-auto pr-1 space-y-6">
          {[
            { regionKey: 'The Americas', label: t.regions.americas },
            { regionKey: 'Europe', label: t.regions.europe },
            { regionKey: 'Asia', label: t.regions.asia },
          ].map(({ regionKey, label }) => {
            const regionLangs = locationOptions.filter(
              (l) =>
                l.region === regionKey &&
                (l.name.toLowerCase().includes(langSearch.toLowerCase()) ||
                  l.country.toLowerCase().includes(langSearch.toLowerCase()))
            );
            if (regionLangs.length === 0) return null;

            return (
              <div key={regionKey}>
                <h4 className="text-xs font-bold uppercase tracking-wider mb-3 text-cyan-300/80">
                  {label}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {regionLangs.map((item) => {
                    const isCurrent = selectedLocation === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setLocationById(item.id);
                          onClose();
                        }}
                        className={`flex min-h-[44px] items-center justify-between rounded-xl border p-3 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                          isCurrent
                            ? 'border-cyan-400/70 bg-cyan-400/15 text-white shadow-sm ring-1 ring-cyan-400/40'
                            : 'border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.09] hover:border-white/25 hover:scale-[1.01]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xl leading-none shrink-0">{item.flag}</span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold leading-tight truncate">{item.country}</p>
                            <p className="text-[10px] truncate text-slate-400">
                              {item.name}
                            </p>
                          </div>
                        </div>
                        {isCurrent && (
                          <Check size={14} className="shrink-0 ml-1.5 text-cyan-300" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function LegalModal({ legalModal, onClose, t }) {
  if (!legalModal) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-title"
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.14] bg-[#081026]/92 p-6 text-white backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent"
        />

        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/15 text-cyan-300">
              <ShieldCheck size={18} aria-hidden="true" />
            </div>
            <h3 id="legal-modal-title" className="text-base font-bold leading-snug text-white">
              {legalModal === 'privacy' ? t.privacyPolicyLabel : t.termsOfServiceLabel}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeLegalModal}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          {legalModal === 'privacy' ? t.privacyPolicySummary : t.termsOfServiceSummary}
        </p>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#081026]"
          >
            {t.closeLegalModal}
          </button>
        </div>
      </div>
    </div>
  );
}
