import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Lock } from 'lucide-react';
import { authService } from '../../services/authService';
import { apiErrorMessage } from '../../services/api';
import { useI18n } from '../../i18n/I18nContext';

export default function ProfileTab({ user, setUser }) {
  const { loginT, appT } = useI18n();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    role: user?.preferences?.role ?? appT.settings.profile.defaultRole,
    bio: user?.preferences?.bio ?? appT.settings.profile.defaultBio,
  });
  const [profileCurrentPassword, setProfileCurrentPassword] = useState('');
  const [profileNotice, setProfileNotice] = useState(null);
  const [profileSaving, setProfileSaving] = useState(false);

  const [passwordForm, setPasswordForm] = useState({ old: '', newPass: '', confirm: '' });
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordMsgType, setPasswordMsgType] = useState('success');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const profileTimerRef = useRef(null);
  const passwordTimerRef = useRef(null);

  useEffect(() => () => {
    clearTimeout(profileTimerRef.current);
    clearTimeout(passwordTimerRef.current);
  }, []);

  useEffect(() => {
    if (!user) return;
    const prefs = user.preferences || {};
    setProfileForm({
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      role: prefs.role ?? appT.settings.profile.defaultRole,
      bio: prefs.bio ?? appT.settings.profile.defaultBio,
    });
  }, [user?.id, user?.name, user?.email, user?.phone, user?.preferences?.role, user?.preferences?.bio]);

  const isEmailChanged = profileForm.email.trim().toLowerCase() !== (user?.email || '').trim().toLowerCase();

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (profileSaving) return;
    clearTimeout(profileTimerRef.current);
    if (isEmailChanged && !profileCurrentPassword) {
      setProfileNotice({ type: 'error', text: appT.settings.profile.currentPwdRequiredAlert });
      return;
    }
    setProfileSaving(true);
    setProfileNotice(null);
    try {
      const payload = {
        name: profileForm.name,
        email: profileForm.email,
        phone: profileForm.phone,
        role: profileForm.role,
        bio: profileForm.bio,
      };
      if (isEmailChanged) {
        payload.current_password = profileCurrentPassword;
      }
      const updated = await authService.updateProfile(payload);
      if (setUser) setUser(updated);
      setProfileCurrentPassword('');
      setProfileNotice({ type: 'success', text: appT.settings.profile.savedSuccess });
      clearTimeout(profileTimerRef.current);
      profileTimerRef.current = setTimeout(() => setProfileNotice((prev) => (prev?.type === 'success' ? null : prev)), 3000);
    } catch (err) {
      setProfileNotice({ type: 'error', text: apiErrorMessage(err, appT.settings.profile.saveFailed) });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (passwordSaving) return;
    clearTimeout(passwordTimerRef.current);
    if (!passwordForm.newPass || passwordForm.newPass !== passwordForm.confirm) {
      setPasswordMsgType('error');
      setPasswordMsg(appT.settings.password.mismatchMsg);
      return;
    }
    setPasswordSaving(true);
    try {
      await authService.updatePassword({
        current_password: passwordForm.old,
        password: passwordForm.newPass,
        password_confirmation: passwordForm.confirm,
      });
      setPasswordMsgType('success');
      setPasswordMsg(appT.settings.password.successMsg);
      setPasswordForm({ old: '', newPass: '', confirm: '' });
      clearTimeout(passwordTimerRef.current);
      passwordTimerRef.current = setTimeout(() => setPasswordMsg(''), 4000);
    } catch (err) {
      setPasswordMsgType('error');
      setPasswordMsg(apiErrorMessage(err, appT.settings.password.failedMsg));
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="page-enter grid gap-6 md:grid-cols-2">
      <div className="rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 backdrop-blur-xl space-y-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 font-extrabold text-base shadow-md shadow-cyan-500/25">
              {profileForm.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{profileForm.name}</h3>
              <p className="text-[11px] text-slate-400">{profileForm.role}</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-[10px] font-bold text-emerald-400">
            {appT.settings.profile.activeBadge}
          </span>
        </div>

        {profileNotice && (
          <div className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
            profileNotice.type === 'error'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          }`}>
            {profileNotice.type === 'error' ? <AlertCircle size={15} className="shrink-0" /> : <CheckCircle2 size={15} className="shrink-0" />}
            <span>{profileNotice.text}</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="profile-name" className="text-slate-400 block mb-1 font-semibold">{appT.settings.profile.nameLabel}</label>
            <input
              id="profile-name"
              name="name"
              type="text"
              autoComplete="name"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              required
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="profile-email" className="text-slate-400 block mb-1 font-semibold">{appT.settings.profile.emailLabel}</label>
            <input
              id="profile-email"
              name="email"
              type="email"
              autoComplete="email"
              value={profileForm.email}
              onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              required
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          {isEmailChanged && (
            <div>
              <label htmlFor="profile-current-password" className="text-amber-300 block mb-1 font-semibold">
                {appT.settings.profile.currentPwdForEmailLabel}
              </label>
              <input
                id="profile-current-password"
                name="current_password"
                type="password"
                autoComplete="current-password"
                value={profileCurrentPassword}
                onChange={(e) => setProfileCurrentPassword(e.target.value)}
                required
                placeholder={appT.settings.profile.currentPwdPlaceholder}
                className="w-full rounded-xl border border-amber-500/40 bg-white/[0.06] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="profile-phone" className="text-slate-400 block mb-1 font-semibold">{appT.settings.profile.phoneLabel}</label>
              <input
                id="profile-phone"
                name="phone"
                type="text"
                autoComplete="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                placeholder={loginT?.phonePlaceholder || '+62 812 0000 0000'}
                className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="profile-role" className="text-slate-400 block mb-1 font-semibold">{appT.settings.profile.roleLabel}</label>
              <input
                id="profile-role"
                name="role"
                type="text"
                autoComplete="organization-title"
                value={profileForm.role}
                onChange={(e) => setProfileForm({ ...profileForm, role: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="text-slate-400 block mb-1 font-semibold">{appT.settings.profile.bioLabel}</label>
            <textarea
              id="profile-bio"
              name="bio"
              rows={2}
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={profileSaving}
            className="w-full rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 disabled:pointer-events-none transition-all cursor-pointer"
          >
            {profileSaving ? appT.common.saving : appT.settings.profile.saveBtn}
          </button>
        </form>
      </div>

      <div className="rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 backdrop-blur-xl space-y-5 shadow-xl">
        <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Lock size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{appT.settings.password.title}</h3>
            <p className="text-[11px] text-slate-400">{appT.settings.password.subtitle}</p>
          </div>
        </div>

        {passwordMsg && (
          <div className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
            passwordMsgType === 'error'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          }`}>
            {passwordMsgType === 'error' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
            <span>{passwordMsg}</span>
          </div>
        )}

        <form onSubmit={handleUpdatePassword} className="space-y-3.5 text-xs">
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={profileForm.email || ''}
            readOnly
            hidden
            aria-hidden="true"
            tabIndex={-1}
            className="hidden"
          />
          <div>
            <label htmlFor="pwd-current" className="text-slate-400 block mb-1 font-semibold">{appT.settings.password.currentLabel}</label>
            <input
              id="pwd-current"
              name="current_password"
              type="password"
              autoComplete="current-password"
              value={passwordForm.old}
              onChange={(e) => setPasswordForm({ ...passwordForm, old: e.target.value })}
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pwd-new" className="text-slate-400 block mb-1 font-semibold">{appT.settings.password.newLabel}</label>
            <input
              id="pwd-new"
              name="new_password"
              type="password"
              autoComplete="new-password"
              value={passwordForm.newPass}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPass: e.target.value })}
              placeholder={appT.settings.password.newPlaceholder}
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pwd-confirm" className="text-slate-400 block mb-1 font-semibold">{appT.settings.password.confirmLabel}</label>
            <input
              id="pwd-confirm"
              name="new_password_confirmation"
              type="password"
              autoComplete="new-password"
              value={passwordForm.confirm}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
              placeholder={appT.settings.password.confirmPlaceholder}
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 text-[11px] text-slate-400 space-y-1">
            <p className="font-semibold text-slate-300">{appT.settings.password.securityTitle}</p>
            <p className="flex items-center gap-1.5"><Check size={12} className="text-emerald-400" /> {appT.settings.password.rule1}</p>
            <p className="flex items-center gap-1.5"><Check size={12} className="text-emerald-400" /> {appT.settings.password.rule2}</p>
          </div>

          <button
            type="submit"
            disabled={passwordSaving}
            className="w-full rounded-xl bg-slate-800 border border-white/10 py-2.5 text-xs font-bold text-white hover:bg-slate-700 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 disabled:pointer-events-none transition-all cursor-pointer"
          >
            {passwordSaving ? appT.common.saving : appT.settings.password.submitBtn}
          </button>
        </form>
      </div>
    </div>
  );
}
