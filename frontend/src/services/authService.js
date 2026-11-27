import api, { TOKEN_KEY } from './api';

function persist({ user, token }) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem('fintrack_user', JSON.stringify(user));
  return user;
}

export const authService = {
  async login(login, password) {
    const res = await api.post('/login', { login, password });
    return persist(res.data);
  },

  async register(payload) {
    const res = await api.post('/register', payload);
    return persist(res.data);
  },

  async logout() {
    try {
      await api.post('/logout');
    } catch {
      // abaikan: token mungkin sudah tidak valid
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('fintrack_user');
  },

  isAuthenticated() {
    return Boolean(localStorage.getItem(TOKEN_KEY));
  },

  async me() {
    const res = await api.get('/me');
    localStorage.setItem('fintrack_user', JSON.stringify(res.data));
    return res.data;
  },

  async checkAvailability(params) {
    const res = await api.get('/check-availability', { params });
    return res.data; // { username_taken, email_taken }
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

  async removePin(currentPassword) {
    const res = await api.delete('/pin', { data: { current_password: currentPassword } });
    localStorage.setItem('fintrack_user', JSON.stringify(res.data));
    return res.data;
  },

  async verifyPin(pin) {
    const res = await api.post('/verify-pin', { pin });
    return res.data;
  },

  async resendVerification() {
    const res = await api.post('/email/verification-notification');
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
    localStorage.removeItem('fintrack_token');
    localStorage.removeItem('fintrack_user');
    return res.data;
  },
};
