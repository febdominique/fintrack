import axios from 'axios';

export const TOKEN_KEY = 'fintrack_token';

// Produksi: frontend & backend satu domain -> '/api'. Dev: Vite proxy meneruskan '/api' ke Laravel.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Token kedaluwarsa / dicabut -> logout otomatis.
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('fintrack_user');
      window.dispatchEvent(new Event('fintrack:unauthorized'));
    }
    return Promise.reject(error);
  }
);

/** Ambil pesan error yang ramah dari respons Laravel (422 / 4xx / jaringan). */
export function apiErrorMessage(error, fallback = 'Terjadi kesalahan. Coba lagi.') {
  const res = error?.response;
  if (!res) return 'Tidak dapat terhubung ke server. Periksa koneksi Anda.';
  const errors = res.data?.errors;
  if (errors) {
    const first = Object.values(errors)[0];
    if (Array.isArray(first) && first[0]) return first[0];
  }
  if (res.status === 429) return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  return res.data?.message || fallback;
}

export default api;
