import React, { useState, useEffect } from 'react';
import {
  Eye, EyeOff, Check, AlertCircle, CheckCircle2, ArrowRight, ArrowLeft,
  Wallet, KeyRound, RefreshCw, X
} from 'lucide-react';
import { authService } from '../../services/authService';
import { apiErrorMessage } from '../../services/api';

const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{3,50}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PHONE_COUNTRIES = [
  { code: 'ID', dial: '+62', label: 'Indonesia', placeholder: '812-0000-0000' },
  { code: 'US', dial: '+1', label: 'United States', placeholder: '(555) 000-0000' },
  { code: 'UK', dial: '+44', label: 'United Kingdom', placeholder: '7700 900000' },
  { code: 'SG', dial: '+65', label: 'Singapore', placeholder: '8123 4567' },
  { code: 'MY', dial: '+60', label: 'Malaysia', placeholder: '12-345 6789' },
  { code: 'AU', dial: '+61', label: 'Australia', placeholder: '412 345 678' },
  { code: 'JP', dial: '+81', label: 'Japan', placeholder: '90-1234-5678' },
  { code: 'KR', dial: '+82', label: 'South Korea', placeholder: '10-1234-5678' },
  { code: 'CN', dial: '+86', label: 'China', placeholder: '138 0013 8000' },
  { code: 'IN', dial: '+91', label: 'India', placeholder: '98765 43210' },
  { code: 'DE', dial: '+49', label: 'Germany', placeholder: '151 23456789' },
  { code: 'FR', dial: '+33', label: 'France', placeholder: '6 12 34 56 78' },
  { code: 'ES', dial: '+34', label: 'Spain', placeholder: '612 34 56 78' },
  { code: 'NL', dial: '+31', label: 'Netherlands', placeholder: '6 12345678' },
  { code: 'BR', dial: '+55', label: 'Brazil', placeholder: '(11) 91234-5678' },
  { code: 'MX', dial: '+52', label: 'Mexico', placeholder: '55 1234 5678' },
  { code: 'CO', dial: '+57', label: 'Colombia', placeholder: '300 1234567' },
  { code: 'AR', dial: '+54', label: 'Argentina', placeholder: '11 1234-5678' },
  { code: 'CL', dial: '+56', label: 'Chile', placeholder: '9 1234 5678' },
];

function resolvePhoneCountry(code) {
  return PHONE_COUNTRIES.find((c) => c.code === code) || PHONE_COUNTRIES[0];
}

const LABEL_CLS = 'mb-1 block text-xs font-semibold text-slate-200';
const INPUT_CLS = 'w-full rounded-xl px-3.5 py-2.5 text-xs font-medium bg-white/[0.06] border border-white/12 text-white placeholder-slate-400 focus:bg-white/[0.1] focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 transition-all';
const PRIMARY_BTN_CLS = 'rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 py-3 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer';
const BACK_BTN_CLS = 'rounded-xl border border-white/12 bg-white/[0.05] px-4 py-3 text-xs font-bold text-slate-200 hover:bg-white/[0.1] transition-all flex items-center gap-1.5 cursor-pointer';

