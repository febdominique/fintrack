import api from './api';

export const stateService = {
  async load() {
    const res = await api.get('/state');
    return res.data;
  },

  async save(data, baseVersion = null, allowEmpty = false) {
    const payload = {
      base_version: baseVersion,
      allow_empty: allowEmpty,
      wallets: data.wallets || [],
      transactions: data.transactions || [],
      budgets: data.budgets || [],
      goals: data.goals || [],
    };
    const res = await api.put('/state', payload);
    return res.data;
  },

  async reset() {
    const res = await api.post('/reset-data');
    return res.data;
  },
};
