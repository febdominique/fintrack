import axios from 'axios';

const API_BASE_URL = import.meta.env?.VITE_API_URL || '/api';
const API_ROOT_URL = API_BASE_URL.replace(/\/api\/?$/, '');

// Produksi: frontend & backend satu domain -> '/api' (cookie HttpOnly Sanctum SPA). Dev: Vite proxy meneruskan '/api' & '/sanctum' ke Laravel.
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

let csrfPromise = null;

export async function ensureCsrfCookie(force = false) {
  if (typeof document === 'undefined') return;
  if (!force && /(?:^|;\s*)XSRF-TOKEN=/.test(document.cookie)) return;
  if (!csrfPromise) {
    csrfPromise = axios
      .get(`${API_ROOT_URL}/sanctum/csrf-cookie`, {
        withCredentials: true,
        timeout: 15000,
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      })
      .finally(() => {
        csrfPromise = null;
      });
  }
  await csrfPromise;
}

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

api.interceptors.request.use(async (config) => {
  config.headers['X-Locale'] = activeApiLocale;
  config.headers['Accept-Language'] = activeApiLocale;
  const method = String(config.method || '').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    await ensureCsrfCookie();
  }
  return config;
});

// Token/sesi kedaluwarsa atau dicabut -> logout otomatis; CSRF mismatch -> refresh cookie 1x.
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const status = error?.response?.status;
    const config = error?.config;
    if (status === 419 && config && !config._csrfRetried) {
      config._csrfRetried = true;
      await ensureCsrfCookie(true);
      return api(config);
    }
    if (status === 401 && !config?._skipUnauthorizedEvent) {
      let hadUser = false;
      try {
        hadUser = Boolean(localStorage.getItem('fintrack_user'));
        localStorage.removeItem('fintrack_user');
        localStorage.removeItem('fintrack_token');
      } catch {
        // abaikan bila storage tidak tersedia
      }
      if (hadUser && typeof window !== 'undefined') {
        window.dispatchEvent(new Event('fintrack:unauthorized'));
      }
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
