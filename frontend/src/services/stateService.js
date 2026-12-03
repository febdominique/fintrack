import api from './api.js';

export function extractVersion(res) {
  const raw = res?.headers?.['x-state-version'];
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function unwrapItem(res) {
  return res?.data?.data ?? res?.data;
}

export const stateService = {
  async load() {
    const res = await api.get('/state');
    return res.data;
  },

  async save(data, baseVersion = null, allowEmpty = false, pin = '') {
    const payload = {
      base_version: baseVersion,
      allow_empty: Boolean(allowEmpty || data?.allow_empty),
      wallets: data.wallets || [],
      transactions: data.transactions || [],
      budgets: data.budgets || [],
      goals: data.goals || [],
    };
    if (pin) payload.pin = pin;
    const res = await api.put('/state', payload, { timeout: 60000 });
    return res.data;
  },

  async reset(password, pin = '') {
    const payload = { password };
    if (pin) payload.pin = pin;
    const res = await api.post('/reset-data', payload);
    return res.data;
  },

  async createTransaction(payload) {
    const res = await api.post('/transactions', payload);
    return { item: unwrapItem(res), stateVersion: extractVersion(res) };
  },

  async updateTransaction(id, payload) {
    const res = await api.put(`/transactions/${id}`, payload);
    return { item: unwrapItem(res), stateVersion: extractVersion(res) };
  },

  async deleteTransaction(id) {
    const res = await api.delete(`/transactions/${id}`);
    return { stateVersion: extractVersion(res) };
  },

  async createWallet(payload) {
    const res = await api.post('/wallets', payload);
    return { item: unwrapItem(res), stateVersion: extractVersion(res) };
  },

  async updateWallet(id, payload) {
    const res = await api.put(`/wallets/${id}`, payload);
    return { item: unwrapItem(res), stateVersion: extractVersion(res) };
  },

  async deleteWallet(id) {
    const res = await api.delete(`/wallets/${id}`);
    return { stateVersion: extractVersion(res) };
  },

  async transferWallet(payload) {
    const res = await api.post('/wallets/transfer', payload);
    return {
      fromWallet: res.data?.from_wallet,
      toWallet: res.data?.to_wallet,
      transactions: res.data?.transactions || [],
      stateVersion: extractVersion(res),
    };
  },

  async createBudget(payload) {
    const res = await api.post('/budgets', payload);
    return { item: unwrapItem(res), stateVersion: extractVersion(res) };
  },

  async updateBudget(id, payload) {
    const res = await api.put(`/budgets/${id}`, payload);
    return { item: unwrapItem(res), stateVersion: extractVersion(res) };
  },

  async deleteBudget(id) {
    const res = await api.delete(`/budgets/${id}`);
    return { stateVersion: extractVersion(res) };
  },

  async createGoal(payload) {
    const res = await api.post('/goals', payload);
    return { item: unwrapItem(res), stateVersion: extractVersion(res) };
  },

  async updateGoal(id, payload) {
    const res = await api.put(`/goals/${id}`, payload);
    return { item: unwrapItem(res), stateVersion: extractVersion(res) };
  },

  async deleteGoal(id) {
    const res = await api.delete(`/goals/${id}`);
    return { stateVersion: extractVersion(res) };
  },
};
