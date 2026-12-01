import axios from 'axios';

export const TOKEN_KEY = 'fintrack_token';

// Produksi: frontend & backend satu domain -> '/api'. Dev: Vite proxy meneruskan '/api' ke Laravel.
const api = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let activeApiLocale = (() => {
  try {
    return localStorage.getItem('fintrack_language') || 'id';
  } catch {
    return 'id';
  }
})();

export function setActiveApiLocale(lang) {
  if (typeof lang === 'string' && lang.trim()) {
    activeApiLocale = lang.trim().toLowerCase();
  }
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers['X-Locale'] = activeApiLocale;
  config.headers['Accept-Language'] = activeApiLocale;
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

let activeApiMessages = {
  genericError: 'Terjadi kesalahan. Coba lagi.',
  networkError: 'Tidak dapat terhubung ke server. Periksa koneksi Anda.',
  rateLimited: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
};

export function setActiveApiMessages(messages) {
  if (messages && typeof messages === 'object') {
    activeApiMessages = { ...activeApiMessages, ...messages };
  }
}

/** Ambil pesan error yang ramah dari respons Laravel (422 / 4xx / jaringan). */
export function apiErrorMessage(error, fallback) {
  const resolvedFallback = fallback || activeApiMessages.genericError;
  const res = error?.response;
  if (!res) return activeApiMessages.networkError;
  const errors = res.data?.errors;
  if (errors) {
    const first = Object.values(errors)[0];
    if (Array.isArray(first) && first[0]) return first[0];
  }
  if (res.status === 429) {
    const msg = typeof res.data?.message === 'string' ? res.data.message.trim() : '';
    if (msg && (res.data?.retry_after !== undefined || msg !== 'Too Many Attempts.')) {
      return msg;
    }
    return activeApiMessages.rateLimited;
  }
  return res.data?.message || resolvedFallback;
}

export default api;
