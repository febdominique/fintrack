export const STORE_KEY = 'fintrack_app_data_v3';

export const today = new Date().toISOString().split('T')[0];
export const monthNow = today.slice(0, 7);

export const colors = ['#38bdf8', '#3b82f6', '#818cf8', '#a855f7', '#06b6d4', '#f59e0b', '#ec4899'];

export const categoryOptions = {
  expense: ['Makanan', 'Transportasi', 'Belanja', 'Tagihan', 'Hiburan', 'Kesehatan', 'Lainnya'],
  income: ['Gaji', 'Freelance', 'Investasi', 'Hadiah', 'Pendapatan Lain']
};

export const defaultData = {
  wallets: [
    { id: 1, name: 'BCA Utama', balance: 14500000 },
    { id: 2, name: 'Mandiri Prioritas', balance: 8200000 },
    { id: 3, name: 'GoPay / E-Wallet', balance: 1650000 },
    { id: 4, name: 'Uang Tunai (Cash)', balance: 850000 }
  ],
  transactions: [
    { id: 'tx-1', title: 'Gaji Bulanan Software Engineer', type: 'income', category: 'Gaji', amount: 18500000, wallet: 'BCA Utama', date: today },
    { id: 'tx-2', title: 'Bonus Project Freelance UI/UX', type: 'income', category: 'Freelance', amount: 4500000, wallet: 'Mandiri Prioritas', date: today },
    { id: 'tx-3', title: 'Belanja Bulanan & Kebutuhan Rumah', type: 'expense', category: 'Belanja', amount: 1250000, wallet: 'BCA Utama', date: today },
    { id: 'tx-4', title: 'Makan Siang & Kopi Mingguan', type: 'expense', category: 'Makanan', amount: 420000, wallet: 'GoPay / E-Wallet', date: today },
    { id: 'tx-5', title: 'Tagihan Listrik & WiFi Internet', type: 'expense', category: 'Tagihan', amount: 850000, wallet: 'Mandiri Prioritas', date: today },
    { id: 'tx-6', title: 'Bensin & Transportasi', type: 'expense', category: 'Transportasi', amount: 350000, wallet: 'GoPay / E-Wallet', date: today },
  ],
  budgets: [
    { id: 1, category: 'Makanan', limit: 3000000 },
    { id: 2, category: 'Belanja', limit: 2500000 },
    { id: 3, category: 'Tagihan', limit: 1500000 },
    { id: 4, category: 'Transportasi', limit: 1000000 },
  ],
  goals: [
    { id: 1, title: 'MacBook Pro M3 Max', target: 35000000, current: 22000000 },
    { id: 2, title: 'Dana Darurat 6 Bulan', target: 50000000, current: 31500000 },
    { id: 3, title: 'Liburan Akhir Tahun Jepang', target: 25000000, current: 14000000 },
  ]
};
