import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  Sparkles,
  ReceiptText,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import TransactionTable from '../components/TransactionTable';
import CinemaHeroBanner, { CINEMA_PRIMARY_BTN } from '../components/CinemaHeroBanner';
import { money } from '../utils/helpers';
import { useI18n } from '../i18n/I18nContext';

const PAGE_SIZE = 25;

/**
 * Halaman Manajemen Transaksi (Pencarian, filter tipe, dan tabel mutasi).
 */
export default function Transactions({ data, totals, onOpenAddModal, onEdit, onDelete }) {
  const { appT, tr, translateCategory } = useI18n();
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);

  const transActiveCard = typeFilter === 'income' ? 1 : typeFilter === 'expense' ? 2 : 0;

  useEffect(() => {
    setPage(1);
  }, [searchTerm, typeFilter]);

  const filteredTransactions = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return (data.transactions || [])
      .filter((t) => {
        const matchesSearch =
          !query ||
          t.title?.toLowerCase().includes(query) ||
          t.category?.toLowerCase().includes(query) ||
          translateCategory(t.category)?.toLowerCase().includes(query) ||
          t.wallet?.toLowerCase().includes(query);
        const matchesType = typeFilter === 'all' ? true : t.type === typeFilter;
        return matchesSearch && matchesType;
      })
      .sort((a, b) => {
        const dateCmp = String(b.date || '').localeCompare(String(a.date || ''));
        if (dateCmp !== 0) return dateCmp;
        const aId = Number(a.id);
        const bId = Number(b.id);
        if (Number.isFinite(aId) && Number.isFinite(bId)) return bId - aId;
        return String(b.id || '').localeCompare(String(a.id || ''));
      });
  }, [data.transactions, searchTerm, typeFilter, translateCategory]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedTransactions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredTransactions.slice(start, start + PAGE_SIZE);
  }, [filteredTransactions, safePage]);

  const transMetricCards = [
    {
      id: 'all',
      filter: 'all',
      label: appT.transactions.cards.all.label,
      detail: appT.transactions.cards.all.detail,
      value: tr(appT.transactions.cards.all.value, { count: (data.transactions || []).length }),
      icon: ReceiptText,
      insight: appT.transactions.cards.all.insight,
    },
    {
      id: 'income',
      filter: 'income',
      label: appT.transactions.cards.income.label,
      detail: appT.transactions.cards.income.detail,
      value: money(totals.income),
      icon: ArrowDownLeft,
      insight: tr(appT.transactions.cards.income.insight, { amount: money(totals.income) }),
    },
    {
      id: 'expense',
      filter: 'expense',
      label: appT.transactions.cards.expense.label,
      detail: appT.transactions.cards.expense.detail,
      value: money(totals.expense),
      icon: ArrowUpRight,
      insight: tr(appT.transactions.cards.expense.insight, { amount: money(totals.expense) }),
    },
  ];

  return (
    <div className="space-y-6">
      <CinemaHeroBanner
        badge={appT.transactions.heroBadge}
        actions={
          <button
            type="button"
            onClick={onOpenAddModal}
            className={CINEMA_PRIMARY_BTN}
          >
            <Plus size={15} />
            <span>{appT.transactions.addTx}</span>
          </button>
        }
        title={appT.transactions.heroTitle}
        insight={transMetricCards[transActiveCard].insight}
        cards={transMetricCards}
        activeIndex={transActiveCard}
        onSelectCard={(_idx, card) => setTypeFilter(card.filter)}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.11] bg-[#081026]/78 p-3.5 backdrop-blur-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)]">
        <div className="relative flex-1 min-w-[220px]">
          <label htmlFor="tx-search" className="sr-only">{appT.transactions.searchLabel}</label>
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            id="tx-search"
            name="tx_search"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={appT.transactions.searchPlaceholder}
            className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-10 pr-4 py-2.5 text-xs font-medium text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all"
          />
        </div>

        <div className="flex items-center gap-1.5 rounded-xl bg-white/[0.05] p-1 border border-white/12 text-xs">
          <button
            type="button"
            onClick={() => setTypeFilter('all')}
            className={`rounded-lg px-3.5 py-1.5 font-bold transition-all duration-300 cursor-pointer ${
              typeFilter === 'all'
                ? 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-slate-950 shadow-md shadow-cyan-500/25'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tr(appT.transactions.filterAll, { count: (data.transactions || []).length })}
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('income')}
            className={`rounded-lg px-3.5 py-1.5 font-bold transition-all duration-300 cursor-pointer ${
              typeFilter === 'income'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25'
                : 'text-slate-300 hover:text-emerald-300'
            }`}
          >
            {appT.transactions.filterIncome}
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('expense')}
            className={`rounded-lg px-3.5 py-1.5 font-bold transition-all duration-300 cursor-pointer ${
              typeFilter === 'expense'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/25'
                : 'text-slate-300 hover:text-rose-300'
            }`}
          >
            {appT.transactions.filterExpense}
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/[0.11] bg-[#081026]/78 backdrop-blur-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)] transition-all duration-300">
        <TransactionTable transactions={paginatedTransactions} onEdit={onEdit} onDelete={onDelete} />
        {filteredTransactions.length > PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] px-4 py-3 text-xs text-slate-400">
            <span>
              {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredTransactions.length)} / {filteredTransactions.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
              >
                <ChevronLeft size={14} />
                <span>Prev</span>
              </button>
              <span className="font-semibold text-white">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
