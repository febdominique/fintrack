import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Shield, X } from 'lucide-react';
import { authService } from '../services/authService';
import { apiErrorMessage } from '../services/api';
import { useI18n } from '../i18n/I18nContext';

export default function PrivacyVerifyModal({ open, user, onVerified, onClose }) {
  const { appT } = useI18n();
  const usePin = Boolean(user?.has_pin);
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSecret('');
    setError('');
    setVerifying(false);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !verifying) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, verifying, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (verifying) return;
    if (usePin && !/^\d{6}$/.test(secret)) {
      setError(appT.settings.backup.pinVerifyRequired || appT.settings.backup.pinMismatch);
      return;
    }
    if (!usePin && !secret) {
      setError(appT.settings.backup.resetConfirmPwdErr);
      return;
    }
    setVerifying(true);
    setError('');
    try {
      await authService.verifyPin(usePin ? { pin: secret } : { password: secret });
      setSecret('');
      onVerified();
    } catch (err) {
      setError(apiErrorMessage(err, usePin ? appT.settings.backup.pinMismatch : appT.settings.backup.resetConfirmPwdErr));
    } finally {
      setVerifying(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md print:hidden"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !verifying) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        className="modal-enter relative w-full max-w-sm overflow-hidden rounded-3xl border border-amber-500/30 bg-[#081026]/92 p-6 backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)] space-y-4 text-xs"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-amber-400">
            <Shield size={18} />
            <h2 className="text-base font-bold text-white">{appT.settings.security.privacyUnlockTitle}</h2>
          </div>
          <button
            type="button"
            disabled={verifying}
            onClick={onClose}
            aria-label={appT.common.close}
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <p className="text-slate-300 leading-relaxed">
          {usePin ? appT.settings.security.privacyUnlockDescPin : appT.settings.security.privacyUnlockDescPwd}
        </p>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-rose-200 font-medium">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="privacy-verify-secret" className="mb-1.5 block font-semibold text-slate-300">
            {usePin ? appT.settings.backup.pinLabel : appT.settings.backup.accountPwdLabel}
          </label>
          {usePin ? (
            <input
              id="privacy-verify-secret"
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoComplete="one-time-code"
              autoFocus
              value={secret}
              onChange={(e) => {
                setSecret(e.target.value.replace(/\D/g, ''));
                if (error) setError('');
              }}
              placeholder="••••••"
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-center tracking-[0.4em] font-bold text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
            />
          ) : (
            <input
              id="privacy-verify-secret"
              type="password"
              autoComplete="current-password"
              autoFocus
              value={secret}
              onChange={(e) => {
                setSecret(e.target.value);
                if (error) setError('');
              }}
              placeholder={appT.settings.backup.accountPwdPlaceholder}
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
            />
          )}
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t border-white/[0.08]">
          <button
            type="button"
            disabled={verifying}
            onClick={onClose}
            className="rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 font-semibold text-slate-300 hover:bg-white/[0.1] hover:text-white disabled:opacity-50 cursor-pointer"
          >
            {appT.common.cancel}
          </button>
          <button
            type="submit"
            disabled={verifying}
            className="rounded-xl bg-amber-600 px-5 py-2 font-bold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
          >
            {verifying ? appT.settings.backup.pinVerifying : appT.settings.security.privacyUnlockBtn}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
