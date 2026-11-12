import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Edit2, Trash2, ReceiptText } from 'lucide-react';
import { money } from '../utils/helpers';

export default function TransactionTable({ transactions, onEdit, onDelete, compact }) {
  const formatDateID = (dateStr) => {
    if (!dateStr) return '-';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return dateStr;
  };

  if (!transactions.length) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center px-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 border border-white/10 text-slate-500 mb-3">
          <ReceiptText size={22} />
        </div>
        <p className="text-sm font-semibold text-white">Belum Ada Transaksi</p>
        <p className="text-xs text-slate-400 mt-1 max-w-xs">
          Riwayat pemasukan dan pengeluaran Anda akan muncul rapi di tabel ini setelah dicatat.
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
              <th className="py-3.5 px-5">Transaksi</th>
              <th className="py-3.5 px-5">Kategori & Dompet</th>
              <th className="py-3.5 px-5">Tanggal</th>
              <th className="py-3.5 px-5 text-right">Jumlah</th>
              {!compact && <th className="py-3.5 px-5 text-right">Aksi</th>}
            </tr>
          </thead>
        )}
        <tbody className="divide-y divide-white/[0.04]">
          {transactions.map((t) => {
            const isIncome = t.type === 'income';
            return (
              <tr
                key={t.id || Math.random()}
                className="group hover:bg-white/[0.04] transition-all duration-200 cursor-default"
              >
                <td className="py-3.5 px-5">
                  <div className="flex items-center gap-3">
                    <div
                      className={`grid h-9 w-9 place-items-center rounded-xl transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 shadow-sm ${
                        isIncome
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-500/15 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {isIncome ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                    </div>
                    <div>
                      <strong className="font-semibold text-white block group-hover:text-blue-300 transition-colors">
                        {t.title}
                      </strong>
                      <span className="text-[10px] text-slate-400 capitalize">
                        {isIncome ? 'Pemasukan' : 'Pengeluaran'}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="py-3.5 px-5">
                  <span className="font-medium text-slate-200 block">{t.category}</span>
                  <span className="text-[10px] text-slate-400 font-medium">{t.wallet}</span>
                </td>

                <td className="py-3.5 px-5 text-slate-300 font-medium">
                  {formatDateID(t.date)}
                </td>

                <td className={`py-3.5 px-5 text-right font-bold text-sm ${isIncome ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isIncome ? `+${money(t.amount)}` : `-${money(t.amount)}`}
                </td>

                {!compact && (
                  <td className="py-3.5 px-5 text-right">
                    <div className="flex items-center justify-end gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                      {onEdit && (
                        <button
                          onClick={() => onEdit(t)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-blue-600/20 hover:text-blue-300 hover:scale-110 active:scale-95 transition-all cursor-pointer"
                          title="Edit Transaksi"
                        >
                          <Edit2 size={14} />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(t.id)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400 hover:scale-110 active:scale-95 transition-all cursor-pointer"
                          title="Hapus Transaksi"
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
