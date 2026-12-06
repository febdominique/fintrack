import React, { useMemo } from 'react';
import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Edit2, Trash2, ReceiptText } from 'lucide-react';
import { isTransferTx, money } from '../utils/helpers';
import { useI18n } from '../i18n/I18nContext';

export default function TransactionTable({ transactions, onEdit, onDelete, compact }) {
  const { appT, translateCategory, locationId } = useI18n();
  const dateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(locationId || 'id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return null;
    }
  }, [locationId]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-').map(Number);
      if (dateFormatter) {
        try {
          return dateFormatter.format(new Date(y, m - 1, d));
        } catch {}
      }
      return `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`;
    }
    return dateStr;
  };

  if (!transactions.length) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center px-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 border border-white/10 text-slate-500 mb-3">
          <ReceiptText size={22} />
        </div>
        <p className="text-sm font-semibold text-white">{appT.txTable.emptyTitle}</p>
        <p className="text-xs text-slate-400 mt-1 max-w-xs">
          {appT.txTable.emptyDesc}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        {!compact && (
          <thead>
            <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              <th className="py-3.5 px-3.5 sm:px-5">{appT.txTable.colTx}</th>
              <th className="hidden sm:table-cell py-3.5 px-5">{appT.txTable.colCatWallet}</th>
              <th className="hidden sm:table-cell py-3.5 px-5">{appT.txTable.colDate}</th>
              <th className="py-3.5 px-3.5 sm:px-5 text-right">{appT.txTable.colAmount}</th>
              {!compact && <th className="py-3.5 px-3.5 sm:px-5 text-right">{appT.txTable.colAction}</th>}
            </tr>
          </thead>
        )}
        <tbody className="divide-y divide-white/[0.05]">
          {transactions.map((t, idx) => {
            const isIncome = t.type === 'income';
            const isTransfer = isTransferTx(t);
            const categoryLabel = translateCategory(t.category);
            return (
              <tr
                key={t.id ?? `${t.date}-${t.title}-${t.amount}-${idx}`}
                className="group hover:bg-cyan-400/[0.04] transition-all duration-200 cursor-default"
              >
                <td className="py-3.5 px-3.5 sm:px-5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 shadow-sm ${
                        isTransfer
                          ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/25'
                          : isIncome
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                            : 'bg-rose-500/15 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {isTransfer ? <ArrowLeftRight size={16} /> : isIncome ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                    </div>
                    <div className="min-w-0">
                      <strong className="font-semibold text-white block truncate group-hover:text-cyan-300 transition-colors">
                        {t.title}
                      </strong>
                      <span className="text-[10px] text-slate-400 capitalize">
                        {isIncome ? appT.txTable.income : appT.txTable.expense}
                      </span>
                      <span className="sm:hidden block text-[10px] text-slate-400 truncate mt-0.5">
                        {categoryLabel} · {t.wallet} · {formatDate(t.date)}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="hidden sm:table-cell py-3.5 px-5">
                  <span className="font-medium text-slate-200 block">{categoryLabel}</span>
                  <span className="text-[10px] text-slate-400 font-medium">{t.wallet}</span>
                </td>

                <td className="hidden sm:table-cell py-3.5 px-5 text-slate-300 font-medium">
                  {formatDate(t.date)}
                </td>

                <td className={`py-3.5 px-3.5 sm:px-5 text-right font-bold text-xs sm:text-sm whitespace-nowrap ${isIncome ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isIncome ? `+${money(t.amount)}` : `-${money(t.amount)}`}
                </td>

                {!compact && (
                  <td className="py-3.5 px-3.5 sm:px-5 text-right">
                    <div className="flex items-center justify-end gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                      {onEdit && !isTransfer && (
                        <button
                          onClick={() => onEdit(t)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-cyan-400/15 hover:text-cyan-300 hover:scale-110 active:scale-95 transition-all cursor-pointer"
                          title={appT.txTable.editTitle}
                        >
                          <Edit2 size={14} />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(t.id)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400 hover:scale-110 active:scale-95 transition-all cursor-pointer"
                          title={appT.txTable.deleteTitle}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
