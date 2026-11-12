import React, { useState, useEffect, useRef } from 'react';
import Login from "./pages/Login";
import Sidebar from "./components/Sidebar";
import AppPage from "./pages/AppPage";
import TransactionForm from "./components/TransactionForm";
import { authService } from "./services/authService";
import { stateService } from "./services/stateService";
import { TOKEN_KEY } from "./services/api";
import { Menu, Plus, Loader2, CloudOff, Cloud } from 'lucide-react';

const emptyData = { wallets: [], transactions: [], budgets: [], goals: [] };

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('fintrack_user');
    return saved && localStorage.getItem(TOKEN_KEY) ? JSON.parse(saved) : null;
  });
  const [active, setActive] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Data dimuat dari API Laravel (GET /api/state) dan disimpan otomatis (PUT /api/state)
  const [data, setData] = useState(emptyData);
  const [stateVersion, setStateVersion] = useState(1);
  const [loadingData, setLoadingData] = useState(false);
  const [syncStatus, setSyncStatus] = useState('idle'); // idle | saving | saved | error | conflict
  const [conflictModal, setConflictModal] = useState(null); // { serverState, currentVersion, message } | null
  const [serverErrorNotice, setServerErrorNotice] = useState(null);
  const lastSynced = useRef(null);
  const isSavingRef = useRef(false);
  
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  // Token kedaluwarsa -> kembali ke halaman login
  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener('fintrack:unauthorized', onUnauthorized);
    return () => window.removeEventListener('fintrack:unauthorized', onUnauthorized);
  }, []);

  // Muat data milik user setelah login
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoadingData(true);
    stateService.load()
      .then((serverData) => {
        if (cancelled) return;
        setStateVersion(serverData.state_version || 1);
        lastSynced.current = JSON.stringify(serverData);
        setData(serverData);
        setSyncStatus('saved');
      })
      .catch(() => !cancelled && setSyncStatus('error'))
      .finally(() => !cancelled && setLoadingData(false));
    return () => { cancelled = true; };
  }, [user?.id]);

  // Simpan otomatis ke server (debounce 700ms) setiap ada perubahan
  useEffect(() => {
    if (!user || loadingData || lastSynced.current === null || conflictModal) return;
    const snapshot = JSON.stringify(data);
    if (snapshot === lastSynced.current) return;
    setSyncStatus('saving');
    const timer = setTimeout(async () => {
      // Cegah race-condition dari request sinkronisasi ganda bersamaan
      if (isSavingRef.current) return;
      isSavingRef.current = true;
      try {
        const payloadSnapshot = JSON.stringify(data);
        const res = await stateService.save(data, stateVersion);
        if (res.state_version) setStateVersion(res.state_version);
        lastSynced.current = payloadSnapshot;
        setSyncStatus('saved');
      } catch (err) {
        if (err.response?.status === 409) {
          setSyncStatus('conflict');
          const serverState = err.response.data?.state;
          const currentVer = err.response.data?.current_version;
          // Set stateVersion ke current_version untuk menghindari loop 409 berulang
          if (currentVer) setStateVersion(currentVer);
          // Tampilkan modal resolusi konflik tanpa langsung menimpa state lokal pengguna
          setConflictModal({
            serverState,
            currentVersion: currentVer,
            message: err.response.data?.message || 'Data telah diperbarui di perangkat atau sesi lain.',
          });
        } else {
          setSyncStatus('error');
        }
      } finally {
        isSavingRef.current = false;
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [data, user, loadingData, stateVersion, conflictModal]);

  const handleLoadServerData = () => {
    if (!conflictModal) return;
    if (conflictModal.serverState) {
      setData(conflictModal.serverState);
      lastSynced.current = JSON.stringify(conflictModal.serverState);
    }
    if (conflictModal.currentVersion) {
      setStateVersion(conflictModal.currentVersion);
    }
    setConflictModal(null);
    setSyncStatus('saved');
  };

  const handleForceOverwrite = async () => {
    if (!conflictModal) return;
    const targetVer = conflictModal.currentVersion || stateVersion;
    setConflictModal(null);
    setSyncStatus('saving');
    try {
      const res = await stateService.save(data, targetVer);
      if (res.state_version) setStateVersion(res.state_version);
      lastSynced.current = JSON.stringify(data);
      setSyncStatus('saved');
      setServerErrorNotice(null);
    } catch (err) {
      if (err.response?.status === 409) {
        setSyncStatus('conflict');
        const serverState = err.response.data?.state;
        const currentVer = err.response.data?.current_version;
        if (currentVer) setStateVersion(currentVer);
        // Buka kembali modal konflik jika terjadi 409 ulang saat force-overwrite
        setConflictModal({
          serverState,
          currentVersion: currentVer,
          message: err.response.data?.message || 'Data di server kembali diperbarui oleh sesi lain saat proses penyimpanan.',
        });
      } else {
        setSyncStatus('error');
        // Tampilkan pesan error dari server (termasuk validasi 422 atau error lainnya)
        const errorData = err.response?.data;
        let errMsg = 'Gagal menyimpan data ke server.';
        if (errorData?.errors) {
          const firstErrKey = Object.keys(errorData.errors)[0];
          errMsg = errorData.errors[firstErrKey]?.[0] || errorData.message || errMsg;
        } else if (errorData?.message) {
          errMsg = errorData.message;
        }
        setServerErrorNotice(errMsg);
      }
    }
  };

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = async () => {
    await authService.logout();
    lastSynced.current = null;
    setData(emptyData);
    setUser(null);
  };

  // LOGIKA SIMPAN YANG SUDAH DIPERBAIKI (Data lama tidak akan tertimpa)
  const handleSaveTransaction = (formData) => {
    const transactionWithId = {
      ...formData,
      id: formData.id || Date.now().toString()
    };

    setData(prevData => {
      let updatedTransactions;
      if (editingTransaction) {
        updatedTransactions = (prevData.transactions || []).map(t => 
          t.id === transactionWithId.id ? transactionWithId : t
        );
      } else {
        // Gabungkan transaksi baru di urutan teratas, diikuti data yang sudah ada
        updatedTransactions = [transactionWithId, ...(prevData.transactions || [])];
      }

      return {
        ...prevData,
        transactions: updatedTransactions
      };
    });

    setShowForm(false);
    setEditingTransaction(null);
  };

  // LOGIKA HAPUS YANG SUDAH DIPERBAIKI
  const handleDeleteTransaction = (id) => {
    if (window.confirm('Apakah kamu yakin ingin menghapus transaksi ini?')) {
      setData(prev => ({
        ...prev,
        transactions: (prev.transactions || []).filter(t => t.id !== id)
      }));
    }
  };

  const handleEditTransaction = (transaction) => {
    setEditingTransaction(transaction);
    setShowForm(true);
  };

  const totals = React.useMemo(() => {
    const income = (data.transactions || []).filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const expense = (data.transactions || []).filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    const balance = (data.wallets || []).reduce((s, w) => s + Number(w.balance || 0), 0) + income - expense;
    return { income, expense, balance };
  }, [data.transactions, data.wallets]);

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="flex min-h-screen bg-[#070e17] text-slate-100 selection:bg-blue-600 selection:text-white print:bg-white print:text-slate-900 print:min-h-0 print:h-auto">
      <Sidebar 
        active={active} 
        setActive={setActive} 
        open={sidebarOpen} 
        close={() => setSidebarOpen(false)} 
        onLogout={handleLogout}
        user={user}
      />

      <div className="flex flex-1 flex-col min-w-0 print:bg-white print:min-h-0 print:h-auto">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[.06] bg-[#070e17]/80 px-4 sm:px-8 backdrop-blur-xl print:hidden">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 lg:hidden">
              <Menu size={20}/>
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <button
                onClick={() => setActive('Dashboard')}
                className="font-bold tracking-tight text-white hover:text-blue-400 transition-colors cursor-pointer"
              >
                FinTrack
              </button>
              <span>/</span>
              <span className="font-bold text-blue-400">{active}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                syncStatus === 'error' ? 'text-rose-400' : 'text-slate-400'
              }`}
              title="Status sinkronisasi data ke server"
            >
              {syncStatus === 'saving' && <><Loader2 size={13} className="animate-spin" /> Menyimpan...</>}
              {syncStatus === 'saved' && <><Cloud size={13} /> Tersimpan</>}
              {syncStatus === 'error' && <><CloudOff size={13} /> Gagal sinkron</>}
            </span>
            <button
              onClick={() => { setEditingTransaction(null); setShowForm(true); }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d4ed8] px-3.5 py-1.5 text-xs font-bold text-white shadow-md shadow-blue-600/25 hover:bg-[#1e40af] hover:scale-105 active:scale-95 transition-all"
            >
              <Plus size={14} />
              <span className="hidden sm:inline">Catat Transaksi</span>
            </button>

            <div className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/5 pl-1 pr-3 py-1 text-xs text-slate-300">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-[10px] font-extrabold text-white">
                {user?.name ? user.name.slice(0, 2).toUpperCase() : 'FT'}
              </div>
              <span className="font-semibold hidden md:inline">{user?.name || 'User FinTrack'}</span>
            </div>
          </div>
        </header>

        {serverErrorNotice && (
          <div className="mx-4 mt-3 flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300 sm:mx-8 animate-in fade-in">
            <div className="flex items-center gap-2">
              <CloudOff size={15} className="shrink-0 text-rose-400" />
              <span>{serverErrorNotice}</span>
            </div>
            <button
              onClick={() => setServerErrorNotice(null)}
              className="ml-3 font-bold text-rose-400 hover:text-rose-200 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        <main key={active} className="page-enter flex-1 px-4 py-6 sm:px-8 print:p-0 print:m-0">
          {loadingData ? (
            <div className="flex h-[60vh] items-center justify-center gap-2 text-sm text-slate-400">
              <Loader2 size={18} className="animate-spin" /> Memuat data dari server...
            </div>
          ) : (
          <AppPage 
            active={active} 
            data={data}
            setData={setData}
            totals={totals} 
            onAdd={() => { setEditingTransaction(null); setShowForm(true); }}
            onEdit={handleEditTransaction}
            onDelete={handleDeleteTransaction}
            setActive={setActive}
            user={user}
            setUser={setUser}
          />
          )}
        </main>
      </div>

      {showForm && (
        <TransactionForm 
          initial={editingTransaction}
          wallets={data.wallets}
          onSave={handleSaveTransaction}
          onClose={() => { setShowForm(false); setEditingTransaction(null); }}
        />
      )}

      {conflictModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-amber-500/30 bg-[#0b1320] p-6 shadow-2xl shadow-amber-500/10">
            <div className="flex items-center gap-3 text-amber-400 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/20">
                <CloudOff size={20} />
              </div>
              <h3 className="text-base font-bold text-white">Konflik Versi Sinkronisasi</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mb-6">
              {conflictModal.message}
              <br /><br />
              Data di server telah berubah. Anda dapat memuat versi terbaru dari server atau menimpa server dengan perubahan lokal Anda.
            </p>
            <div className="flex flex-col-reverse sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleLoadServerData}
                className="flex-1 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/15 transition-all"
              >
                Muat Data Server
              </button>
              <button
                type="button"
                onClick={handleForceOverwrite}
                className="flex-1 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-all shadow-md shadow-amber-500/20"
              >
                Timpa dengan Data Saya
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}