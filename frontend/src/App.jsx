import React, { Suspense, lazy, startTransition, useState, useEffect, useRef, useCallback } from 'react';
import Sidebar from "./components/Sidebar";
import TransactionForm from "./components/TransactionForm";
import ConfirmDeleteModal from "./components/ConfirmDeleteModal";
import { authService } from "./services/authService";
import { stateService } from "./services/stateService";
import { apiErrorMessage } from "./services/api";
import { Menu, Loader2, CloudOff, RefreshCw, KeyRound } from 'lucide-react';
import { useI18n } from "./i18n/I18nContext";
import { syncMoneyConfigFromUser, normalizeEditableAmount, isTransferTx, readResetLinkParams, clearResetLinkParams } from "./utils/helpers";

const Login = lazy(() => import("./pages/Login"));
const AppPage = lazy(() => import("./pages/AppPage"));

const emptyData = { wallets: [], transactions: [], budgets: [], goals: [] };

const PAGE_TO_PATH = {
  Dashboard: '/',
  Transaksi: '/transaksi',
  Dompet: '/dompet',
  Anggaran: '/anggaran',
  'Target Tabungan': '/target-tabungan',
  Laporan: '/laporan',
  Pengaturan: '/pengaturan',
  Bantuan: '/bantuan',
};

const PATH_TO_PAGE = Object.fromEntries(
  Object.entries(PAGE_TO_PATH).map(([page, path]) => [path, page])
);

function resolvePageFromPath(pathname) {
  const normalized = String(pathname || '/').replace(/\/+$/, '') || '/';
  return PATH_TO_PAGE[normalized] || 'Dashboard';
}

