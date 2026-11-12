import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Trash2, CreditCard, ShieldCheck, Pencil, Wallet as WalletIcon, Sparkles, Building, Coins, X } from 'lucide-react';
import { money } from '../utils/helpers';
import { walletService } from '../services/walletService';

export default function Wallets({ data, setData }) {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', balance: '' });
  const [editingWalletId, setEditingWalletId] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSaveWallet = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingWalletId) {
        const updatedWallets = data.wallets.map(w => w.id === editingWalletId ? {
          ...w,
          name: form.name,
          balance: Number(form.balance) || 0
        } : w);
        await walletService.saveAll(updatedWallets);
        setData(d => ({ ...d, wallets: updatedWallets }));
      } else {
        const newW = await walletService.create(form);
        const updatedWallets = [...data.wallets, newW];
        setData(d => ({ ...d, wallets: updatedWallets }));
      }
      setForm({ name: '', balance: '' });
      setEditingWalletId(null);
      setShowModal(false);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEdit = (w) => {
    setEditingWalletId(w.id);
    setForm({ name: w.name, balance: w.balance });
    setShowModal(true);
  };

  const handleDeleteWallet = async (id) => {
    if (data.wallets.length <= 1) {
      alert('Minimal harus ada 1 dompet aktif!');
      return;
    }
    if (window.confirm('Hapus dompet ini?')) {
      await walletService.delete(id);
      const updatedWallets = data.wallets.filter(w => w.id !== id);
      setData(d => ({ ...d, wallets: updatedWallets }));
    }
  };

  // Hitung total saldo akumulasi
  const totalBalanceAllWallets = data.wallets.reduce((s, w) => {
    const wInc = (data.transactions || []).filter(t => t.wallet === w.name && t.type === 'income').reduce((a, b) => a + b.amount, 0);
    const wExp = (data.transactions || []).filter(t => t.wallet === w.name && t.type === 'expense').reduce((a, b) => a + b.amount, 0);
    return s + Number(w.balance || 0) + wInc - wExp;
  }, 0);

  const [activeCard, setActiveCard] = useState(0);

  // Auto transition kartu aktif setiap 5 detik (sama persis dengan Dashboard & Transaksi)
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveCard((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const metricCards = [
    {
      id: 'total_balance',
      label: 'Total Saldo Semua Dompet',
      detail: 'Saldo kas aktif siap digunakan',
      value: money(totalBalanceAllWallets),
      icon: WalletIcon,
      insight: `Saldo gabungan dari seluruh rekening & dompet Anda saat ini berjumlah ${money(totalBalanceAllWallets)}.`,
    },
    {
      id: 'connected_accounts',
      label: 'Dompet Terhubung',
      detail: 'Bank, E-Wallet & Kas Tunai',
      value: `${data.wallets.length} Akun`,
      icon: Building,
      insight: `Tersambung dengan ${data.wallets.length} pos rekening finansial yang tersinkronisasi otomatis.`,
    },
    {
      id: 'integration_status',
      label: 'Status Integrasi',
      detail: 'Sinkron dengan setiap transaksi',
      value: 'Real-Time',
      icon: ShieldCheck,
      insight: 'Setiap transaksi pemasukan dan pengeluaran langsung menyesuaikan saldo dompet terkait secara real-time.',
    },
  ];

  const cardGradients = [
    'radial-gradient(circle at 75% 25%, #38bdf8 0%, #2563eb 55%, #1d36b8 100%)',
    'radial-gradient(circle at 75% 25%, #60a5fa 0%, #1e40af 55%, #0f172a 100%)',
    'radial-gradient(circle at 75% 25%, #818cf8 0%, #4338ca 55%, #1e1b4b 100%)',
    'radial-gradient(circle at 75% 25%, #2dd4bf 0%, #0d9488 55%, #115e59 100%)',
  ];

  const getWalletLogo = (walletName = '') => {
    const name = (walletName || '').toLowerCase();
    if (name.includes('bca')) return '/logos/bca.png';
    if (name.includes('mandiri')) return '/logos/mandiri.png';
    if (name.includes('ovo') && !name.includes('gopay')) return '/logos/ovo.png';
    if (name.includes('gopay') && !name.includes('ovo')) return '/logos/gopay.png';
    if (name.includes('ovo')) return '/logos/ovo.png';
    if (name.includes('gopay')) return '/logos/gopay.png';
    return null;
  };

  return (
    <div className="space-y-6 transition-all duration-500 ease-out">
      {/* 🌟 Signature Hero Banner: Blue Mesh Gradient ala Login Page */}
      <div
        className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 lg:p-10 text-white shadow-2xl transition-all duration-500 hover:shadow-blue-900/30"
        style={{
          background:
            'radial-gradient(circle at 65% 45%, #4facfe 0%, #2563eb 45%, #1d36b8 80%, #15258c 100%)',
        }}
      >
        {/* Subtle decorative light glow with pulse animation */}
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-900/40 blur-3xl animate-pulse"
          style={{ animationDuration: '6s' }}
        />
        <div
          className="pointer-events-none absolute top-1/3 -right-16 h-72 w-72 rounded-full bg-sky-300/30 blur-3xl animate-pulse"
          style={{ animationDuration: '8s' }}
        />

        {/* Top Header Bar inside Hero */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md border border-white/20 transition-all hover:bg-white/25 shadow-sm">
            <span>Rekening & Saldo Kas Aktif</span>
            <Sparkles size={13} className="text-amber-300 animate-spin" style={{ animationDuration: '10s' }} />
          </div>

          <button
            onClick={() => { setEditingWalletId(null); setForm({ name: '', balance: '' }); setShowModal(true); }}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#1d36b8] shadow-lg shadow-black/15 transition-all duration-300 hover:bg-blue-50 hover:scale-105 active:scale-95"
          >
            <Plus size={15} />
            <span>Tambah Dompet Baru</span>
          </button>
        </div>

        {/* Hero Title & Dynamic Insight */}
        <div className="relative z-10 mt-6 max-w-xl">
          <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-tight text-white leading-tight transition-transform duration-300">
            Manajemen Dompet & Kas
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-blue-100/90 leading-relaxed min-h-[38px] transition-all duration-500 ease-in-out">
            {metricCards[activeCard].insight}
          </p>
        </div>

        {/* 3 Metric Cards: Gaya & Efek Transisi Sama Persis dengan Dashboard */}
        <div className="relative z-10 mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {metricCards.map((card, idx) => {
            const isActive = activeCard === idx;
            const CardIcon = card.icon;

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveCard(idx)}
                className={`flex flex-col justify-between rounded-2xl p-5 text-left min-h-[145px] transition-all duration-500 ease-out cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-2xl -translate-y-2 scale-[1.03] ring-2 ring-white/60'
                    : 'bg-white/15 text-white backdrop-blur-md border border-white/20 hover:bg-white/25 hover:-translate-y-0.5 hover:shadow-xl'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider transition-colors duration-300 ${
                      isActive ? 'text-slate-500' : 'text-blue-100/90'
                    }`}
                  >
                    {card.label}
                  </span>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-all duration-500 ${
                      isActive
                        ? 'bg-[#1e40af] text-white scale-110'
                        : 'bg-white/20 text-white'
                    }`}
                  >
                    <CardIcon size={16} />
                  </div>
                </div>

                <div className="mt-4">
                  <p
                    className={`text-xl sm:text-2xl font-bold tracking-tight transition-colors duration-300 ${
                      isActive ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    {card.value}
                  </p>
                  <p
                    className={`mt-1 text-[11px] font-medium transition-colors duration-300 ${
                      isActive ? 'text-slate-500' : 'text-blue-100/80'
                    }`}
                  >
                    {card.detail}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid Kartu Dompet Berdesain ala Kartu Keuangan */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {data.wallets.map((w, idx) => {
          const walletIncome = (data.transactions || [])
            .filter(t => t.wallet === w.name && t.type === 'income')
            .reduce((s, t) => s + t.amount, 0);

          const walletExpense = (data.transactions || [])
            .filter(t => t.wallet === w.name && t.type === 'expense')
            .reduce((s, t) => s + t.amount, 0);

          const currentBalance = Number(w.balance || 0) + walletIncome - walletExpense;
          const walletLogo = getWalletLogo(w.name);
          const isCash = (w.name || '').toLowerCase().includes('tunai') || (w.name || '').toLowerCase().includes('cash');

          return (
            <div
              key={w.id || w.name}
              className="group relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 text-white shadow-xl transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl min-h-[220px]"
              style={{
                background: cardGradients[idx % cardGradients.length],
              }}
            >
              {/* Subtle light glow inside card */}
              <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl transition-all group-hover:scale-125" />

              {/* Top Row: Card Title & Actions */}
              <div className="relative z-10 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 items-center justify-center rounded-2xl shadow-md shrink-0 transition-transform duration-300 group-hover:scale-105 overflow-hidden ${
                      walletLogo
                        ? 'w-12 bg-white p-1.5 border border-white/60'
                        : 'w-11 bg-white/20 backdrop-blur-md border border-white/30'
                    }`}
                  >
                    {walletLogo ? (
                      <img
                        src={walletLogo}
                        alt={w.name}
                        className="h-full w-full object-contain"
                        loading="lazy"
                      />
                    ) : isCash ? (
                      <Coins size={20} className="text-amber-200" />
                    ) : (
                      <CreditCard size={20} className="text-white" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-bold tracking-tight text-white drop-shadow-sm">
                      {w.name}
                    </h3>
                    <p className="text-[10px] text-blue-100 flex items-center gap-1 mt-0.5 font-medium">
                      <ShieldCheck size={12} className="text-emerald-300" /> Terhubung Real-Time
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 bg-black/20 backdrop-blur-md rounded-xl p-1 border border-white/15">
                  <button
                    onClick={() => handleOpenEdit(w)}
                    title="Edit Dompet"
                    className="rounded-lg p-1.5 text-white/80 hover:bg-white/20 hover:text-white transition-all cursor-pointer"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => handleDeleteWallet(w.id)}
                    title="Hapus Dompet"
                    className="rounded-lg p-1.5 text-white/80 hover:bg-rose-500/30 hover:text-rose-200 transition-all cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Middle Chip Visual */}
              <div className="relative z-10 my-4 flex items-center justify-between">
                <div className="h-7 w-10 rounded-md bg-amber-400/80 border border-amber-300/40 shadow-inner flex items-center justify-center">
                  <div className="h-4 w-6 border border-amber-600/50 rounded-sm" />
                </div>
                <span className="text-[11px] font-medium tracking-widest text-white/70">•••• •••• {w.id || '102'}</span>
              </div>

              {/* Bottom Row: Saldo & Mutasi */}
              <div className="relative z-10 pt-3 border-t border-white/20 flex items-end justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-blue-100/90">
                    Saldo Aktif
                  </span>
                  <p className="text-2xl font-bold tracking-tight text-white drop-shadow-sm">
                    {money(currentBalance)}
                  </p>
                </div>
                <div className="text-right text-[10px] text-white/80">
                  <span className="block text-emerald-200 font-medium">In: +{money(walletIncome)}</span>
                  <span className="block text-rose-200 font-medium">Out: -{money(walletExpense)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Tambah/Edit Dompet */}
      {showModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md transition-all duration-300"
          onMouseDown={e => e.target === e.currentTarget && !loading && setShowModal(false)}
        >
          <form
            onSubmit={handleSaveWallet}
            className="modal-enter w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-white/10 bg-[#0c152a] shadow-2xl transition-all duration-300"
          >
            {/* Header with Blue Gradient matching TransactionForm */}
            <div
              className="relative p-6 text-white"
              style={{
                background: 'radial-gradient(circle at 75% 30%, #2563eb 0%, #1d4ed8 50%, #15258c 100%)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md border border-white/30">
                    <WalletIcon size={16} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight">
                      {editingWalletId ? 'Edit Rincian Dompet' : 'Tambah Dompet / Rekening Baru'}
                    </h2>
                    <p className="text-xs text-blue-100/80">
                      Atur nama rekening bank, e-wallet, atau pos saldo kas Anda.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-full p-2 text-white/80 hover:bg-white/20 hover:text-white transition-all cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Tipe / Kategori Dompet Preset Pills */}
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-black/25 p-1.5 backdrop-blur-md border border-white/15">
                {[
                  { label: 'Bank', icon: Building, defaultName: 'Bank BCA' },
                  { label: 'E-Wallet', icon: CreditCard, defaultName: 'GoPay / OVO' },
                  { label: 'Tunai', icon: Coins, defaultName: 'Uang Tunai (Cash)' },
                ].map((type) => (
                  <button
                    key={type.label}
                    type="button"
                    onClick={() => {
                      setForm(f => ({ ...f, name: type.defaultName }));
                    }}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-white/80 hover:text-white hover:bg-white/15 active:scale-95 transition-all duration-200 cursor-pointer"
                  >
                    <type.icon size={13} className="text-blue-200" />
                    <span>{type.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Form Body */}
            <div className="p-6 space-y-4 text-xs">
              {/* Saldo Awal (Rp) */}
              <div>
                <label className="mb-1.5 block font-semibold text-slate-300">
                  Saldo Awal Dompet (Rp)
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    min="0"
                    value={form.balance}
                    onChange={e => setForm({ ...form, balance: e.target.value })}
                    required
                    placeholder="0"
                    className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-11 pr-4 py-3 font-semibold text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Nama Dompet */}
              <div>
                <label className="mb-1.5 block font-semibold text-slate-300">
                  Nama Dompet / Bank / Rekening
                </label>
                <div className="relative flex items-center">
                  <Building size={16} className="absolute left-4 text-slate-500" />
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    required
                    placeholder="Contoh: BCA Utama / Mandiri / GoPay"
                    className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-11 pr-4 py-3 font-medium text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 transition-all"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-white/10 px-5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-[#1d4ed8] px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-[#1e40af] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Menyimpan...' : (editingWalletId ? 'Perbarui Dompet' : 'Simpan Dompet')}
                </button>
              </div>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}
