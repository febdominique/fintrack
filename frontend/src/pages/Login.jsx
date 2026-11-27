import React, { useState, useEffect } from 'react';
import {
  Eye, EyeOff, AlertCircle, CheckCircle2, ArrowRight, ArrowLeft,
  Mail, X, Loader2
} from 'lucide-react';
import { authService } from '../services/authService';
import { apiErrorMessage } from '../services/api';
import { useI18n } from '../i18n/I18nContext';
import LoginShowreelStage from '../components/auth/LoginShowreelStage';
import RegisterWizard from '../components/auth/RegisterWizard';
import { LanguageModal, LegalModal } from '../components/auth/AuthModals';

export default function Login({ onLogin, emailVerifyStatus = null, onDismissEmailVerify }) {
  const [isRegister, setIsRegister] = useState(false);

  const {
    locationId: selectedLocation,
    currentLocation,
    locationOptions,
    setLocationById,
    loginT: t,
    appT,
    tr
  } = useI18n();

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [showLangModal, setShowLangModal] = useState(false);
  const [langPulseKey, setLangPulseKey] = useState(0);
  const [langSearch, setLangSearch] = useState('');
  const [legalModal, setLegalModal] = useState(null);
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Reset Password (dari tautan email)
  const readResetParams = () => {
    const raw = window.location.hash.includes('reset_token=')
      ? window.location.hash.replace(/^#\/?/, '')
      : window.location.search.replace(/^\?/, '');
    const params = new URLSearchParams(raw);
    return {
      token: params.get('reset_token') || '',
      email: params.get('email') || '',
    };
  };
  const initialReset = readResetParams();
  const [resetToken, setResetToken] = useState(initialReset.token);
  const [resetEmail, setResetEmail] = useState(initialReset.email);
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const isResetMode = Boolean(resetToken && resetEmail);

  useEffect(() => {
    const onHashChange = () => {
      const { token, email } = readResetParams();
      if (token && email) {
        setResetToken(token);
        setResetEmail(email);
        setResetPassword('');
        setResetConfirm('');
        setResetError('');
        setResetSuccess('');
        setIsForgotPassword(false);
        setIsRegister(false);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleExitResetMode = () => {
    const params = new URLSearchParams(window.location.search);
    params.delete('reset_token');
    params.delete('email');
    const nextSearch = params.toString();
    const nextHash = window.location.hash.includes('reset_token=') ? '' : window.location.hash;
    const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${nextHash}`;
    window.history.replaceState({}, document.title, cleanUrl);
    setResetToken('');
    setResetEmail('');
    setResetPassword('');
    setResetConfirm('');
    setResetError('');
    setResetSuccess('');
  };

  // Login States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginShowPassword, setLoginShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginErrorKey, setLoginErrorKey] = useState('');
  const [loginShake, setLoginShake] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  // Forgot Password States
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [isSendingForgot, setIsSendingForgot] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotionPref = () => setPrefersReducedMotion(mediaQuery.matches);
    updateMotionPref();
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', updateMotionPref);
      return () => mediaQuery.removeEventListener('change', updateMotionPref);
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (!showLangModal && !legalModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (legalModal) setLegalModal(null);
        else if (showLangModal) setShowLangModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showLangModal, legalModal]);

  const triggerShake = () => {
    setLoginShake(true);
    setTimeout(() => setLoginShake(false), 500);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginErrorKey('');

    const target = loginEmail.trim();
    const targetPwd = loginPassword || '';

    if (!target) {
      setLoginErrorKey('required');
      setLoginError(t.errorRequired);
      triggerShake();
      return;
    }

    if (!targetPwd) {
      setLoginErrorKey('password');
      setLoginError(t.errorPassword);
      triggerShake();
      return;
    }

    setLoginSubmitting(true);
    try {
      const user = await authService.login(target, targetPwd);
      setLoginSuccess(true);
      setTimeout(() => onLogin(user), 400);
    } catch (err) {
      if (!err?.response) {
        setLoginErrorKey('network');
        setLoginError(appT?.api?.networkError || t.errorWrongCreds);
      } else if (err.response.status === 429) {
        setLoginErrorKey('rateLimited');
        setLoginError(appT?.api?.rateLimited || t.errorWrongCreds);
      } else if (err.response.status === 401 || err.response.status === 422 || err.response.data?.errors?.login) {
        setLoginErrorKey('wrongCreds');
        setLoginError(t.errorWrongCreds);
      } else {
        setLoginErrorKey('custom');
        setLoginError(apiErrorMessage(err, t.errorWrongCreds));
      }
      triggerShake();
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetError('');
    if (resetPassword.length < 8) { setResetError(t.errPwdMin); return; }
    if (resetPassword !== resetConfirm) { setResetError(t.errPwdMismatch); return; }
    setResetSubmitting(true);
    try {
      await authService.resetPassword({
        token: resetToken,
        email: resetEmail,
        password: resetPassword,
        password_confirmation: resetConfirm,
      });
      setResetSuccess(t.resetSuccessMsg);
      window.history.replaceState({}, '', window.location.pathname);
    } catch (err) {
      if (!err?.response) {
        setResetError(appT?.api?.networkError || t.resetFailedMsg);
      } else if (err.response.status === 429) {
        setResetError(appT?.api?.rateLimited || t.resetFailedMsg);
      } else if (err.response.status === 422 && err.response.data?.errors?.token) {
        setResetError(t.resetFailedMsg);
      } else if (err.response.status === 422 && err.response.data?.errors?.password) {
        setResetError(t.errPwdMin);
      } else {
        setResetError(apiErrorMessage(err, t.resetFailedMsg));
      }
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');

    const targetEmail = (forgotEmail || '').trim().toLowerCase();
    if (!targetEmail) {
      setForgotError(t.errEmailReq);
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setForgotError(t.errEmailInvalid);
      return;
    }

    setIsSendingForgot(true);
    try {
      const res = await authService.forgotPassword(targetEmail);
      const successMsg = typeof t.forgotSuccessDesc === 'string'
        ? t.forgotSuccessDesc.replace('{email}', targetEmail)
        : (res.message || '');
      setForgotSuccess(successMsg);
    } catch (err) {
      if (!err?.response) {
        setForgotError(appT?.api?.networkError || t.errEmailFailed);
      } else if (err.response.status === 429) {
        setForgotError(appT?.api?.rateLimited || t.errEmailFailed);
      } else if (err.response.status === 422 && err.response.data?.errors?.email) {
        setForgotError(t.errEmailInvalid);
      } else {
        setForgotError(apiErrorMessage(err, t.errEmailFailed));
      }
    } finally {
      setIsSendingForgot(false);
    }
  };

  // Interactive circular language button styled for the full-bleed dark cinema HUD
  const languageButton = (
    <button
      type="button"
      onClick={() => {
        setLangPulseKey((k) => k + 1);
        setShowLangModal(true);
      }}
      aria-haspopup="dialog"
      aria-expanded={showLangModal}
      aria-label={tr(t.locationSelectorAria, { country: currentLocation.country, language: currentLocation.name })}
      className="group relative inline-flex h-11 w-11 items-center justify-center rounded-full cursor-pointer focus-visible:outline-none"
      title={tr(t.locationSelectorAria, { country: currentLocation.country, language: currentLocation.name })}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full bg-cyan-400/30 blur-md opacity-0 scale-75 transition-all duration-300 group-hover:opacity-100 group-hover:scale-115"
      />
      {langPulseKey > 0 && (
        <span
          key={`ripple-${langPulseKey}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0.5 rounded-full border-2 border-cyan-400/80 animate-lang-ripple"
        />
      )}
      <span
        key={`pill-${langPulseKey}`}
        className={`relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border text-xs font-extrabold uppercase tracking-wider transition-all duration-200 ease-out group-focus-visible:ring-2 group-focus-visible:ring-cyan-400 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[#040714] ${
          langPulseKey > 0 ? 'animate-lang-pop' : ''
        } ${
          showLangModal
            ? 'border-cyan-300 bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 shadow-[0_8px_24px_-4px_rgba(56,189,248,0.65)] scale-95'
            : 'border-white/20 bg-gradient-to-b from-white/15 to-white/[0.05] text-white backdrop-blur-md shadow-[0_6px_18px_-4px_rgba(2,6,23,0.7),inset_0_1px_0_rgba(255,255,255,0.28)] group-hover:-translate-y-0.5 group-hover:scale-105 group-hover:border-cyan-400/70 group-hover:from-cyan-400 group-hover:to-blue-600 group-hover:text-slate-950 group-hover:shadow-[0_10px_24px_-4px_rgba(56,189,248,0.55)] group-active:translate-y-0 group-active:scale-90'
        }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-4 top-0 h-full -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-500 ease-out group-hover:translate-x-full"
        />
        <span key={currentLocation.lang || currentLocation.code} className="relative animate-lang-code">
          {(currentLocation.lang || currentLocation.code || 'ID').toUpperCase()}
        </span>
      </span>
    </button>
  );

  return (
    <>
      <LoginShowreelStage
        t={t}
        tr={tr}
        prefersReducedMotion={prefersReducedMotion}
        headerRight={languageButton}
      >
        {/* Unified Floating Dark-Glass Auth Card (no white right panel!) */}
        <div
          className={`relative w-full max-h-[calc(100dvh-92px)] overflow-y-auto rounded-[28px] border border-white/[0.13] bg-[#081026]/72 p-5 sm:p-7 text-white backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all duration-300 sr-kinetic-up ${
            isRegister ? 'max-w-[465px]' : 'max-w-[415px]'
          }`}
        >
          {/* Subtle Top Luminescent Edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent"
          />

          {/* Title Header */}
          <div className="text-center">
            <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-white">
              {isResetMode
                ? (t.resetPasswordTitle || 'Atur Ulang Kata Sandi')
                : isForgotPassword
                ? (t.forgotPasswordTitle || t.forgotPassword || 'Lupa Kata Sandi?')
                : isRegister
                ? t.joinUs
                : t.welcomeBack}
            </h2>
            <p className="mt-1.5 text-xs text-slate-300/80">
              {isResetMode
                ? (typeof t.resetPasswordSubtitle === 'string' ? t.resetPasswordSubtitle.replace('{email}', resetEmail) : `Buat kata sandi baru untuk ${resetEmail}`)
                : isForgotPassword
                ? (t.forgotPasswordSubtitle || 'Masukkan alamat email Anda untuk mengatur ulang kata sandi.')
                : isRegister
                ? t.signUpSubtitle
                : t.loginSubtitle}
            </p>
          </div>

          {/* MODE 4: RESET PASSWORD */}
          {isResetMode && (
            <div className="mt-6 space-y-4 animate-fade-in">
              {resetSuccess && (
                <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/15 p-4 text-xs font-semibold text-emerald-200 flex items-start gap-2.5">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                  <p className="flex-1 text-[11px] font-normal leading-relaxed">{resetSuccess}</p>
                </div>
              )}
              {resetError && (
                <div className="rounded-2xl border border-rose-400/35 bg-rose-500/15 p-4 text-xs font-semibold text-rose-200 flex items-start gap-2.5 animate-shake">
                  <AlertCircle size={18} className="text-rose-400 shrink-0 mt-0.5" />
                  <p className="flex-1 text-[11px] font-normal leading-relaxed">{resetError}</p>
                </div>
              )}

              {!resetSuccess ? (
                <form onSubmit={handleResetSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="sr-reset-password" className="mb-1.5 block text-sm font-semibold leading-snug text-slate-200">
                      {t.newPasswordLabel}
                    </label>
                    <input
                      id="sr-reset-password"
                      name="new_password"
                      type="password"
                      autoComplete="new-password"
                      value={resetPassword}
                      onChange={(e) => setResetPassword(e.target.value)}
                      required
                      minLength={8}
                      placeholder={t.passwordPlaceholder}
                      className="min-h-[44px] w-full min-w-0 rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-2.5 text-sm font-normal text-white placeholder:text-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all"
                    />
                  </div>
                  <div>
                    <label htmlFor="sr-reset-password-confirm" className="mb-1.5 block text-sm font-semibold leading-snug text-slate-200">
                      {t.confirmNewPasswordLabel}
                    </label>
                    <input
                      id="sr-reset-password-confirm"
                      name="new_password_confirmation"
                      type="password"
                      autoComplete="new-password"
                      value={resetConfirm}
                      onChange={(e) => setResetConfirm(e.target.value)}
                      required
                      placeholder={t.confirmNewPasswordPlaceholder}
                      className="min-h-[44px] w-full min-w-0 rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-2.5 text-sm font-normal text-white placeholder:text-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={resetSubmitting}
                    className="group relative mt-2 inline-flex min-h-[46px] w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer enabled:hover:-translate-y-0.5 enabled:hover:brightness-110 enabled:active:scale-[0.98] disabled:opacity-65 disabled:cursor-not-allowed"
                  >
                    <span aria-hidden="true" className="pointer-events-none absolute -inset-x-10 top-0 h-full -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                    {resetSubmitting ? <><Loader2 size={16} className="animate-spin" /><span>{t.resetPasswordSaving}</span></> : <span>{t.saveNewPasswordBtn}</span>}
                  </button>
                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={handleExitResetMode}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-cyan-300 hover:text-cyan-200 hover:underline transition-all cursor-pointer"
                    >
                      <ArrowLeft size={14} />
                      <span>{t.backToLogin}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={handleExitResetMode}
                  className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 transition-all cursor-pointer"
                >
                  {t.backToLogin}
                </button>
              )}
            </div>
          )}

          {/* MODE 3: FORGOT PASSWORD */}
          {!isResetMode && isForgotPassword && (
            <div className="mt-6 space-y-4 animate-fade-in">
              {forgotSuccess && (
                <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/15 p-4 text-xs font-semibold text-emerald-200 flex items-start gap-2.5">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-bold text-emerald-100">{t.forgotSuccessTitle || 'Instruksi Terkirim'}</p>
                    <p className="mt-0.5 text-[11px] font-normal leading-relaxed text-emerald-200/90">{forgotSuccess}</p>
                  </div>
                </div>
              )}

              {forgotError && (
                <div className="rounded-2xl border border-rose-400/35 bg-rose-500/15 p-4 text-xs font-semibold text-rose-200 flex items-start gap-2.5 animate-shake">
                  <AlertCircle size={18} className="text-rose-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-bold text-rose-100">{t.forgotErrorTitle || 'Email Tidak Ditemukan'}</p>
                    <p className="mt-0.5 text-[11px] font-normal leading-relaxed text-rose-200/90">{forgotError}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label htmlFor="sr-forgot-email" className="mb-1.5 block text-sm font-semibold leading-snug text-slate-200">
                    {t.emailLabel}
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="sr-forgot-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={forgotEmail}
                      onChange={(e) => {
                        setForgotEmail(e.target.value);
                        if (forgotError) setForgotError('');
                        if (forgotSuccess) setForgotSuccess('');
                      }}
                      required
                      placeholder={t.forgotPasswordPlaceholder}
                      className={`min-h-[44px] w-full min-w-0 rounded-xl pl-3.5 pr-10 py-2.5 text-sm font-normal text-white placeholder:text-slate-400 focus:outline-none transition-all ${
                        forgotError
                          ? 'bg-rose-500/10 border border-rose-400/70 focus:border-rose-400 focus:ring-[3px] focus:ring-rose-500/25'
                          : 'bg-white/[0.06] border border-white/12 hover:border-white/25 focus:bg-white/[0.1] focus:border-cyan-400 focus:ring-[3px] focus:ring-cyan-400/20'
                      }`}
                    />
                    <Mail size={16} className="absolute right-3.5 text-slate-400" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSendingForgot}
                  className="group relative mt-2 inline-flex min-h-[46px] w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer enabled:hover:-translate-y-0.5 enabled:hover:brightness-110 enabled:active:scale-[0.98] disabled:opacity-65 disabled:cursor-not-allowed"
                >
                  <span aria-hidden="true" className="pointer-events-none absolute -inset-x-10 top-0 h-full -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                  {isSendingForgot ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>{t.forgotPasswordSending}</span>
                    </>
                  ) : (
                    <>
                      <span>{t.forgotPasswordBtn}</span>
                      <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-1" />
                    </>
                  )}
                </button>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(false);
                      setForgotError('');
                      setForgotSuccess('');
                      setLoginError('');
                      setLoginErrorKey('');
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-cyan-300 hover:text-cyan-200 hover:underline transition-all cursor-pointer"
                  >
                    <ArrowLeft size={14} />
                    <span>{t.backToLogin}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* MODE 1: LOGIN FORM */}
          {!isResetMode && !isRegister && !isForgotPassword && (() => {
            const activeLoginError =
              loginErrorKey === 'required'
                ? t.errorRequired
                : loginErrorKey === 'password'
                ? t.errorPassword
                : loginErrorKey === 'wrongCreds'
                ? t.errorWrongCreds
                : loginErrorKey === 'rateLimited'
                ? (appT?.api?.rateLimited || loginError)
                : loginErrorKey === 'network'
                ? (appT?.api?.networkError || loginError)
                : loginError;
            const isIdentityError = loginErrorKey === 'required';
            const isPasswordError = loginErrorKey === 'password';
            const isGeneralLoginError = Boolean(activeLoginError) && !isIdentityError && !isPasswordError;
            const hasIdentityInvalid = isIdentityError || isGeneralLoginError;
            const hasPasswordInvalid = isPasswordError || isGeneralLoginError;
            const isLoginLoading = loginSuccess || loginSubmitting;

            return (
              <div className="mt-6 space-y-4">
                {emailVerifyStatus && (
                  <div
                    role="status"
                    className={`rounded-2xl border p-4 text-xs font-semibold flex items-center justify-between gap-2.5 ${
                      emailVerifyStatus === 'success'
                        ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                        : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {emailVerifyStatus === 'success' ? (
                        <CheckCircle2 size={18} className="text-emerald-400 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertCircle size={18} className="text-rose-400 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {emailVerifyStatus === 'success'
                          ? appT.header.emailVerifiedSuccess
                          : appT.header.emailVerifiedInvalid}
                      </span>
                    </div>
                    {onDismissEmailVerify && (
                      <button
                        type="button"
                        onClick={onDismissEmailVerify}
                        aria-label={appT.common.close}
                        className="rounded-lg p-1 opacity-75 hover:opacity-100 cursor-pointer"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}

                {isGeneralLoginError && (
                  <div
                    id="sr-login-error-alert"
                    role="alert"
                    className="rounded-2xl border border-rose-400/35 bg-rose-500/15 p-4 text-xs text-rose-100 shadow-sm animate-shake space-y-2.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle size={18} className="text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-rose-100">{t.loginFailed}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-rose-200/90 break-words">
                          {activeLoginError}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {loginSuccess && (
                  <div
                    role="status"
                    className="rounded-2xl border border-emerald-400/30 bg-emerald-500/15 p-4 text-xs font-semibold text-emerald-200 flex items-center gap-2.5"
                  >
                    <CheckCircle2 size={18} className="text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>{t.loginSuccess}</span>
                  </div>
                )}

                <form noValidate onSubmit={handleLoginSubmit} className={`space-y-4 ${loginShake ? 'animate-shake' : ''}`}>
                  <div>
                    <label
                      htmlFor="sr-login-email"
                      className="mb-1.5 block text-sm font-semibold leading-snug text-slate-200"
                    >
                      {t.loginIdentityLabel}
                    </label>
                    <input
                      id="sr-login-email"
                      name="username"
                      type="text"
                      autoComplete="username"
                      value={loginEmail}
                      onChange={(e) => {
                        setLoginEmail(e.target.value);
                        if (loginError || loginErrorKey) {
                          setLoginError('');
                          setLoginErrorKey('');
                        }
                      }}
                      aria-invalid={hasIdentityInvalid}
                      aria-describedby={
                        isIdentityError
                          ? 'sr-login-email-error'
                          : isGeneralLoginError
                          ? 'sr-login-error-alert'
                          : undefined
                      }
                      placeholder={t.loginIdentityPlaceholder}
                      className={`min-h-[44px] w-full min-w-0 rounded-xl border px-3.5 py-2.5 text-sm font-normal text-white placeholder:text-slate-400 transition-all focus:outline-none ${
                        hasIdentityInvalid
                          ? 'border-rose-400/70 bg-rose-500/10 focus:border-rose-400 focus:ring-[3px] focus:ring-rose-500/25'
                          : 'border-white/12 bg-white/[0.06] hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:ring-[3px] focus:ring-cyan-400/20'
                      }`}
                    />
                    {isIdentityError && (
                      <p
                        id="sr-login-email-error"
                        role="alert"
                        className="mt-1.5 flex items-start gap-1.5 text-xs font-medium leading-relaxed text-rose-300"
                      >
                        <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{activeLoginError}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <label
                        htmlFor="sr-login-password"
                        className="block text-sm font-semibold leading-snug text-slate-200"
                      >
                        {t.passwordLabel}
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setIsForgotPassword(true);
                          setIsRegister(false);
                          setForgotEmail(loginEmail || '');
                          setForgotError('');
                          setForgotSuccess('');
                          setLoginError('');
                          setLoginErrorKey('');
                        }}
                        className="inline-flex min-h-[44px] items-center rounded-sm px-1 -my-2.5 text-sm font-medium leading-snug text-cyan-300 hover:text-cyan-200 hover:underline transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        {t.forgotPassword}
                      </button>
                    </div>
                    <div className="relative flex items-center">
                      <input
                        id="sr-login-password"
                        name="password"
                        type={loginShowPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => {
                          setLoginPassword(e.target.value);
                          if (loginError || loginErrorKey) {
                            setLoginError('');
                            setLoginErrorKey('');
                          }
                        }}
                        aria-invalid={hasPasswordInvalid}
                        aria-describedby={
                          isPasswordError
                            ? 'sr-login-password-error'
                            : isGeneralLoginError
                            ? 'sr-login-error-alert'
                            : undefined
                        }
                        placeholder={t.loginPasswordPlaceholder}
                        className={`min-h-[44px] w-full min-w-0 rounded-xl border py-2.5 pl-3.5 pr-12 text-sm font-normal text-white placeholder:text-slate-400 transition-all focus:outline-none ${
                          hasPasswordInvalid
                            ? 'border-rose-400/70 bg-rose-500/10 focus:border-rose-400 focus:ring-[3px] focus:ring-rose-500/25'
                            : 'border-white/12 bg-white/[0.06] hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:ring-[3px] focus:ring-cyan-400/20'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setLoginShowPassword((prev) => !prev)}
                        aria-label={loginShowPassword ? t.hidePassword : t.showPassword}
                        aria-pressed={loginShowPassword}
                        aria-controls="sr-login-password"
                        className="absolute right-0.5 flex h-11 w-11 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white active:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        {loginShowPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                      </button>
                    </div>
                    {isPasswordError && (
                      <p
                        id="sr-login-password-error"
                        role="alert"
                        className="mt-1.5 flex items-start gap-1.5 text-xs font-medium leading-relaxed text-rose-300"
                      >
                        <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{activeLoginError}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isLoginLoading}
                    aria-busy={isLoginLoading}
                    className="group relative mt-2 inline-flex min-h-[46px] w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-4 py-3 text-sm font-extrabold leading-snug text-slate-950 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer enabled:hover:-translate-y-0.5 enabled:hover:brightness-110 enabled:hover:shadow-xl enabled:hover:shadow-cyan-500/35 enabled:active:translate-y-0 enabled:active:scale-[0.98] disabled:opacity-65 disabled:cursor-not-allowed disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#081026]"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-x-10 top-0 h-full -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                    />
                    {isLoginLoading ? (
                      <>
                        <Loader2 size={16} className="animate-spin shrink-0" aria-hidden="true" />
                        <span>{t.processingLogin}</span>
                      </>
                    ) : (
                      <>
                        <span>{t.continueBtn}</span>
                        <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-3 text-center text-sm text-slate-300">
                  {t.noAccount}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister(true);
                      setLoginError('');
                      setLoginErrorKey('');
                    }}
                    className="inline-flex min-h-[44px] items-center rounded-sm px-1 -my-2 font-bold text-cyan-300 hover:text-cyan-200 hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    {t.signUpLink}
                  </button>
                </p>

                <p className="mt-2.5 text-center text-xs leading-relaxed text-slate-400 max-w-sm mx-auto">
                  {String(t.termsNoticeTemplate || '').split(/(\{privacy\}|\{terms\})/g).map((part, idx) => {
                    if (part === '{privacy}') {
                      return (
                        <a
                          key={`privacy-${idx}`}
                          href="#privacy-policy"
                          onClick={(e) => {
                            e.preventDefault();
                            setLegalModal('privacy');
                          }}
                          className="inline-flex min-h-[44px] items-center rounded-sm px-0.5 -my-2.5 font-medium text-cyan-300 hover:text-cyan-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                        >
                          {t.privacyPolicyLabel}
                        </a>
                      );
                    }
                    if (part === '{terms}') {
                      return (
                        <a
                          key={`terms-${idx}`}
                          href="#terms-of-service"
                          onClick={(e) => {
                            e.preventDefault();
                            setLegalModal('terms');
                          }}
                          className="inline-flex min-h-[44px] items-center rounded-sm px-0.5 -my-2.5 font-medium text-cyan-300 hover:text-cyan-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                        >
                          {t.termsOfServiceLabel}
                        </a>
                      );
                    }
                    return <React.Fragment key={`txt-${idx}`}>{part}</React.Fragment>;
                  })}
                </p>
              </div>
            );
          })()}

          {/* MODE 2: SIGN UP WIZARD */}
          {!isResetMode && isRegister && !isForgotPassword && (
            <RegisterWizard
              t={t}
              appT={appT}
              tr={tr}
              currentLocation={currentLocation}
              onLogin={onLogin}
              onSwitchToLogin={() => setIsRegister(false)}
              onOpenLegal={setLegalModal}
            />
          )}
        </div>
      </LoginShowreelStage>

      <LanguageModal
        open={showLangModal}
        onClose={() => setShowLangModal(false)}
        t={t}
        langSearch={langSearch}
        setLangSearch={setLangSearch}
        locationOptions={locationOptions}
        selectedLocation={selectedLocation}
        setLocationById={setLocationById}
      />

      <LegalModal
        legalModal={legalModal}
        onClose={() => setLegalModal(null)}
        t={t}
      />
    </>
  );
}
