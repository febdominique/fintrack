export const pageLoaders = {
  Dashboard: () => import('../pages/Dashboard'),
  Transaksi: () => import('../pages/Transactions'),
  Dompet: () => import('../pages/Wallets'),
  Anggaran: () => import('../pages/Budgets'),
  'Target Tabungan': () => import('../pages/Goals'),
  Laporan: () => import('../pages/Reports'),
  Pengaturan: () => import('../pages/Settings'),
  Bantuan: () => import('../pages/Help'),
};

const prefetchedPages = new Set();

export function prefetchPage(label) {
  if (!label || prefetchedPages.has(label)) return;
  const loader = pageLoaders[label];
  if (!loader) return;
  prefetchedPages.add(label);
  loader().catch(() => {
    prefetchedPages.delete(label);
  });
}

export function prefetchAllPages() {
  const keys = Object.keys(pageLoaders);
  const run = () => {
    keys.forEach((key) => prefetchPage(key));
  };
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(run, { timeout: 2000 });
    return () => window.cancelIdleCallback?.(id);
  }
  const timer = setTimeout(run, 1200);
  return () => clearTimeout(timer);
}
