import React, { useState } from 'react';
import {
  BookOpen,
  Compass,
  Download,
  Search,
  X,
  ChevronUp,
  ChevronDown,
  CheckCircle2,
  ThumbsUp,
  ThumbsDown,
  Copy,
  ExternalLink,
  FileText,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import CinemaHeroBanner from '../components/CinemaHeroBanner';

/**
 * Halaman Bantuan (FAQ, Panduan Alur Sistem, dan Pusat Unduhan).
 */
export default function Help({ setActive }) {
  const { appT, tr } = useI18n();
  const [helpTab, setHelpTab] = useState('faq');
  const [helpSearch, setHelpSearch] = useState('');
  const [helpFaqCategory, setHelpFaqCategory] = useState('all');
  const [openFaq, setOpenFaq] = useState(null);
  const [faqFeedback, setFaqFeedback] = useState({});
  const [copiedFaqId, setCopiedFaqId] = useState(null);
  const [activeGuideId, setActiveGuideId] = useState('cashflow');

  const handleFeedbackFaq = (id, type) => {
    setFaqFeedback((prev) => ({ ...prev, [id]: type }));
  };

  const handleCopyFaq = async (faq) => {
    const text = `${faq.q}\n\n${faq.a}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedFaqId(faq.id);
        setTimeout(() => setCopiedFaqId((prev) => (prev === faq.id ? null : prev)), 2500);
        return;
      }
    } catch {
      // Lanjut ke pesan gagal di bawah
    }
    alert(appT.help.copyErrorAlert || 'Gagal menyalin teks ke clipboard. Silakan salin secara manual.');
  };

  const handleDownloadManual = (type) => {
    const files = appT.help.downloads.files || {};
    const fileMap = {
      manual: { name: files.manualName, content: files.manualContent, mime: 'text/plain;charset=utf-8' },
      cheatsheet: { name: files.cheatsheetName, content: files.cheatsheetContent, mime: 'text/plain;charset=utf-8' },
      template: { name: files.templateName, content: `\uFEFF${files.templateContent || ''}`, mime: 'text/csv;charset=utf-8' },
    };
    const chosen = fileMap[type] || fileMap.manual;

    try {
      const blob = new Blob([chosen.content || ''], { type: chosen.mime });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = chosen.name || 'FinTrack_Document.txt';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(tr(appT.help.downloads.errorAlert, { msg: err.message }));
    }
  };

  const helpMetricCards = [
    {
      id: 'faq',
      tab: 'faq',
      label: appT.help.cards.faq.label,
      detail: appT.help.cards.faq.detail,
      value: appT.help.cards.faq.value,
      icon: BookOpen,
      insight: appT.help.cards.faq.insight,
    },
    {
      id: 'guides',
      tab: 'panduan',
      label: appT.help.cards.guides.label,
      detail: appT.help.cards.guides.detail,
      value: appT.help.cards.guides.value,
      icon: Compass,
      insight: appT.help.cards.guides.insight,
    },
    {
      id: 'downloads',
      tab: 'unduhan',
      label: appT.help.cards.downloads.label,
      detail: appT.help.cards.downloads.detail,
      value: appT.help.cards.downloads.value,
      icon: Download,
      insight: appT.help.cards.downloads.insight,
    },
  ];

  return (
    <div className="space-y-6">
      <CinemaHeroBanner
        badge={appT.help.heroBadge}
        title={appT.help.heroTitle}
        cards={helpMetricCards}
        onSelectCard={(_idx, card) => {
          if (card.tab) setHelpTab(card.tab);
        }}
      />

      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: 'faq', label: appT.help.tabs.faq, icon: BookOpen },
          { id: 'panduan', label: appT.help.tabs.panduan, icon: Compass },
          { id: 'unduhan', label: appT.help.tabs.unduhan, icon: Download },
        ].map((tab) => {
          const TabIcon = tab.icon;
          const isCurrent = helpTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setHelpTab(tab.id)}
              className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isCurrent
                  ? 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-slate-950 font-extrabold shadow-lg shadow-cyan-500/25'
                  : 'bg-[#081026]/78 text-slate-300 border border-white/[0.11] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <TabIcon size={14} className={isCurrent ? 'text-slate-950' : 'text-cyan-300'} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {helpTab === 'faq' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-5 backdrop-blur-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)] space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="relative w-full sm:w-96">
                <label htmlFor="help-search" className="sr-only">{appT.help.searchLabel}</label>
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  id="help-search"
                  name="help_search"
                  type="text"
                  placeholder={appT.help.searchPlaceholder}
                  value={helpSearch}
                  onChange={(e) => setHelpSearch(e.target.value)}
                  className="w-full rounded-2xl border border-white/12 bg-white/[0.06] py-2.5 pl-10 pr-10 text-xs text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all"
                />
                {helpSearch && (
                  <button
                    type="button"
                    onClick={() => setHelpSearch('')}
                    aria-label={appT.common.clearSearch}
                    className="absolute right-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:text-white"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none pb-1">
                {appT.help.faqCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setHelpFaqCategory(cat.id)}
                    className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                      helpFaqCategory === cat.id
                        ? 'bg-cyan-400/18 text-cyan-200 border border-cyan-400/45'
                        : 'bg-white/[0.05] text-slate-400 border border-white/[0.08] hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {appT.help.faqs
              .filter((item) => {
                const matchCategory = helpFaqCategory === 'all' || item.categoryId === helpFaqCategory;
                const matchSearch =
                  !helpSearch ||
                  item.q.toLowerCase().includes(helpSearch.toLowerCase()) ||
                  item.a.toLowerCase().includes(helpSearch.toLowerCase());
                return matchCategory && matchSearch;
              })
              .map((faq) => {
                const isOpen = openFaq === faq.id;
                const feedback = faqFeedback[faq.id];
                return (
                  <div
                    key={faq.id}
                    className="rounded-2xl border border-white/[0.11] bg-[#081026]/78 backdrop-blur-2xl overflow-hidden transition-all duration-300 hover:border-cyan-400/35"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                      className="flex w-full items-center justify-between p-4 sm:p-5 text-left text-xs sm:text-sm font-bold text-white hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 pr-2">
                        <span className="rounded-lg bg-cyan-400/15 px-2 py-0.5 text-[10px] font-bold text-cyan-200 border border-cyan-400/30 whitespace-nowrap">
                          {faq.categoryLabel}
                        </span>
                        <span className="leading-snug">{faq.q}</span>
                      </div>
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-slate-400">
                        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-5 pt-1 text-xs text-slate-300 leading-relaxed border-t border-white/[0.08] bg-[#040714]/55 space-y-3">
                        <p className="pt-2">{faq.a}</p>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-slate-400">{appT.help.helpfulQuestion}</span>
                            {feedback ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                                <CheckCircle2 size={13} /> {appT.help.helpfulThanks}
                              </span>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleFeedbackFaq(faq.id, 'yes')}
                                  className="flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-emerald-500/20 hover:text-emerald-300 transition-all cursor-pointer"
                                >
                                  <ThumbsUp size={12} /> {appT.common.yes}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleFeedbackFaq(faq.id, 'no')}
                                  className="flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-rose-500/20 hover:text-rose-300 transition-all cursor-pointer"
                                >
                                  <ThumbsDown size={12} /> {appT.common.no}
                                </button>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCopyFaq(faq)}
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                              copiedFaqId === faq.id ? 'text-emerald-400' : 'text-cyan-300 hover:text-cyan-200'
                            }`}
                          >
                            {copiedFaqId === faq.id ? (
                              <>
                                <CheckCircle2 size={12} /> {appT.help.copiedBtn}
                              </>
                            ) : (
                              <>
                                <Copy size={12} /> {appT.help.copyBtn}
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {helpTab === 'panduan' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-2.5">
            {appT.help.guides.map((guide) => (
              <button
                key={guide.id}
                type="button"
                onClick={() => setActiveGuideId(guide.id)}
                className={`flex flex-col text-left w-full rounded-2xl p-4 transition-all duration-300 border cursor-pointer ${
                  activeGuideId === guide.id
                    ? 'bg-gradient-to-br from-cyan-400/18 via-blue-600/18 to-indigo-600/18 border-cyan-400/50 shadow-lg text-white'
                    : 'bg-[#081026]/78 border-white/[0.11] text-slate-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300 mb-1">
                  {guide.tag}
                </span>
                <span className="text-xs sm:text-sm font-bold text-white leading-snug">
                  {guide.title}
                </span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8">
            {(() => {
              const currentGuide = appT.help.guides.find((g) => g.id === activeGuideId) || {
                title: appT.help.guideFallbackTitle,
                desc: appT.help.guideFallbackDesc,
                steps: [],
              };

              return (
                <div className="rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 sm:p-8 backdrop-blur-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)] space-y-6">
                  <div>
                    {currentGuide.tag && (
                      <span className="rounded-lg bg-cyan-400/15 px-2.5 py-1 text-[11px] font-bold text-cyan-200 border border-cyan-400/30">
                        {currentGuide.tag}
                      </span>
                    )}
                    <h2 className="mt-3 text-xl sm:text-2xl font-bold text-white tracking-tight">
                      {currentGuide.title}
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {currentGuide.desc}
                    </p>
                  </div>

                  <div className="space-y-4 pt-2">
                    {currentGuide.steps.map((st) => (
                      <div
                        key={st.no}
                        className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300 font-extrabold text-sm border border-cyan-400/30">
                          {st.no}
                        </div>
                        <div>
                          <h4 className="text-xs sm:text-sm font-bold text-white mb-1">
                            {st.title}
                          </h4>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {st.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {currentGuide.targetPage && (
                    <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between">
                      <span className="text-xs text-slate-400">{appT.help.tryReady}</span>
                      <button
                        type="button"
                        onClick={() => setActive(currentGuide.targetPage)}
                        className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer"
                      >
                        <span>{currentGuide.actionLabel}</span>
                        <ExternalLink size={14} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {helpTab === 'unduhan' && (
        <div className="max-w-2xl">
          <div className="rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 sm:p-8 backdrop-blur-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)] space-y-6">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Download size={18} className="text-cyan-300" /> {appT.help.downloads.title}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                {appT.help.downloads.subtitle}
              </p>
            </div>

            <div className="space-y-3">
              {appT.help.downloads.items.map((dl, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-400/30">
                      <FileText size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{dl.title}</p>
                      <p className="text-[11px] text-slate-400">{dl.desc}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownloadManual(dl.type)}
                    className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Download size={13} />
                    <span>{appT.help.downloads.downloadBtn}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
