import React from 'react';

const RELOAD_STORAGE_KEY = 'fintrack_preload_reloaded_at';

function isChunkLoadError(error) {
  const message = String(error?.message || error || '');
  return (
    error?.name === 'ChunkLoadError'
    || /Loading chunk [\w-]+ failed/i.test(message)
    || /Failed to fetch dynamically imported module/i.test(message)
    || /Importing a module script failed/i.test(message)
    || /error loading dynamically imported module/i.test(message)
  );
}

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, isChunkError: false };
    this.handleReload = this.handleReload.bind(this);
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      isChunkError: isChunkLoadError(error),
    };
  }

  componentDidCatch(error) {
    if (isChunkLoadError(error)) {
      try {
        const lastReload = Number(sessionStorage.getItem(RELOAD_STORAGE_KEY) || 0);
        if (!lastReload || Date.now() - lastReload > 30000) {
          sessionStorage.setItem(RELOAD_STORAGE_KEY, String(Date.now()));
          window.location.reload();
        }
      } catch {
        // Abaikan bila sessionStorage tidak tersedia
      }
    }
  }

  handleReload() {
    try {
      sessionStorage.removeItem(RELOAD_STORAGE_KEY);
    } catch {
      // Abaikan
    }
    window.location.reload();
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let isEn = false;
    try {
      isEn = localStorage.getItem('fintrack_language') === 'en';
    } catch {
      isEn = false;
    }

    return (
      <div className="min-h-screen w-full bg-[#040714] text-slate-100 flex items-center justify-center p-6">
        <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.14] bg-[#081026]/92 p-7 text-center backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] space-y-4">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent" />
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/15 border border-cyan-400/30 text-cyan-300 text-lg font-bold">
            !
          </div>
          <h1 className="text-lg font-bold text-white">
            {this.state.isChunkError
              ? (isEn ? 'Application Update Available' : 'Pembaruan Aplikasi Tersedia')
              : (isEn ? 'Display Error Occurred' : 'Terjadi Kesalahan Tampilan')}
          </h1>
          <p className="text-xs text-slate-300/80 leading-relaxed">
            {this.state.isChunkError
              ? (isEn
                  ? 'A new version of FinTrack was just deployed. Reload the page to fetch the latest assets.'
                  : 'Versi baru FinTrack baru saja diterapkan. Muat ulang halaman untuk mengambil aset terbaru.')
              : (isEn
                  ? 'The application encountered an unexpected error. Reload the page to continue your session.'
                  : 'Aplikasi mengalami kendala tak terduga. Muat ulang halaman untuk melanjutkan sesi Anda.')}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 transition-all cursor-pointer"
          >
            {isEn ? 'Reload Page' : 'Muat Ulang Halaman'}
          </button>
        </div>
      </div>
    );
  }
}