export default function RegisterWizard({
  t,
  appT,
  tr,
  currentLocation,
  onLogin,
  onSwitchToLogin,
  onOpenLegal,
}) {
  const [regAvailability, setRegAvailability] = useState({ username_taken: false });

  // Sign Up Multi-Step Wizard States
  const [regStep, setRegStep] = useState(1);
  const [regPhoneCountry, setRegPhoneCountry] = useState(() => resolvePhoneCountry(currentLocation?.code).code);
  const [regPhoneCountryCustom, setRegPhoneCountryCustom] = useState(false);
  const [regPhone, setRegPhone] = useState('');

  useEffect(() => {
    if (!regPhoneCountryCustom && currentLocation?.code) {
      setRegPhoneCountry(resolvePhoneCountry(currentLocation.code).code);
    }
  }, [currentLocation?.code, regPhoneCountryCustom]);

  const selectedPhoneCountry = resolvePhoneCountry(regPhoneCountry);
  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regShowPassword, setRegShowPassword] = useState(false);
  const [regCurrency, setRegCurrency] = useState('IDR');
  const [regPayday, setRegPayday] = useState('25');

  const walletTypeOptions = [
    { key: 'BCA', label: t.walletTypes.bca },
    { key: 'Mandiri', label: t.walletTypes.mandiri },
    { key: 'GoPay', label: t.walletTypes.gopay },
    { key: 'OVO', label: t.walletTypes.ovo },
    { key: 'Tunai', label: t.walletTypes.cash },
  ];

  const getPrimaryWalletName = (typeKey) => {
    const opt = walletTypeOptions.find((item) => item.key === typeKey);
    const label = opt ? opt.label : typeKey;
    return tr(t.walletPrimaryTemplate || '{wallet} Main', { wallet: label });
  };

  const [regWalletType, setRegWalletType] = useState('BCA');
  const [regWalletName, setRegWalletName] = useState(() => getPrimaryWalletName('BCA'));
  const [regWalletNameCustom, setRegWalletNameCustom] = useState(false);
  const [regInitialBalance, setRegInitialBalance] = useState('');

  useEffect(() => {
    if (!regWalletNameCustom) {
      setRegWalletName(getPrimaryWalletName(regWalletType));
    }
  }, [t, regWalletType, regWalletNameCustom]);

  const [regPin, setRegPin] = useState('');
  const [regPrivacyMode, setRegPrivacyMode] = useState(false);
  const [regAgreeTerms, setRegAgreeTerms] = useState(false);
  const [regError, setRegError] = useState('');
  const [regSubmitting, setRegSubmitting] = useState(false);

  // Cek ketersediaan username registrasi ke server (debounce 400ms)
  useEffect(() => {
    const username = regUsername.trim();
    if (!USERNAME_PATTERN.test(username)) {
      setRegAvailability({ username_taken: false });
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await authService.checkAvailability({ username });
        setRegAvailability({ username_taken: Boolean(res?.username_taken) });
      } catch {
        // abaikan, server tetap memvalidasi saat submit
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [regUsername]);

  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: t.strengthLevels.empty, color: 'bg-slate-200' };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) score++;

    if (score <= 1) return { score: 1, label: t.strengthLevels.weak, color: 'bg-rose-500', width: '25%' };
    if (score === 2) return { score: 2, label: t.strengthLevels.fair, color: 'bg-amber-500', width: '50%' };
    if (score === 3) return { score: 3, label: t.strengthLevels.strong, color: 'bg-blue-500', width: '75%' };
    return { score: 4, label: t.strengthLevels.veryStrong, color: 'bg-emerald-500', width: '100%' };
  };

  const pwdStrength = getPasswordStrength(regPassword);
  const trimmedUsername = regUsername.trim();
  const isUsernameTaken = USERNAME_PATTERN.test(trimmedUsername) && regAvailability.username_taken;

  const handleNextRegStep = () => {
    setRegError('');

    if (regStep === 1) {
      const cleanName = regFullName.trim();
      const cleanUsername = regUsername.trim();
      const cleanEmail = regEmail.trim();

      if (!cleanName) {
        setRegError(t.errNameReq);
        return;
      }
      if (!USERNAME_PATTERN.test(cleanUsername)) {
        setRegError(
          cleanUsername.length < 3
            ? t.errUserMin
            : (t.errUserFormat || 'Username hanya boleh berisi huruf, angka, tanda hubung (-), atau garis bawah (_) (3–50 karakter).')
        );
        return;
      }
      if (isUsernameTaken) {
        setRegError(t.errUserTaken);
        return;
      }
      if (!EMAIL_PATTERN.test(cleanEmail)) {
        setRegError(t.errEmailReq);
        return;
      }
      if (regPassword.length < 8) {
        setRegError(t.errPwdMin);
        return;
      }
      if (regPassword !== regConfirmPassword) {
        setRegError(t.errPwdMismatch);
        return;
      }
      setRegStep(2);
    } else if (regStep === 2) {
      if (!regWalletName.trim()) {
        setRegError(t.errWalletReq);
        return;
      }
      setRegStep(3);
    }
  };

  const handleFinalRegister = async (e) => {
    e.preventDefault();
    setRegError('');

    if (!regAgreeTerms) {
      setRegError(t.errTermsReq);
      return;
    }

    if (!/^\d{6}$/.test(regPin)) {
      setRegError(t.errPinReq);
      return;
    }

    setRegSubmitting(true);

    try {
      const rawPhone = regPhone.trim();
      const formattedPhone = !rawPhone
        ? ''
        : rawPhone.startsWith('+')
        ? rawPhone.slice(0, 30)
        : `${selectedPhoneCountry.dial} ${rawPhone.replace(/^0+/, '')}`.slice(0, 30);

      const user = await authService.register({
        name: regFullName.trim(),
        username: regUsername.trim().toLowerCase(),
        email: regEmail.trim().toLowerCase(),
        phone: formattedPhone,
        password: regPassword,
        password_confirmation: regConfirmPassword,
        currency: regCurrency,
        payday_cycle: Number(regPayday),
        wallet_name: regWalletName.trim(),
        initial_balance: Number(regInitialBalance) || 0,
        pin: regPin,
        privacy_mode: regPrivacyMode,
      });
      onLogin(user);
    } catch (err) {
      if (!err?.response) {
        setRegError(appT?.api?.networkError || t.errRegisterFailed);
      } else if (err.response.status === 429) {
        setRegError(appT?.api?.rateLimited || t.errRegisterFailed);
      } else {
        const errs = err.response.data?.errors || {};
        if (errs.username) { setRegStep(1); setRegError(t.errUserTaken); }
        else if (errs.email) { setRegStep(1); setRegError(t.errEmailTaken); }
        else if (errs.password) { setRegStep(1); setRegError(t.errPwdMin); }
        else if (errs.pin) setRegError(t.errPinReq);
        else if (errs.name) { setRegStep(1); setRegError(t.errNameReq); }
        else setRegError(apiErrorMessage(err, t.errRegisterFailed));
      }
    } finally {
      setRegSubmitting(false);
    }
  };

  return (
    <div className="mt-6 space-y-5">
      {/* Stepper Progress Bar */}
      <div className="flex items-center justify-between relative px-2">
        <div className="absolute left-6 right-6 top-3.5 h-0.5 -z-0 overflow-hidden bg-white/12">
          <div
            className="h-full transition-all duration-300 bg-gradient-to-r from-cyan-400 to-blue-500"
            style={{ width: regStep === 1 ? '0%' : regStep === 2 ? '50%' : '100%' }}
          />
        </div>

        {[
          { step: 1, label: t.step1Label },
          { step: 2, label: t.step2Label },
          { step: 3, label: t.step3Label },
        ].map((s) => {
          const isDone = regStep > s.step;
          const isCurrent = regStep === s.step;
          return (
            <div key={s.step} className="flex flex-col items-center z-10">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all ${
                  isDone
                    ? 'bg-gradient-to-br from-cyan-400 to-blue-500 text-slate-950'
                    : isCurrent
                    ? 'bg-gradient-to-br from-cyan-400 to-blue-500 text-slate-950 ring-4 ring-cyan-400/25 shadow'
                    : 'bg-[#0c1633] text-slate-400 border border-white/15'
                }`}
              >
                {isDone ? <Check size={13} /> : s.step}
              </div>
              <span className={`mt-1 text-[10px] font-semibold ${isCurrent ? 'text-cyan-300' : 'text-slate-400'}`}>
                {s.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Error Box Sign Up */}
      {regError && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-500/15 text-rose-200 p-3 text-xs flex items-center gap-2 animate-shake">
          <AlertCircle size={16} className="text-rose-400 shrink-0" />
          <span>{regError}</span>
        </div>
      )}

      {/* STEP 1: INFORMASI AKUN & KREDENSIAL */}
      {regStep === 1 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleNextRegStep();
          }}
          noValidate
          className="space-y-3.5"
        >
          <div>
            <label htmlFor="reg-phone" className={LABEL_CLS}>
              {t.phoneLabel}
            </label>
            <div className="flex items-center gap-2 rounded-xl px-2.5 py-2 border border-white/12 bg-white/[0.06] focus-within:bg-white/[0.1] focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20 transition-all">
              <select
                aria-label="Country calling code"
                value={selectedPhoneCountry.code}
                onChange={(e) => {
                  setRegPhoneCountry(e.target.value);
                  setRegPhoneCountryCustom(true);
                }}
                className="shrink-0 rounded-lg border-r border-white/15 bg-transparent pr-2 py-0.5 text-xs font-bold text-cyan-200 focus:outline-none cursor-pointer"
              >
                {PHONE_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code} className="bg-[#0c1633] text-white">
                    {c.code} {c.dial}
                  </option>
                ))}
              </select>
              <input
                id="reg-phone"
                name="phone"
                type="tel"
                autoComplete="tel-national"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                className="w-full min-w-0 bg-transparent px-1 text-xs font-medium text-white placeholder-slate-400 focus:outline-none"
                placeholder={selectedPhoneCountry.placeholder}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-fullname" className={LABEL_CLS}>
                {t.fullNameLabel}
              </label>
              <input
                id="reg-fullname"
                name="name"
                type="text"
                autoComplete="name"
                value={regFullName}
                onChange={(e) => setRegFullName(e.target.value)}
                required
                className={INPUT_CLS}
                placeholder={t.fullNamePlaceholder}
              />
            </div>
            <div>
              <label htmlFor="reg-username" className={`${LABEL_CLS} flex items-center justify-between`}>
                <span>{t.usernameLabel}</span>
                {regUsername.length >= 3 && (
                  <span className={`text-[10px] font-bold ${isUsernameTaken ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {isUsernameTaken ? t.usernameTaken : t.usernameAvailable}
                  </span>
                )}
              </label>
              <div className="relative flex items-center">
                <input
                  id="reg-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  required
                  className={`w-full rounded-xl pl-3.5 pr-8 py-2.5 text-xs font-medium placeholder-slate-400 focus:outline-none transition-all ${
                    regUsername.length >= 3
                      ? isUsernameTaken
                        ? 'bg-rose-500/15 border border-rose-400/60 text-white focus:ring-2 focus:ring-rose-500/25'
                        : 'bg-white/[0.06] border border-emerald-400/70 text-white focus:ring-2 focus:ring-emerald-400/20'
                      : 'bg-white/[0.06] border border-white/12 text-white focus:bg-white/[0.1] focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20'
                  }`}
                  placeholder="username"
                />
                {regUsername.length >= 3 && (
                  isUsernameTaken ? (
                    <X size={14} className="absolute right-3 text-rose-400" aria-hidden="true" />
                  ) : (
                    <Check size={14} className="absolute right-3 text-emerald-400" aria-hidden="true" />
                  )
                )}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className={`${LABEL_CLS} flex items-center justify-between`}>
              <span>{t.emailLabel}</span>
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              autoComplete="email"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              required
              className={INPUT_CLS}
              placeholder="user@domain.com"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className={`${LABEL_CLS} flex items-center justify-between`}>
              <span>{t.passwordLabel}</span>
              {regPassword && (
                <span className="text-[10px] font-bold text-slate-300">
                  {t.passwordStrengthLabel}{' '}
                  <span className={pwdStrength.score >= 3 ? 'text-emerald-400' : 'text-amber-300'}>
                    {pwdStrength.label}
                  </span>
                </span>
              )}
            </label>
            <div className="relative flex items-center">
              <input
                id="reg-password"
                name="password"
                type={regShowPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
                className={`${INPUT_CLS} pr-10`}
                placeholder={t.passwordPlaceholder}
              />
              <button
                type="button"
                onClick={() => setRegShowPassword(!regShowPassword)}
                aria-label={regShowPassword ? (t.hidePassword || 'Sembunyikan kata sandi') : (t.showPassword || 'Tampilkan kata sandi')}
                aria-pressed={regShowPassword}
                className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {regShowPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              </button>
            </div>

            <div className="mt-1.5 h-1.5 w-full rounded-full overflow-hidden bg-white/10">
              <div
                className={`h-full ${pwdStrength.color} transition-all duration-300`}
                style={{ width: pwdStrength.width || '0%' }}
              />
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-slate-400">
              {t.passwordHelp}
            </p>
          </div>

          <div>
            <label htmlFor="reg-confirm-password" className={`${LABEL_CLS} flex items-center justify-between`}>
              <span>{t.confirmPasswordLabel}</span>
              {regConfirmPassword && (
                <span className={`text-[10px] font-bold ${regPassword === regConfirmPassword ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {regPassword === regConfirmPassword ? t.passwordMatch : t.passwordMismatch}
                </span>
              )}
            </label>
            <input
              id="reg-confirm-password"
              name="password_confirmation"
              type={regShowPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={regConfirmPassword}
              onChange={(e) => setRegConfirmPassword(e.target.value)}
              required
              className={INPUT_CLS}
              placeholder={t.confirmPasswordPlaceholder}
            />
          </div>

          <button type="submit" className={`mt-2 w-full ${PRIMARY_BTN_CLS}`}>
            <span>{t.nextFinancial}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </form>
      )}

      {/* STEP 2: PREFERENSI FINANSIAL & DOMPET PERDANA */}
      {regStep === 2 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleNextRegStep();
          }}
          noValidate
          className="space-y-4"
        >
          <div>
            <span id="reg-currency-label" className="mb-1.5 block text-xs font-semibold text-slate-200">
              {t.currencyLabel}
            </span>
            <div role="group" aria-labelledby="reg-currency-label" className="grid grid-cols-4 gap-2">
              {[
                { code: 'IDR', label: t.currencyOptions.idr },
                { code: 'USD', label: t.currencyOptions.usd },
                { code: 'EUR', label: t.currencyOptions.eur },
                { code: 'SGD', label: t.currencyOptions.sgd },
              ].map((curr) => (
                <button
                  key={curr.code}
                  type="button"
                  onClick={() => setRegCurrency(curr.code)}
                  className={`rounded-xl p-2.5 text-center text-xs font-bold transition-all border cursor-pointer ${
                    regCurrency === curr.code
                      ? 'border-cyan-400/70 bg-cyan-400/15 text-cyan-200 shadow-sm'
                      : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  <span className="block text-sm">{curr.code}</span>
                  <span className="text-[9px] font-normal text-slate-400">{curr.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span id="reg-payday-label" className="mb-1.5 block text-xs font-semibold text-slate-200">
              {t.paydayCycleLabel}
            </span>
            <div role="group" aria-labelledby="reg-payday-label" className="grid grid-cols-3 gap-2">
              {[
                { val: '25', label: t.paydayOptions.end },
                { val: '1', label: t.paydayOptions.start },
                { val: '15', label: t.paydayOptions.mid },
              ].map((cycle) => (
                <button
                  key={cycle.val}
                  type="button"
                  onClick={() => setRegPayday(cycle.val)}
                  className={`rounded-xl p-2 text-center text-xs font-bold transition-all border cursor-pointer ${
                    regPayday === cycle.val
                      ? 'border-cyan-400/70 bg-cyan-400/15 text-cyan-200'
                      : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  {cycle.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3.5 space-y-3">
            <div className="flex items-center gap-2">
              <Wallet size={16} className="text-cyan-300" />
              <span className="text-xs font-bold text-white">{t.initialWalletSetup}</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {walletTypeOptions.map((w) => (
                <button
                  key={w.key}
                  type="button"
                  onClick={() => {
                    setRegWalletType(w.key);
                    setRegWalletNameCustom(false);
                    setRegWalletName(getPrimaryWalletName(w.key));
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all border cursor-pointer ${
                    regWalletType === w.key
                      ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                      : 'border-white/12 bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="reg-wallet-name" className="block text-[11px] font-semibold mb-1 text-slate-300">
                  {t.walletNameLabel}
                </label>
                <input
                  id="reg-wallet-name"
                  name="wallet_name"
                  type="text"
                  value={regWalletName}
                  onChange={(e) => {
                    setRegWalletName(e.target.value);
                    setRegWalletNameCustom(true);
                  }}
                  className="w-full rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 text-xs font-medium text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 transition-all"
                  placeholder={t.walletNamePlaceholder}
                />
              </div>
              <div>
                <label htmlFor="reg-initial-balance" className="block text-[11px] font-semibold mb-1 text-slate-300">
                  {t.initialBalanceLabel}
                </label>
                <input
                  id="reg-initial-balance"
                  name="initial_balance"
                  type="number"
                  step={regCurrency === 'IDR' ? '1' : '0.01'}
                  min={0}
                  max={999999999999}
                  value={regInitialBalance}
                  onChange={(e) => setRegInitialBalance(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 text-xs font-medium text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 transition-all"
                  placeholder="0"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button type="button" onClick={() => setRegStep(1)} className={BACK_BTN_CLS}>
              <ArrowLeft size={14} aria-hidden="true" />
              <span>{t.backBtn}</span>
            </button>
            <button type="submit" className={`flex-1 ${PRIMARY_BTN_CLS}`}>
              <span>{t.nextSecurity}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </form>
      )}

      {/* STEP 3: KEAMANAN & FINALISASI */}
      {regStep === 3 && (
        <form onSubmit={handleFinalRegister} className="space-y-4">
          <div>
            <label htmlFor="reg-pin" className={`${LABEL_CLS} flex items-center gap-1.5`}>
              <KeyRound size={14} className="text-cyan-300" aria-hidden="true" />
              <span>{t.pinLabel}</span>
            </label>
            <input
              id="reg-pin"
              name="pin"
              type="password"
              autoComplete="one-time-code"
              maxLength={6}
              value={regPin}
              onChange={(e) => setRegPin(e.target.value.replace(/\D/g, ''))}
              required
              className="w-full rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-2.5 text-center tracking-[0.5em] text-sm font-bold text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 transition-all"
              placeholder="••••••"
            />
            <p className="mt-1 text-[10px] text-slate-400">
              {t.pinHelp}
            </p>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-white/12 bg-white/[0.04] p-3.5">
            <label htmlFor="reg-privacy-mode" className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-xs font-bold text-white">{t.privacyModeLabel}</p>
                <p className="text-[10px] text-slate-400">{t.privacyModeDesc}</p>
              </div>
              <input
                id="reg-privacy-mode"
                name="privacy_mode"
                type="checkbox"
                checked={regPrivacyMode}
                onChange={(e) => setRegPrivacyMode(e.target.checked)}
                className="h-4 w-4 rounded accent-cyan-400 focus:ring-cyan-400"
              />
            </label>
          </div>

          <div className="rounded-2xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-100 p-3 text-xs space-y-1">
            <p className="font-bold text-[11px] uppercase tracking-wider text-cyan-300">
              {t.summaryTitle}
            </p>
            <p className="text-[11px]">
              {t.summaryName} <span className="font-semibold">{regFullName || appT?.common?.userFallback || 'User'}</span> ({regEmail})
            </p>
            <p className="text-[11px]">
              {t.summaryWallet} <span className="font-semibold">{regWalletName}</span> ({regCurrency} {Number(regInitialBalance || 0).toLocaleString(currentLocation?.id || 'id-ID')})
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-agree-terms" className="flex items-start gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                id="reg-agree-terms"
                name="agree_terms"
                type="checkbox"
                checked={regAgreeTerms}
                onChange={(e) => setRegAgreeTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-cyan-400 focus:ring-cyan-400"
              />
              <span className="text-[11px] leading-snug">{t.termsAgree}</span>
            </label>
            {onOpenLegal && (
              <div className="pl-6 flex flex-wrap items-center gap-3 text-[11px]">
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="font-semibold text-cyan-300 hover:underline cursor-pointer"
                >
                  {t.termsOfServiceLabel}
                </button>
                <span className="text-white/25">•</span>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="font-semibold text-cyan-300 hover:underline cursor-pointer"
                >
                  {t.privacyPolicyLabel}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button type="button" onClick={() => setRegStep(2)} className={BACK_BTN_CLS}>
              <ArrowLeft size={14} aria-hidden="true" />
              <span>{t.backBtn}</span>
            </button>
            <button
              type="submit"
              disabled={regSubmitting}
              className="flex-1 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 py-3 text-xs font-extrabold text-slate-950 shadow-md shadow-emerald-500/25 hover:brightness-110 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {regSubmitting ? (
                <>
                  <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                  <span>{t.submittingRegister}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>{t.finishRegister}</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Switch to Login */}
      <p className="mt-4 text-center text-xs text-slate-300">
        {t.alreadyHaveAccount}{' '}
        <button
          type="button"
          onClick={() => {
            setRegError('');
            onSwitchToLogin();
          }}
          className="font-bold text-cyan-300 hover:text-cyan-200 hover:underline cursor-pointer"
        >
          {t.logInLink}
        </button>
      </p>
    </div>
  );
}
