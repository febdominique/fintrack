import api, { ensureCsrfCookie } from './api.js';

function persist(data) {
  const user = data?.user ?? data;
  localStorage.setItem('fintrack_user', JSON.stringify(user));
  return user;
}

export const authService = {
  async login(login, password) {
    await ensureCsrfCookie();
    const res = await api.post('/login', { login, password });
    return persist(res.data);
  },

  async register(payload) {
    await ensureCsrfCookie();
    const res = await api.post('/register', payload);
    return persist(res.data);
  },

  async logout() {
    try {
      await api.post('/logout', null, { _skipUnauthorizedEvent: true });
    } catch (err) {
      if (err?.response?.status !== 401) {
        throw err;
      }
    }
    localStorage.removeItem('fintrack_user');
  },

  async me(options = {}) {
    const res = await api.get('/me', options.silent ? { _skipUnauthorizedEvent: true } : undefined);
    localStorage.setItem('fintrack_user', JSON.stringify(res.data));
    return res.data;
  },

  async forgotPassword(email) {
    const res = await api.post('/forgot-password', { email });
    return res.data;
  },

  async resetPassword(payload) {
    const res = await api.post('/reset-password', payload);
    return res.data;
  },

  async updateProfile(payload) {
    const res = await api.put('/profile', payload);
    localStorage.setItem('fintrack_user', JSON.stringify(res.data));
    return res.data;
  },

  async updatePassword(payload) {
    const res = await api.put('/password', payload);
    return res.data;
  },

  async updatePin(payload) {
    const res = await api.put('/pin', payload);
    localStorage.setItem('fintrack_user', JSON.stringify(res.data));
    return res.data;
  },

  async verifyPin(payload) {
    const res = await api.post('/pin/verify', payload);
    return res.data;
  },

  async removePin(currentPassword) {
    const res = await api.delete('/pin', { data: { current_password: currentPassword } });
    localStorage.setItem('fintrack_user', JSON.stringify(res.data));
    return res.data;
  },

  async updatePreferences(payload) {
    const res = await api.put('/preferences', payload);
    localStorage.setItem('fintrack_user', JSON.stringify(res.data));
    return res.data;
  },

  async deleteAccount(password, pin = '') {
    const payload = { password };
    if (pin) payload.pin = pin;
    const res = await api.delete('/account', { data: payload });
    localStorage.removeItem('fintrack_user');
    return res.data;
  },
};
