import React, { useEffect, useRef, useState } from 'react';
import { Lock, Shield } from 'lucide-react';
import { authService } from '../../services/authService';
import { apiErrorMessage } from '../../services/api';
import { useI18n } from '../../i18n/I18nContext';

export default function SecurityTab({ user, setUser }) {
  const { appT } = useI18n();

  const [privacyMode, setPrivacyMode] = useState(Boolean(user?.privacy_mode));
  const [privacyVerifyPin, setPrivacyVerifyPin] = useState('');
  const [privacyVerifyPwd, setPrivacyVerifyPwd] = useState('');
  const [privacySaving, setPrivacySaving] = useState(false);
  const [privacyMsg, setPrivacyMsg] = useState('');
  const [privacyMsgType, setPrivacyMsgType] = useState('success');

  const [pinForm, setPinForm] = useState({ currentPassword: '', newPin: '', confirmPin: '' });
  const [pinSaving, setPinSaving] = useState(false);
  const [pinMsg, setPinMsg] = useState('');
  const [pinMsgType, setPinMsgType] = useState('success');
  const privacyTimerRef = useRef(null);
  const pinTimerRef = useRef(null);

  useEffect(() => () => {
    clearTimeout(privacyTimerRef.current);
    clearTimeout(pinTimerRef.current);
  }, []);

  useEffect(() => {
    if (!user) return;
    setPrivacyMode(Boolean(user.privacy_mode));
  }, [user?.id, user?.privacy_mode]);

  const handleSavePrivacy = async () => {
    clearTimeout(privacyTimerRef.current);
    const disablingPrivacy = Boolean(user?.privacy_mode) && !privacyMode;
    const disablingPrivacyWithPin = disablingPrivacy && Boolean(user?.has_pin);
    const disablingPrivacyWithPwd = disablingPrivacy && !Boolean(user?.has_pin);
    if (disablingPrivacyWithPin && !/^\d{6}$/.test(privacyVerifyPin)) {
      setPrivacyMsgType('error');
      setPrivacyMsg(appT.settings.security.privacyDisablePinRequired);
      return;
    }
    if (disablingPrivacyWithPwd && !privacyVerifyPwd) {
      setPrivacyMsgType('error');
      setPrivacyMsg(appT.settings.backup.resetConfirmPwdErr);
      return;
    }
    setPrivacySaving(true);
    setPrivacyMsg('');
    try {
      const updated = await authService.updatePreferences({
        privacy_mode: Boolean(privacyMode),
        ...(disablingPrivacyWithPin ? { pin: privacyVerifyPin } : {}),
        ...(disablingPrivacyWithPwd ? { current_password: privacyVerifyPwd } : {}),
      });
      if (setUser) setUser(updated);
      setPrivacyVerifyPin('');
      setPrivacyVerifyPwd('');
      setPrivacyMsgType('success');
      setPrivacyMsg(appT.settings.preferences.savedSuccess);
      clearTimeout(privacyTimerRef.current);
      privacyTimerRef.current = setTimeout(() => setPrivacyMsg(''), 3000);
    } catch (err) {
      setPrivacyMsgType('error');
      setPrivacyMsg(apiErrorMessage(err, appT.settings.preferences.saveFailed));
    } finally {
      setPrivacySaving(false);
    }
  };

  const handleUpdatePin = async (e) => {
    e.preventDefault();
    clearTimeout(pinTimerRef.current);
    if (!pinForm.currentPassword) {
      setPinMsgType('error');
      setPinMsg(appT.settings.security.pinCurrentPwdRequired);
      return;
    }
    if (!/^\d{6}$/.test(pinForm.newPin)) {
      setPinMsgType('error');
      setPinMsg(appT.settings.security.pinInvalidLength);
      return;
    }
    if (pinForm.newPin !== pinForm.confirmPin) {
      setPinMsgType('error');
      setPinMsg(appT.settings.security.pinMismatch);
      return;
    }
    setPinSaving(true);
    setPinMsg('');
    try {
      const updated = await authService.updatePin({
        current_password: pinForm.currentPassword,
        pin: pinForm.newPin,
        pin_confirmation: pinForm.confirmPin,
      });
      if (setUser) setUser(updated);
      setPinForm({ currentPassword: '', newPin: '', confirmPin: '' });
      setPinMsgType('success');
      setPinMsg(appT.settings.security.pinUpdated);
      clearTimeout(pinTimerRef.current);
      pinTimerRef.current = setTimeout(() => setPinMsg(''), 4000);
    } catch (err) {
      setPinMsgType('error');
      setPinMsg(apiErrorMessage(err, appT.settings.security.pinUpdateFailed));
    } finally {
      setPinSaving(false);
    }
  };

  const handleDisablePin = async () => {
    clearTimeout(pinTimerRef.current);
    if (!pinForm.currentPassword) {
      setPinMsgType('error');
      setPinMsg(appT.settings.security.pinCurrentPwdRequired);
      return;
    }
    setPinSaving(true);
    setPinMsg('');
    try {
      const updated = await authService.removePin(pinForm.currentPassword);
      if (setUser) setUser(updated);
      setPinForm({ currentPassword: '', newPin: '', confirmPin: '' });
      setPinMsgType('success');
      setPinMsg(appT.settings.security.pinDisabled || 'PIN keamanan berhasil dinonaktifkan.');
      clearTimeout(pinTimerRef.current);
      pinTimerRef.current = setTimeout(() => setPinMsg(''), 4000);
    } catch (err) {
      setPinMsgType('error');
      setPinMsg(apiErrorMessage(err, appT.settings.security.pinUpdateFailed));
    } finally {
      setPinSaving(false);
    }
  };

  return (
    <div className="page-enter grid gap-6 md:grid-cols-2">
      <div className="rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 backdrop-blur-xl space-y-4 shadow-xl">
        <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-cyan-600/20 text-cyan-400 border border-cyan-500/30">
            <Shield size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{appT.settings.security.title}</h3>
            <p className="text-[11px] text-slate-400">{appT.settings.security.subtitle}</p>
          </div>
        </div>

        <div className="space-y-3.5 text-xs">
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
            <label htmlFor="setting-privacy-mode" className="cursor-pointer">
              <span className="font-semibold text-white block">{appT.settings.security.privacyTitle}</span>
              <span className="text-[10px] text-slate-400">{appT.settings.security.privacyDesc}</span>
            </label>
            <input
              id="setting-privacy-mode"
              type="checkbox"
              checked={privacyMode}
              onChange={(e) => {
                setPrivacyMode(e.target.checked);
                if (e.target.checked) {
                  setPrivacyVerifyPin('');
                  setPrivacyVerifyPwd('');
                }
              }}
              className="h-4 w-4 rounded border-white/20 bg-transparent text-blue-600 focus:ring-blue-500 cursor-pointer"
            />
          </div>

          {Boolean(user?.privacy_mode) && !privacyMode && Boolean(user?.has_pin) && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-2">
              <label htmlFor="setting-privacy-pin" className="block font-semibold text-amber-200">
                {appT.settings.security.privacyPinLabel}
              </label>
              <input
                id="setting-privacy-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                value={privacyVerifyPin}
                onChange={(e) => setPrivacyVerifyPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                className="w-full rounded-xl border border-amber-500/30 bg-white/[0.06] px-3.5 py-2 text-center tracking-[0.4em] font-bold text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}

          {Boolean(user?.privacy_mode) && !privacyMode && !Boolean(user?.has_pin) && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-2">
              <label htmlFor="setting-privacy-password" className="block font-semibold text-amber-200">
                {appT.settings.backup.accountPwdLabel}
              </label>
              <input
                id="setting-privacy-password"
                type="password"
                autoComplete="current-password"
                value={privacyVerifyPwd}
                onChange={(e) => setPrivacyVerifyPwd(e.target.value)}
                placeholder={appT.settings.backup.accountPwdPlaceholder}
                className="w-full rounded-xl border border-amber-500/30 bg-white/[0.06] px-3.5 py-2 text-white placeholder-slate-400 focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className={`text-[11px] ${privacyMsgType === 'error' ? 'text-rose-400' : 'text-slate-400'}`}>
              {privacyMsg}
            </span>
            <button
              type="button"
              disabled={privacySaving}
              onClick={handleSavePrivacy}
              className="rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-4 py-2 font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
            >
              {privacySaving ? appT.common.saving : appT.settings.security.saveBtn}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 backdrop-blur-xl space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <Lock size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{appT.settings.security.pinTitle}</h3>
              <p className="text-[11px] text-slate-400">{appT.settings.security.pinSubtitle}</p>
            </div>
          </div>
          <span className={`rounded-lg px-2.5 py-1 text-[10px] font-bold border ${
            user?.has_pin
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
          }`}>
            {user?.has_pin ? appT.settings.security.pinStatusActive : appT.settings.security.pinStatusUnset}
          </span>
        </div>

        <form onSubmit={handleUpdatePin} autoComplete="off" className="space-y-3 text-xs">
          <div>
            <label htmlFor="pin-current-password" className="text-slate-400 block mb-1 font-semibold">
              {appT.settings.security.pinCurrentPwdLabel}
            </label>
            <input
              id="pin-current-password"
              type="password"
              autoComplete="off"
              value={pinForm.currentPassword}
              onChange={(e) => setPinForm({ ...pinForm, currentPassword: e.target.value })}
              required
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pin-new" className="text-slate-400 block mb-1 font-semibold">
                {appT.settings.security.pinNewLabel}
              </label>
              <input
                id="pin-new"
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoComplete="new-password"
                value={pinForm.newPin}
                onChange={(e) => setPinForm({ ...pinForm, newPin: e.target.value.replace(/\D/g, '') })}
                required
                placeholder="••••••"
                className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-center tracking-[0.4em] font-bold text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pin-confirm" className="text-slate-400 block mb-1 font-semibold">
                {appT.settings.security.pinConfirmLabel}
              </label>
              <input
                id="pin-confirm"
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoComplete="new-password"
                value={pinForm.confirmPin}
                onChange={(e) => setPinForm({ ...pinForm, confirmPin: e.target.value.replace(/\D/g, '') })}
                required
                placeholder="••••••"
                className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-center tracking-[0.4em] font-bold text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>
          {pinMsg && (
            <p className={`text-[11px] font-semibold ${pinMsgType === 'error' ? 'text-rose-400' : 'text-emerald-400'}`}>
              {pinMsg}
            </p>
          )}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            {user?.has_pin && (
              <button
                type="button"
                disabled={pinSaving}
                onClick={handleDisablePin}
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-60 transition-all cursor-pointer"
              >
                {appT.settings.security.pinDisableBtn || 'Nonaktifkan PIN'}
              </button>
            )}
            <button
              type="submit"
              disabled={pinSaving}
              className="rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-4 py-2 font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
            >
              {pinSaving ? appT.common.saving : (user?.has_pin ? appT.settings.security.pinUpdateBtn : appT.settings.security.pinEnableBtn)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
