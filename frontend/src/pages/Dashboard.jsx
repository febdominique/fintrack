import React, { useMemo, useState, useEffect } from 'react';
import { ArrowDownLeft, ArrowUpRight, Activity, ChartNoAxesCombined, PieChart as PieChartIcon, Wallet, Sparkles, Plus } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Pie, PieChart as RechartsPieChart, Cell } from 'recharts';
import { today } from '../utils/constants';
import { money } from '../utils/helpers';
import TransactionTable from '../components/TransactionTable';

const chartColors = ['#38bdf8', '#3b82f6', '#818cf8', '#a855f7', '#06b6d4', '#f59e0b', '#ec4899'];

export default function Dashboard({ data, totals, onAdd, setActive }) {
  const [activeCard, setActiveCard] = useState(0);

  // 1. Grafik bulanan dengan parsing string "YYYY-MM-DD"
  const monthly = useMemo(() => { 
    const labels = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des']; 
    
    return labels.map((label, i) => {
      const targetMonthNum = i + 1;

      return {
        month: label,
        income: data.transactions.filter(t => {
          if (!t.date || typeof t.date !== 'string') return false;
          const parts = t.date.split('-');
          if (parts.length < 2) return false;
          return parseInt(parts[1], 10) === targetMonthNum && t.type === 'income';
        }).reduce((s, t) => s + t.amount, 0),

        expense: data.transactions.filter(t => {
          if (!t.date || typeof t.date !== 'string') return false;
          const parts = t.date.split('-');
          if (parts.length < 2) return false;
          return parseInt(parts[1], 10) === targetMonthNum && t.type === 'expense';
        }).reduce((s, t) => s + t.amount, 0)
      };
    }); 
  }, [data.transactions]);

  const expenses = data.transactions.filter(t => t.type === 'expense'); 
  const byCategory = Object.entries(expenses.reduce((a, t) => (a[t.category] = (a[t.category] || 0) + t.amount, a), {})).map(([name, value]) => ({ name, value }));

  // 2. Total keseluruhan
  const totalIncomeAll = data.transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpenseAll = data.transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const initialWalletsBalance = data.wallets.reduce((s, w) => s + Number(w.balance || 0), 0);
  
  const currentBalance = initialWalletsBalance + totalIncomeAll - totalExpenseAll;

  // 3. Deteksi bulan aktif
  const activeMonthPrefix = useMemo(() => {
    if (data.transactions.length > 0) {
      const sorted = [...data.transactions].sort((a, b) => b.date.localeCompare(a.date));
      return sorted[0].date.slice(0, 7);
    }
    return today.slice(0, 7);
  }, [data.transactions]);

  const incomeThisMonth = data.transactions
    .filter(t => t.date && t.date.startsWith(activeMonthPrefix) && t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);

  const expenseThisMonth = data.transactions
    .filter(t => t.date && t.date.startsWith(activeMonthPrefix) && t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);

  const netCashFlowThisMonth = incomeThisMonth - expenseThisMonth;
  const dateFormatted = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  const metricCards = [
    {
      id: 'balance',
      label: 'Total Saldo Kas',
      detail: 'Akumulasi seluruh dompet & kas bersih',
      value: money(currentBalance),
      icon: Wallet,
      tone: 'blue',
      insight: 'Saldo kas gabungan dari semua rekening & dompet Anda siap digunakan.',
      targetPage: 'Dompet',
    },
    {
      id: 'income',
      label: 'Pemasukan Bulan Ini',
      detail: `Periode aktif: ${activeMonthPrefix}`,
      value: money(incomeThisMonth),
      icon: ArrowDownLeft,
      tone: 'emerald',
      insight: `Total pemasukan yang berhasil dicatat pada periode ${activeMonthPrefix}.`,
      targetPage: 'Transaksi',
    },
    {
      id: 'expense',
      label: 'Pengeluaran Bulan Ini',
      detail: `Sisa arus kas: ${money(netCashFlowThisMonth)}`,
      value: money(expenseThisMonth),
      icon: ArrowUpRight,
      tone: 'amber',
      insight: `Sisa arus kas bersih (pemasukan - pengeluaran): ${money(netCashFlowThisMonth)}.`,
      targetPage: 'Laporan',
    },
  ];

  // Auto transition kartu aktif setiap 5 detik
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveCard((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-6 transition-all duration-500 ease-out">
      {/* 🌟 Hero Banner: Blue Mesh Gradient ala Login Page */}
      <div
        className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 lg:p-10 text-white shadow-2xl transition-all duration-500 hover:shadow-blue-900/30"
        style={{
          background:
            'radial-gradient(circle at 65% 45%, #4facfe 0%, #2563eb 45%, #1d36b8 80%, #15258c 100%)',
        }}
      >
        {/* Subtle decorative light glow with gentle pulse */}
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
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md border border-white/20 transition-all duration-300 hover:bg-white/25 hover:scale-[1.02] shadow-sm cursor-default">
            <span>{dateFormatted}</span>
            <Sparkles size={13} className="text-amber-300 animate-spin" style={{ animationDuration: '10s' }} />
          </div>

          <button
            onClick={onAdd}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#1d36b8] shadow-lg shadow-black/15 transition-all duration-300 hover:bg-blue-50 hover:scale-105 hover:shadow-xl active:scale-95"
          >
            <Plus size={15} />
            <span>Tambah Transaksi</span>
          </button>
        </div>

        {/* Hero Title & Dynamic Insight */}
        <div className="relative z-10 mt-6 max-w-xl">
          <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-tight text-white leading-tight transition-transform duration-300">
            Start your Journey
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-blue-100/90 leading-relaxed min-h-[38px] transition-all duration-500 ease-in-out">
            {metricCards[activeCard].insight}
          </p>
        </div>

        {/* 3 Metric Cards: Gaya Kartu Step Login Page dengan Transisi Halus */}
        <div className="relative z-10 mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {metricCards.map((card, idx) => {
            const isActive = activeCard === idx;
            const CardIcon = card.icon;

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  if (isActive) {
                    setActive(card.targetPage);
                  } else {
                    setActiveCard(idx);
                  }
                }}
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
                    className={`flex h-7 w-7 items-center justify-center rounded-full transition-all duration-300 ${
                      isActive
                        ? 'bg-[#1e40af] text-white shadow-md scale-110'
                        : 'bg-white/20 text-white'
                    }`}
                  >
                    <CardIcon size={14} />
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
                  <div className="mt-1 flex items-center justify-between text-[11px]">
                    <span
                      className={`transition-colors duration-300 ${
                        isActive ? 'text-slate-500 font-medium' : 'text-blue-100/80'
                      }`}
                    >
                      {card.detail}
                    </span>
                    <span
                      className={`font-bold transition-all ${
                        isActive ? 'text-blue-600 underline' : 'text-blue-200/60 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      Ke {card.targetPage} →
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 📊 Grid Grafik: Nuansa Frosted Deep Blue dengan Transisi Hover */}
      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <section className="group rounded-2xl border border-white/[0.08] bg-[#0c152a]/80 p-5 backdrop-blur-xl shadow-xl shadow-black/20 transition-all duration-500 hover:border-blue-500/30 hover:shadow-2xl hover:shadow-blue-950/40 hover:-translate-y-0.5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-sm font-bold text-white transition-colors group-hover:text-blue-300">
                Arus kas tahun ini
              </h2>
              <p className="mt-1 text-xs text-slate-400">Total pemasukan dan pengeluaran per bulan</p>
            </div>
            <ChartNoAxesCombined className="text-blue-400 transition-transform duration-300 group-hover:scale-110" size={18}/>
          </div>
          <div className="mt-5 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly} margin={{top:8,right:8,left:-18,bottom:0}}>
                <defs>
                  <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35}/>
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#818cf8" stopOpacity={0.25}/>
                    <stop offset="100%" stopColor="#818cf8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 5" vertical={false}/>
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill:'#8290a0',fontSize:10}}/>
                <YAxis dataKey="income" axisLine={false} tickLine={false} tick={{fill:'#8290a0',fontSize:10}} tickFormatter={v=>v===0?'0':`${Math.round(v/1000000)}jt`}/>
                <Tooltip
                  contentStyle={{
                    background: '#0b1329',
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                    borderRadius: 12,
                    color: '#f8fafc',
                    fontSize: 11,
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
                  }}
                  formatter={v=>money(v)}
                />
                <Area dataKey="income" name="Pemasukan" stroke="#38bdf8" fill="url(#incGrad)" strokeWidth={2.5}/>
                <Area dataKey="expense" name="Pengeluaran" stroke="#818cf8" fill="url(#expGrad)" strokeWidth={2}/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="group rounded-2xl border border-white/[0.08] bg-[#0c152a]/80 p-5 backdrop-blur-xl shadow-xl shadow-black/20 transition-all duration-500 hover:border-blue-500/30 hover:shadow-2xl hover:shadow-blue-950/40 hover:-translate-y-0.5">
          <div>
            <h2 className="text-sm font-bold text-white transition-colors group-hover:text-blue-300">
              Komposisi pengeluaran
            </h2>
            <p className="mt-1 text-xs text-slate-400">Berdasarkan kategori keseluruhan</p>
          </div>
          {byCategory.length ? (
            <>
              <div className="relative mx-auto mt-3 h-[190px] max-w-[230px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={58} outerRadius={83} paddingAngle={3} stroke="none">
                      {byCategory.map((x, i) => <Cell key={x.name} fill={chartColors[i % chartColors.length]}/>)}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: '#0b1329',
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                        borderRadius: 12,
                        color: '#f8fafc',
                        fontSize: 11
                      }}
                      formatter={v => money(v)}
                    />
                  </RechartsPieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10px] text-slate-400">Total keluar</span>
                  <strong className="mt-1 text-sm text-white">{money(totalExpenseAll)}</strong>
                </div>
              </div>
              <div className="space-y-2 mt-3">
                {byCategory.map((x, i) => (
                  <div key={x.name} className="flex items-center justify-between text-xs transition-colors hover:text-white">
                    <span className="flex items-center gap-2 text-slate-300">
                      <i className="h-2 w-2 rounded-full" style={{background: chartColors[i % chartColors.length]}}/>
                      {x.name}
                    </span>
                    <b className="font-medium text-slate-200">{money(x.value)}</b>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex h-[230px] flex-col items-center justify-center text-center">
              <PieChartIcon size={25} className="text-slate-600"/>
              <p className="mt-3 text-xs text-slate-400">Belum ada pengeluaran tercatat</p>
            </div>
          )}
        </section>
      </div>

      {/* 🧾 Tabel Transaksi Terbaru dengan Efek Transisi Baris */}
      <section className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0c152a]/80 backdrop-blur-xl shadow-xl shadow-black/20 transition-all duration-500 hover:border-blue-500/30 hover:shadow-2xl hover:shadow-blue-950/40">
        <div className="flex items-center justify-between border-b border-white/[.06] px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-white transition-colors group-hover:text-blue-300">
              Transaksi terbaru
            </h2>
            <p className="mt-1 text-[11px] text-slate-400">Aktivitas keuangan terakhir</p>
          </div>
          <button
            onClick={() => setActive('Transaksi')}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-all duration-200 hover:translate-x-1"
          >
            Lihat semua →
          </button>
        </div>
        <TransactionTable transactions={[...data.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)} compact/>
      </section>
    </div>
  );
}
