import React, { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { getLowBalanceThreshold, money } from '../../utils/helpers';
import { authService } from '../../services/authService';
import { apiErrorMessage } from '../../services/api';
import { useI18n } from '../../i18n/I18nContext';

export default function NotificationsTab({ user, setUser }) {
  const { appT, tr } = useI18n();
  const userPrefs = user?.preferences || {};

  const [notifyBudget80, setNotifyBudget80] = useState(userPrefs.notify_budget_80 ?? true);
  const [notifyLowBalance, setNotifyLowBalance] = useState(userPrefs.notify_low_balance ?? true);
  const [notifySaving, setNotifySaving] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState('');
  const [notifyMsgType, setNotifyMsgType] = useState('success');

  useEffect(() => {
    if (!user) return;
    const prefs = user.preferences || {};
    setNotifyBudget80(prefs.notify_budget_80 ?? true);
    setNotifyLowBalance(prefs.notify_low_balance ?? true);
  }, [user?.id, user?.preferences?.notify_budget_80, user?.preferences?.notify_low_balance]);

  const handleSaveNotifications = async () => {
    setNotifySaving(true);
    setNotifyMsg('');
    try {
      const updated = await authService.updatePreferences({
        preferences: {
          notify_budget_80: Boolean(notifyBudget80),
          notify_low_balance: Boolean(notifyLowBalance),
        },
      });
      if (setUser) setUser(updated);
      setNotifyMsgType('success');
      setNotifyMsg(appT.settings.preferences.savedSuccess);
      setTimeout(() => setNotifyMsg(''), 3000);
    } catch (err) {
      setNotifyMsgType('error');
      setNotifyMsg(apiErrorMessage(err, appT.settings.preferences.saveFailed));
    } finally {
      setNotifySaving(false);
    }
  };

  return (
    <div className="page-enter max-w-2xl space-y-4">
      <div className="rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 backdrop-blur-xl space-y-4 shadow-xl">
        <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Bell size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{appT.settings.notifications.quotaTitle}</h3>
            <p className="text-[11px] text-slate-400">{appT.settings.notifications.quotaSubtitle}</p>
          </div>
        </div>

        <div className="space-y-3.5 text-xs">
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
            <label htmlFor="setting-notify-budget-80" className="cursor-pointer">
              <span className="font-semibold text-white block">{appT.settings.notifications.quota80Title}</span>
              <span className="text-[10px] text-slate-400">{appT.settings.notifications.quota80Desc}</span>
            </label>
            <input
              id="setting-notify-budget-80"
              type="checkbox"
              checked={notifyBudget80}
              onChange={(e) => setNotifyBudget80(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-transparent text-blue-600 focus:ring-blue-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
            <label htmlFor="setting-notify-low-balance" className="cursor-pointer">
              <span className="font-semibold text-white block">{appT.settings.notifications.lowBalanceTitle}</span>
              <span className="text-[10px] text-slate-400">
                {tr(appT.settings.notifications.lowBalanceDesc, { amount: money(getLowBalanceThreshold(user?.currency || 'IDR'), { ignorePrivacy: true }) })}
              </span>
            </label>
            <input
              id="setting-notify-low-balance"
              type="checkbox"
              checked={notifyLowBalance}
              onChange={(e) => setNotifyLowBalance(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-transparent text-blue-600 focus:ring-blue-500 cursor-pointer"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.11] bg-[#081026]/78 px-5 py-3.5 text-xs">
        <span className={notifyMsg && notifyMsgType === 'error' ? 'text-rose-300 font-semibold' : 'text-slate-300'}>
          {notifyMsg || appT.settings.notifications.hintText}
        </span>
        <button
          type="button"
          disabled={notifySaving}
          onClick={handleSaveNotifications}
          className="rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-5 py-2 font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
        >
          {notifySaving ? appT.common.saving : appT.settings.notifications.saveBtn}
        </button>
      </div>
    </div>
  );
}