export default function App() {
  const { appT, tr, translateNav } = useI18n();
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('fintrack_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      try {
        localStorage.removeItem('fintrack_user');
      } catch {}
      return null;
    }
  });
  const [active, setActiveState] = useState(() =>
    typeof window !== 'undefined' ? resolvePageFromPath(window.location.pathname) : 'Dashboard'
  );
  const setActive = useCallback((nextPage) => {
    const resolved = PAGE_TO_PATH[nextPage] ? nextPage : 'Dashboard';
    startTransition(() => {
      setActiveState(resolved);
    });
    try {
      const targetPath = PAGE_TO_PATH[resolved];
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ page: resolved }, '', targetPath);
      }
      if (window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    } catch {}
  }, []);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Data dimuat dari API Laravel (GET /api/state) dan diperbarui lewat CRUD granular / replace state
  const [data, setDataState] = useState(emptyData);
  const [stateVersion, setStateVersion] = useState(1);
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle'); // idle | saving | saved | error
  const [serverErrorNotice, setServerErrorNotice] = useState(null);
  const [pendingResetLink, setPendingResetLink] = useState(false);
  const latestDataRef = useRef(data);
  latestDataRef.current = data;
  const stateVersionRef = useRef(stateVersion);
  stateVersionRef.current = stateVersion;
  const userRef = useRef(user);
  userRef.current = user;
  const syncStatusRef = useRef(syncStatus);
  syncStatusRef.current = syncStatus;
  const lastCrossTabSyncRef = useRef(0);
  const syncInFlightRef = useRef(false);

  // Sinkronkan preferensi format mata uang & privasi ke formatter global sebelum child dirender
  syncMoneyConfigFromUser(user);
  
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [pendingDeleteTx, setPendingDeleteTx] = useState(null);
  const [deletingTx, setDeletingTx] = useState(false);
  const [deleteTxError, setDeleteTxError] = useState('');

  const syncPendingResetLink = useCallback(() => {
    if (!userRef.current) {
      setPendingResetLink(false);
      return;
    }
    const { token, email } = readResetLinkParams();
    setPendingResetLink(Boolean(token && email));
  }, []);

  // Bersihkan key localStorage legacy & deteksi tautan reset password
  useEffect(() => {
    ['fintrack_token', 'fintrack_wallets', 'fintrack_transactions', 'fintrack_help_tickets'].forEach((k) => {
      try { localStorage.removeItem(k); } catch {}
    });

    syncPendingResetLink();
    window.addEventListener('hashchange', syncPendingResetLink);

    return () => window.removeEventListener('hashchange', syncPendingResetLink);
  }, [syncPendingResetLink]);

  useEffect(() => {
    syncPendingResetLink();
  }, [user?.id, syncPendingResetLink]);

  const resetSessionState = useCallback(({ preserveUrl = false } = {}) => {
    latestDataRef.current = emptyData;
    setDataState(emptyData);
    setLoadError(null);
    if (preserveUrl) {
      setActiveState('Dashboard');
    } else {
      setActive('Dashboard');
    }
    setSidebarOpen(false);
    setShowForm(false);
    setEditingTransaction(null);
    setPendingDeleteTx(null);
    setDeletingTx(false);
    setDeleteTxError('');
    setSyncStatus('idle');
    stateVersionRef.current = 1;
    setStateVersion(1);
    setServerErrorNotice(null);
  }, [setActive]);

  // Token kedaluwarsa -> kembali ke halaman login
  useEffect(() => {
    const onUnauthorized = () => {
      resetSessionState();
      setUser(null);
    };
    window.addEventListener('fintrack:unauthorized', onUnauthorized);
    return () => window.removeEventListener('fintrack:unauthorized', onUnauthorized);
  }, [resetSessionState]);

  // Sinkronisasi sesi, privacy_mode & currency lintas tab melalui event storage
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== null && e.key !== 'fintrack_user') return;
      if (!e.newValue) {
        if (userRef.current) {
          resetSessionState();
          setUser(null);
        }
        return;
      }
      try {
        const nextUser = JSON.parse(e.newValue);
        if (!nextUser || typeof nextUser !== 'object') return;
        const prevUser = userRef.current;
        if (!prevUser || prevUser.id !== nextUser.id) {
          resetSessionState();
          setUser(nextUser);
        } else if (JSON.stringify(prevUser) !== JSON.stringify(nextUser)) {
          setUser(nextUser);
        }
      } catch {}
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [resetSessionState]);

  // Sinkronisasi profil & state server saat tab kembali aktif (visibilitychange / focus) dengan cooldown aman
  useEffect(() => {
    if (!user?.id) return undefined;
    const SYNC_COOLDOWN_MS = 5000;
    const syncFromServer = async () => {
      if (!userRef.current || syncInFlightRef.current || syncStatusRef.current === 'saving') return;
      const now = Date.now();
      if (now - lastCrossTabSyncRef.current < SYNC_COOLDOWN_MS) return;
      lastCrossTabSyncRef.current = now;
      syncInFlightRef.current = true;
      const expectedUserId = userRef.current.id;
      try {
        const [freshUser, serverData] = await Promise.all([
          authService.me().catch(() => null),
          stateService.load().catch(() => null),
        ]);
        if (userRef.current?.id !== expectedUserId) return;
        if (freshUser && JSON.stringify(freshUser) !== JSON.stringify(userRef.current)) {
          setUser(freshUser);
        }
        if (serverData) {
          const nextVersion = serverData.state_version || 1;
          if (nextVersion > stateVersionRef.current) {
            stateVersionRef.current = nextVersion;
            setStateVersion(nextVersion);
            latestDataRef.current = serverData;
            setDataState(serverData);
            setSyncStatus('saved');
            setServerErrorNotice(null);
          }
        }
      } finally {
        syncInFlightRef.current = false;
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') syncFromServer();
    };
    const onFocus = () => {
      syncFromServer();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onFocus);
    };
  }, [user?.id]);

  // Sinkronkan tombol Back/Forward browser dengan halaman aktif
  useEffect(() => {
    const onPopState = () => {
      setActiveState(resolvePageFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Tutup modal konfirmasi dengan Escape
  useEffect(() => {
    if (!pendingResetLink && !pendingDeleteTx) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (pendingDeleteTx && !deletingTx) {
        setPendingDeleteTx(null);
        setDeleteTxError('');
      }
      else if (pendingResetLink) handleDismissResetPasswordLink();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingResetLink, pendingDeleteTx, deletingTx]);

  // Reset posisi scroll ke atas setiap berpindah halaman
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [active]);

  const loadUserState = useCallback(async ({ background = false } = {}) => {
    const isBackground = background === true;
    const expectedUserId = userRef.current?.id;
    if (!isBackground) {
      setLoadingData(true);
      setLoadError(null);
    }
    try {
      const serverData = await stateService.load();
      const nextVersion = serverData.state_version || 1;
      if (isBackground && (userRef.current?.id !== expectedUserId || nextVersion < stateVersionRef.current)) {
        return;
      }
      stateVersionRef.current = nextVersion;
      setStateVersion(nextVersion);
      latestDataRef.current = serverData;
      setDataState(serverData);
      setSyncStatus('saved');
      setServerErrorNotice(null);
    } catch (err) {
      if (!isBackground) {
        setLoadError(apiErrorMessage(err, appT.api?.loadServerFailed || 'Gagal memuat data dari server. Periksa koneksi internet lalu coba lagi.'));
        setSyncStatus('idle');
      }
    } finally {
      if (!isBackground) {
        setLoadingData(false);
      }
    }
  }, [appT.api?.loadServerFailed]);

  // Pulihkan sesi dari cookie HttpOnly bila localStorage fintrack_user kosong
  useEffect(() => {
    if (user) return undefined;
    let cancelled = false;
    authService.me({ silent: true })
      .then((freshUser) => {
        if (!cancelled && freshUser) {
          setUser(freshUser);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Muat data milik user setelah login
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoadingData(true);
    setLoadError(null);
    stateService.load()
      .then((serverData) => {
        if (cancelled) return;
        const nextVersion = serverData.state_version || 1;
        stateVersionRef.current = nextVersion;
        setStateVersion(nextVersion);
        latestDataRef.current = serverData;
        setDataState(serverData);
        setSyncStatus('saved');
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(apiErrorMessage(err, appT.api?.loadServerFailed || 'Gagal memuat data dari server. Periksa koneksi internet lalu coba lagi.'));
        setSyncStatus('idle');
      })
      .finally(() => !cancelled && setLoadingData(false));
    authService.me()
      .then((freshUser) => {
        if (!cancelled && freshUser) {
          setUser(freshUser);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user?.id]);

  // Peringatkan pengguna sebelum menutup tab jika perubahan belum selesai tersimpan
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (syncStatus !== 'saving') return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [syncStatus]);

  const handleStateReplaced = (freshState) => {
    if (freshState?.state_version) {
      stateVersionRef.current = freshState.state_version;
      setStateVersion(freshState.state_version);
    }
    latestDataRef.current = freshState;
    setLoadError(null);
    setDataState(freshState);
    setSyncStatus('saved');
    setServerErrorNotice(null);
  };

  const commitGranularState = (updaterFn, newVersion = null) => {
    const prevVersion = stateVersionRef.current;
    const currentData = latestDataRef.current;
    const next = updaterFn(currentData);
    const syncedNext = newVersion ? { ...next, state_version: newVersion } : next;
    if (newVersion) {
      stateVersionRef.current = newVersion;
      setStateVersion(newVersion);
    }
    latestDataRef.current = syncedNext;
    setDataState(syncedNext);
    setSyncStatus('saved');
    setServerErrorNotice(null);
    if (newVersion && newVersion > prevVersion + 1) {
      loadUserState({ background: true });
    }
  };

  const runGranularAction = async (actionFn) => {
    setSyncStatus('saving');
    try {
      await actionFn();
    } catch (err) {
      setSyncStatus('error');
      setServerErrorNotice(apiErrorMessage(err, appT.api.saveServerFailed));
      throw err;
    }
  };

  const handleLogin = (userData) => {
    setActive('Dashboard');
    const { token, email } = readResetLinkParams();
    setPendingResetLink(Boolean(token && email));
    setUser(userData);
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      resetSessionState();
      setUser(null);
      return true;
    } catch (err) {
      setServerErrorNotice(
        apiErrorMessage(err, appT.api?.genericError || 'Gagal keluar dari sesi. Periksa koneksi Anda lalu coba lagi.')
      );
      return false;
    }
  };

  const handleAccountDeleted = () => {
    resetSessionState();
    setUser(null);
  };

  const handleProceedResetPasswordLink = async () => {
    try {
      await authService.logout();
      setPendingResetLink(false);
      resetSessionState({ preserveUrl: true });
      setUser(null);
    } catch (err) {
      setPendingResetLink(false);
      setServerErrorNotice(
        apiErrorMessage(err, appT.api?.genericError || 'Gagal keluar dari sesi. Periksa koneksi Anda lalu coba lagi.')
      );
    }
  };

  const handleDismissResetPasswordLink = () => {
    setPendingResetLink(false);
    clearResetLinkParams();
  };

  // Simpan/perbarui transaksi melalui endpoint CRUD granular
  const handleSaveTransaction = async (formData) => {
    const targetWallet = (data.wallets || []).find(
      (w) => String(w.name || '').trim().toLowerCase() === String(formData.wallet || '').trim().toLowerCase()
    );
    if (!targetWallet) {
      throw new Error(appT.api?.walletNotFound || 'Dompet yang dipilih tidak ditemukan. Pilih dompet yang tersedia.');
    }

    const payload = {
      title: String(formData.title || '').trim(),
      type: formData.type,
      category: formData.category,
      amount: normalizeEditableAmount(formData.amount, editingTransaction?.amount, user?.currency),
      date: formData.date,
      ...(targetWallet?.id && /^\d+$/.test(String(targetWallet.id))
        ? { wallet_id: Number(targetWallet.id) }
        : { wallet: targetWallet.name }),
    };

    const editingId = editingTransaction?.id ?? formData.id;

    try {
      let savedItem = null;
      let nextVersion = null;
      await runGranularAction(async () => {
        const res = editingTransaction
          ? await stateService.updateTransaction(editingId, payload)
          : await stateService.createTransaction(payload);
        savedItem = res.item;
        nextVersion = res.stateVersion;
      });
      const normalizedItem = { ...savedItem, id: String(savedItem.id) };
      commitGranularState((prevData) => {
        const list = prevData.transactions || [];
        const updatedTransactions = editingTransaction
          ? list.map((t) => (String(t.id) === String(normalizedItem.id) ? normalizedItem : t))
          : [normalizedItem, ...list];
        return { ...prevData, transactions: updatedTransactions };
      }, nextVersion);
      setShowForm(false);
      setEditingTransaction(null);
    } catch (err) {
      throw new Error(apiErrorMessage(err, appT.api.saveServerFailed));
    }
  };

  // Hapus transaksi melalui endpoint CRUD granular
  const handleDeleteTransaction = (id) => {
    const target = (latestDataRef.current.transactions || []).find((t) => String(t.id) === String(id));
    const groupId = target?.transfer_group_id || null;
    const message = groupId
      ? (appT.common.confirmDeleteTransfer || appT.common.confirmDeleteTx)
      : appT.common.confirmDeleteTx;
    setDeleteTxError('');
    setPendingDeleteTx({ id, groupId, message });
  };

  const handleConfirmDeleteTransaction = async () => {
    if (!pendingDeleteTx || deletingTx) return;
    const { id, groupId } = pendingDeleteTx;
    setDeletingTx(true);
    setDeleteTxError('');
    try {
      let nextVersion = null;
      await runGranularAction(async () => {
        const res = await stateService.deleteTransaction(id);
        nextVersion = res.stateVersion;
      });
      commitGranularState((prev) => ({
        ...prev,
        transactions: (prev.transactions || []).filter((t) =>
          groupId ? t.transfer_group_id !== groupId : String(t.id) !== String(id)
        ),
      }), nextVersion);
      setPendingDeleteTx(null);
      setDeleteTxError('');
    } catch (err) {
      setDeleteTxError(apiErrorMessage(err, appT.api.saveServerFailed));
    } finally {
      setDeletingTx(false);
    }
  };

  const handleEditTransaction = (transaction) => {
    setEditingTransaction(transaction);
    setShowForm(true);
  };

  const totals = React.useMemo(() => {
    let income = 0;
    let expense = 0;
    let allNet = 0;
    for (const t of data.transactions || []) {
      if (!t) continue;
      const amount = Number(t.amount || 0);
      if (t.type === 'income') {
        allNet += amount;
        if (!isTransferTx(t)) income += amount;
      } else if (t.type === 'expense') {
        allNet -= amount;
        if (!isTransferTx(t)) expense += amount;
      }
    }
    const initialWalletsBalance = (data.wallets || []).reduce((s, w) => s + Number(w.balance || 0), 0);
    const balance = initialWalletsBalance + allNet;
    return { income, expense, balance, initialWalletsBalance };
  }, [data.transactions, data.wallets]);

  if (!user) {
    return (
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#040714] text-slate-400 text-sm gap-2"><Loader2 size={18} className="animate-spin text-cyan-400" /> {appT.common.loading}</div>}>
        <Login onLogin={handleLogin} />
      </Suspense>
    );
  }

  return (
    <div className="relative flex min-h-screen bg-[#040714] text-slate-100 selection:bg-cyan-400 selection:text-slate-950 print:bg-white print:text-slate-900 print:min-h-0 print:h-auto">
      {/* Ambient Dark-Cinema Backdrop (tanpa heavy filter blur agar scroll & pindah page stabil 60fps) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 print:hidden"
        style={{
          background: [
            'radial-gradient(620px 520px at 4% -4%, rgba(37,99,235,0.20), transparent 72%)',
            'radial-gradient(520px 440px at 45% 4%, rgba(6,182,212,0.14), transparent 70%)',
            'radial-gradient(620px 520px at 96% 100%, rgba(79,70,229,0.22), transparent 72%)',
            'radial-gradient(480px 400px at 30% 96%, rgba(16,185,129,0.09), transparent 70%)',
            'radial-gradient(circle at 50% 30%, transparent 32%, rgba(3,6,18,0.78) 100%)',
          ].join(', '),
        }}
      />

      <Sidebar 
        active={active} 
        setActive={setActive} 
        open={sidebarOpen} 
        close={() => setSidebarOpen(false)} 
        onLogout={handleLogout}
        user={user}
      />

      <div className="relative z-10 flex flex-1 flex-col min-w-0 print:bg-white print:min-h-0 print:h-auto">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[0.08] bg-[#040714]/88 px-4 sm:px-8 backdrop-blur-md print:hidden">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} aria-label={appT.header.openMenu} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden">
              <Menu size={20}/>
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <button
                onClick={() => setActive('Dashboard')}
                className="font-extrabold tracking-tight text-white hover:text-cyan-300 transition-colors cursor-pointer"
              >
                FinTrack
              </button>
              <span className="text-slate-600">/</span>
              <span className="font-bold text-cyan-300">{translateNav(active)}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {syncStatus === 'saving' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200">
                <Loader2 size={12} className="animate-spin text-cyan-300" aria-hidden="true" />
                <span className="hidden sm:inline">{appT.common.saving}</span>
              </span>
            )}
            {syncStatus === 'error' && (
              <span
                title={appT.api.saveServerFailed}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-300"
              >
                <CloudOff size={12} aria-hidden="true" />
                <span className="hidden sm:inline">{appT.api.saveServerFailed}</span>
              </span>
            )}
            <div className="flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-md pl-1 pr-3 py-1 text-xs text-slate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 text-[10px] font-extrabold text-slate-950 shadow-sm shadow-cyan-500/30">
                {user?.name ? user.name.slice(0, 2).toUpperCase() : 'FT'}
              </div>
              <span className="font-semibold hidden md:inline">{user?.name || appT.common.userFallback}</span>
            </div>
          </div>
        </header>

        {serverErrorNotice && (
          <div className="mx-4 mt-3 flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300 sm:mx-8 animate-in fade-in print:hidden">
            <div className="flex items-center gap-2">
              <CloudOff size={15} className="shrink-0 text-rose-400" />
              <span>{serverErrorNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setServerErrorNotice(null)}
              aria-label={appT.common.close}
              className="ml-3 font-bold text-rose-400 hover:text-rose-200 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-8 print:p-0 print:m-0">
          {loadingData ? (
            <div className="flex h-[60vh] items-center justify-center gap-2 text-sm text-slate-400">
              <Loader2 size={18} className="animate-spin" /> {appT.common.loading}
            </div>
          ) : loadError ? (
            <div className="flex h-[60vh] items-center justify-center p-4">
              <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-rose-400/30 bg-[#081026]/90 p-7 text-center backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)] space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-400/30 text-rose-400">
                  <CloudOff size={22} />
                </div>
                <h2 className="text-base font-bold text-white">{appT.api?.loadFailedTitle || 'Gagal Memuat Data'}</h2>
                <p className="text-xs text-slate-300/80 leading-relaxed">{loadError}</p>
                <button
                  type="button"
                  onClick={loadUserState}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 transition-all cursor-pointer"
                >
                  <RefreshCw size={14} />
                  <span>{appT.api?.retryBtn || 'Coba Lagi'}</span>
                </button>
              </div>
            </div>
          ) : (
          <Suspense fallback={<div className="flex h-[60vh] items-center justify-center gap-2 text-sm text-slate-400"><Loader2 size={18} className="animate-spin" /> {appT.common.loadingPage}</div>}>
          <AppPage 
            active={active} 
            data={data}
            stateVersion={stateVersion}
            totals={totals} 
            onAdd={() => { setEditingTransaction(null); setShowForm(true); }}
            onEdit={handleEditTransaction}
            onDelete={handleDeleteTransaction}
            setActive={setActive}
            user={user}
            setUser={setUser}
            onStateReplaced={handleStateReplaced}
            onAccountDeleted={handleAccountDeleted}
            commitGranularState={commitGranularState}
            runGranularAction={runGranularAction}
          />
          </Suspense>
          )}
        </main>
      </div>

      {showForm && (
        <TransactionForm 
          initial={editingTransaction}
          wallets={data.wallets}
          user={user}
          onSave={handleSaveTransaction}
          onClose={() => { setShowForm(false); setEditingTransaction(null); }}
        />
      )}

      <ConfirmDeleteModal
        open={Boolean(pendingDeleteTx)}
        title={appT.txTable.deleteTitle}
        message={pendingDeleteTx?.message}
        loading={deletingTx}
        error={deleteTxError}
        onConfirm={handleConfirmDeleteTransaction}
        onClose={() => { setPendingDeleteTx(null); setDeleteTxError(''); }}
      />

      {pendingResetLink && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md print:hidden">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.14] bg-[#081026]/92 p-6 backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent" />
            <div className="flex items-center gap-3 text-cyan-300 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/15 border border-cyan-400/30">
                <KeyRound size={20} />
              </div>
              <h3 className="text-base font-bold text-white">{appT.resetLinkModal?.title || 'Tautan Reset Kata Sandi Terdeteksi'}</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mb-6">
              {tr(appT.resetLinkModal?.desc || 'Anda masih masuk sebagai {email}. Untuk melanjutkan pengaturan ulang kata sandi dari tautan email, sesi saat ini akan diakhiri terlebih dahulu.', { email: user?.email || '' })}
            </p>
            <div className="flex flex-col-reverse sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleDismissResetPasswordLink}
                className="flex-1 rounded-xl border border-white/12 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/[0.12] transition-all cursor-pointer"
              >
                {appT.resetLinkModal?.dismiss || 'Abaikan'}
              </button>
              <button
                type="button"
                onClick={handleProceedResetPasswordLink}
                className="flex-1 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-110 transition-all shadow-lg shadow-cyan-500/25 cursor-pointer"
              >
                {appT.resetLinkModal?.proceed || 'Lanjut Reset Kata Sandi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}