import React, { useState, useEffect } from 'react';
import { X, ArrowDownLeft, ArrowUpRight, Calendar, Tag, CreditCard, AlignLeft, Sparkles } from 'lucide-react';
import { categoryOptions } from '../utils/constants';

export default function TransactionForm({ initial, wallets, onSave, onClose }) {
  const [formData, setFormData] = useState({
    title: '',
    type: 'expense',
    category: 'Makanan',
    amount: '',
    wallet: wallets[0]?.name || 'Tunai',
    date: new Date().toISOString().slice(0, 10),
  });

  const [day, setDay] = useState(new Date().getDate().toString().padStart(2, '0'));
  const [month, setMonth] = useState((new Date().getMonth() + 1).toString().padStart(2, '0'));
  const [year, setYear] = useState(new Date().getFullYear().toString());

  useEffect(() => {
    if (initial && initial.date) {
      setFormData(initial);
      const parts = initial.date.split('-');
      if (parts.length === 3) {
        setYear(parts[0]);
        setMonth(parts[1]);
        setDay(parts[2]);
      }
    }
  }, [initial]);

  const handleDateChange = (newDay, newMonth, newYear) => {
    setDay(newDay);
    setMonth(newMonth);
    setYear(newYear);
    const formattedDate = `${newYear}-${newMonth.padStart(2, '0')}-${newDay.padStart(2, '0')}`;
    setFormData(prev => ({ ...prev, date: formattedDate }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      amount: Number(formData.amount),
    });
  };

  const isIncome = formData.type === 'income';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md transition-all duration-300"
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        className="modal-enter w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-[#0c152a] shadow-2xl transition-all duration-300"
      >
        {/* Header with Subtle Blue Gradient */}
        <div
          className="relative p-6 text-white"
          style={{
            background: 'radial-gradient(circle at 75% 30%, #2563eb 0%, #1d4ed8 50%, #15258c 100%)',
          }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md border border-white/30">
                <Sparkles size={16} className="text-amber-300" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold tracking-tight">
                  {initial ? 'Perbarui Transaksi' : 'Catat Transaksi Baru'}
                </h2>
                <p className="text-xs text-blue-100/80">Masukkan rincian arus kas masuk atau keluar Anda.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-white/80 hover:bg-white/20 hover:text-white transition-all"
            >
              <X size={18} />
            </button>
          </div>

          {/* Toggle Type (Pemasukan / Pengeluaran) */}
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-black/25 p-1.5 backdrop-blur-md border border-white/15">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, type: 'income', category: categoryOptions.income[0] })}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                isIncome
                  ? 'bg-white text-slate-900 shadow-lg scale-[1.02]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <ArrowDownLeft size={16} className={isIncome ? 'text-emerald-600' : 'text-emerald-400'} />
              <span>Pemasukan</span>
            </button>

            <button
              type="button"
              onClick={() => setFormData({ ...formData, type: 'expense', category: categoryOptions.expense[0] })}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                !isIncome
                  ? 'bg-white text-slate-900 shadow-lg scale-[1.02]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <ArrowUpRight size={16} className={!isIncome ? 'text-rose-600' : 'text-rose-400'} />
              <span>Pengeluaran</span>
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-4 text-xs">
          {/* Nominal */}
          <div>
            <label className="mb-1.5 block font-semibold text-slate-300">
              Nominal Transaksi (Rp)
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-bold text-slate-400">Rp</span>
              <input
                type="number"
                min="1"
                value={formData.amount}
                onChange={e => setFormData({ ...formData, amount: e.target.value })}
                required
                className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-12 pr-4 py-3 text-sm font-bold text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
                placeholder="0"
              />
            </div>
          </div>

          {/* Judul Transaksi */}
          <div>
            <label className="mb-1.5 block font-semibold text-slate-300">
              Judul / Deskripsi
            </label>
            <div className="relative flex items-center">
              <AlignLeft size={15} className="absolute left-4 text-slate-500" />
              <input
                type="text"
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                required
                className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-11 pr-4 py-3 font-medium text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
                placeholder="Contoh: Belanja Bulanan / Gaji Pokok"
              />
            </div>
          </div>

          {/* Kategori & Dompet */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block font-semibold text-slate-300">
                Kategori
              </label>
              <div className="relative flex items-center">
                <Tag size={15} className="absolute left-4 text-slate-500" />
                <select
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-11 pr-4 py-3 font-medium text-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
                >
                  {(categoryOptions[formData.type] || []).map(cat => (
                    <option key={cat} value={cat} className="bg-[#0c152a] text-white">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-semibold text-slate-300">
                Pilih Dompet / Akun
              </label>
              <div className="relative flex items-center">
                <CreditCard size={15} className="absolute left-4 text-slate-500" />
                <select
                  value={formData.wallet}
                  onChange={e => setFormData({ ...formData, wallet: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-11 pr-4 py-3 font-medium text-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
                >
                  {wallets.map(w => (
                    <option key={w.id || w.name} value={w.name} className="bg-[#0c152a] text-white">
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Tanggal Terpisah (Hari, Bulan, Tahun) */}
          <div>
            <label className="mb-1.5 block font-semibold text-slate-300">
              Tanggal Transaksi
            </label>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <select
                  value={day}
                  onChange={e => handleDateChange(e.target.value, month, year)}
                  className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-3 py-2.5 font-medium text-white focus:border-blue-500 focus:outline-none"
                >
                  {Array.from({ length: 31 }, (_, i) => {
                    const d = (i + 1).toString().padStart(2, '0');
                    return <option key={d} value={d} className="bg-[#0c152a]">{d}</option>;
                  })}
                </select>
              </div>

              <div>
                <select
                  value={month}
                  onChange={e => handleDateChange(day, e.target.value, year)}
                  className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-3 py-2.5 font-medium text-white focus:border-blue-500 focus:outline-none"
                >
                  {['01','02','03','04','05','06','07','08','09','10','11','12'].map(m => (
                    <option key={m} value={m} className="bg-[#0c152a]">Bulan {m}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={year}
                  onChange={e => handleDateChange(day, month, e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-3 py-2.5 font-medium text-white focus:border-blue-500 focus:outline-none"
                >
                  {['2024','2025','2026','2027'].map(y => (
                    <option key={y} value={y} className="bg-[#0c152a]">{y}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-5 py-3 text-xs font-semibold text-slate-300 hover:bg-white/5 transition-all"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1d4ed8] px-6 py-3 text-xs font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-[#1e40af] hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              {initial ? 'Simpan Perubahan' : 'Catat Transaksi'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
