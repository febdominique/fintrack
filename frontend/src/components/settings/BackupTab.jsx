import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { localTodayStr } from '../../utils/helpers';
import { parseTransactionsCsv, rebaseCsvImportPreview } from '../../utils/csvImport';
import { validateBackupPayload } from '../../utils/backupValidation';
import { authService } from '../../services/authService';
import { stateService } from '../../services/stateService';
import { apiErrorMessage } from '../../services/api';
import { useI18n } from '../../i18n/I18nContext';
import PrivacyVerifyModal from '../PrivacyVerifyModal';

export default function BackupTab({ data, stateVersion, user, onStateReplaced, onAccountDeleted }) {
  const { appT, tr, timezone } = useI18n();

  const [backupNotice, setBackupNotice] = useState(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetPassword, setResetPassword] = useState('');
  const [resetPin, setResetPin] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const [importPreview, setImportPreview] = useState(null);
  const [importPin, setImportPin] = useState('');
  const [importPinError, setImportPinError] = useState('');
  const [importVerifying, setImportVerifying] = useState(false);
  const [importBaseVersion, setImportBaseVersion] = useState(null);

  const [showExportPrivacyModal, setShowExportPrivacyModal] = useState(false);

  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletePin, setDeletePin] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    const anyModalOpen = Boolean(importPreview) || showResetModal || showDeleteAccountModal;
    if (!anyModalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (importPreview && !importVerifying) setImportPreview(null);
      else if (showResetModal && !resetLoading) setShowResetModal(false);
      else if (showDeleteAccountModal && !deleteLoading) setShowDeleteAccountModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [importPreview, importVerifying, showResetModal, resetLoading, showDeleteAccountModal, deleteLoading]);

  const performExportBackup = () => {
    const backupData = {
      app: 'FinTrack',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      source_user_id: user?.id ?? null,
      user: {
        name: user?.name || '',
        email: user?.email || '',
        phone: user?.phone || '',
        role: user?.preferences?.role ?? '',
        bio: user?.preferences?.bio ?? '',
      },
      data,
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fintrack-backup-${localTodayStr(new Date(), timezone)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportBackup = () => {
    if (user?.privacy_mode) {
      setShowExportPrivacyModal(true);
      return;
    }
    performExportBackup();
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupNotice(null);
    if (file.size > 10 * 1024 * 1024) {
      setBackupNotice({ type: 'error', text: appT.settings.backup.fileTooLargeAlert });
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        const normalizedData = validateBackupPayload(parsed, appT.settings.backup.validation, { currentUserId: user?.id });
        setImportPin('');
        setImportPinError('');
        setImportBaseVersion(null);
        setImportPreview({
          isCsv: false,
          fileName: file.name,
          exportedAt: typeof parsed?.exportedAt === 'string' ? parsed.exportedAt : null,
          counts: {
            wallets: normalizedData.wallets.length,
            transactions: normalizedData.transactions.length,
            budgets: normalizedData.budgets.length,
            goals: normalizedData.goals.length,
          },
          normalizedData,
        });
      } catch (err) {
        setBackupNotice({ type: 'error', text: tr(appT.settings.backup.invalidFileAlert, { msg: err.message }) });
      }
    };
    reader.readAsText(file);
  };

  const handleImportCsv = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupNotice(null);
    if (file.size > 10 * 1024 * 1024) {
      setBackupNotice({ type: 'error', text: appT.settings.backup.fileTooLargeAlert });
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const rawCsvText = event.target.result;
        const result = parseTransactionsCsv(
          rawCsvText,
          data,
          user?.currency || 'IDR',
          appT.categories,
          appT.settings.backup.csvErrors
        );
        setImportPin('');
        setImportPinError('');
        setImportBaseVersion(null);
        setImportPreview({
          isCsv: true,
          rawCsvText,
          fileName: `${file.name} (+${result.addedCount} CSV)`,
          exportedAt: null,
          counts: {
            wallets: result.normalizedData.wallets.length,
            transactions: result.normalizedData.transactions.length,
            budgets: result.normalizedData.budgets.length,
            goals: result.normalizedData.goals.length,
          },
          normalizedData: result.normalizedData,
        });
      } catch (err) {
        setBackupNotice({ type: 'error', text: tr(appT.settings.backup.invalidFileAlert, { msg: err.message }) });
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmImportBackup = async () => {
    if (!importPreview || importVerifying) return;
    if (user?.has_pin && !/^\d{6}$/.test(importPin)) {
      setImportPinError(appT.settings.backup.pinRequired);
      return;
    }
    setImportVerifying(true);
    setImportPinError('');
    try {
      const allowEmpty = importPreview.normalizedData.transactions.length === 0;
      const targetVersion = importBaseVersion ?? stateVersion;
      const savedState = await stateService.save(
        importPreview.normalizedData,
        targetVersion,
        allowEmpty,
        user?.has_pin ? importPin : ''
      );
      onStateReplaced(savedState);
      setImportPreview(null);
      setImportPin('');
      setImportPinError('');
      setImportBaseVersion(null);
      setBackupNotice({ type: 'success', text: appT.settings.backup.importSuccessAlert });
    } catch (err) {
      if (err?.response?.status === 409 && err?.response?.data?.current_version) {
        const freshState = err.response.data.state;
        if (freshState) {
          onStateReplaced(freshState);
        }
        if (importPreview.isCsv) {
          try {
            const rebasedResult = rebaseCsvImportPreview(
              importPreview,
              err.response.data,
              user?.currency || 'IDR',
              appT.categories,
              appT.settings.backup.csvErrors
            );
            if (!rebasedResult) {
              setImportPreview(null);
              setImportBaseVersion(null);
              setImportPin('');
              setImportPinError('');
              setBackupNotice({
                type: 'error',
                text: apiErrorMessage(err, appT.api?.saveServerFailed || appT.settings.backup.pinMismatch),
              });
              return;
            }
            setImportBaseVersion(rebasedResult.nextVersion);
            setImportPreview((prev) => (prev ? {
              ...prev,
              counts: rebasedResult.nextPreview.counts,
              normalizedData: rebasedResult.nextPreview.normalizedData,
            } : prev));
            setImportPinError(
              appT.settings.backup.conflictCsvRebased
              || 'Data di server berubah dari sesi lain. Baris CSV sudah digabung ulang dengan data server terbaru—klik konfirmasi sekali lagi untuk menyimpan.'
            );
          } catch (mergeErr) {
            setImportPreview(null);
            setImportBaseVersion(null);
            setImportPin('');
            setImportPinError('');
            setBackupNotice({ type: 'error', text: mergeErr.message });
          }
        } else {
          setImportBaseVersion(err.response.data.current_version);
          setImportPinError(
            tr(
              appT.settings.backup.conflictJsonRetry
              || 'Data di server berubah ({wallets} dompet, {transactions} transaksi). Klik konfirmasi sekali lagi untuk tetap menimpa dengan cadangan JSON ini.',
              {
                wallets: freshState?.wallets?.length ?? 0,
                transactions: freshState?.transactions?.length ?? 0,
              }
            )
          );
        }
      } else {
        setImportPinError(apiErrorMessage(err, appT.api?.saveServerFailed || appT.settings.backup.pinMismatch));
      }
    } finally {
      setImportVerifying(false);
    }
  };

  const handleResetData = () => {
    setResetPassword('');
    setResetPin('');
    setResetError('');
    setShowResetModal(true);
  };

  const handleConfirmResetData = async (e) => {
    e.preventDefault();
    if (!resetPassword) {
      setResetError(appT.settings.backup.resetConfirmPwdErr);
      return;
    }
    if (user?.has_pin && !/^\d{6}$/.test(resetPin)) {
      setResetError(appT.settings.backup.pinVerifyRequired || appT.settings.backup.pinMismatch);
      return;
    }
    setResetLoading(true);
    setResetError('');
    try {
      const fresh = await stateService.reset(resetPassword, user?.has_pin ? resetPin : '');
      onStateReplaced(fresh);
      setShowResetModal(false);
      setResetPassword('');
      setResetPin('');
    } catch (err) {
      setResetError(apiErrorMessage(err, appT.settings.backup.resetFailedErr));
    } finally {
      setResetLoading(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!deletePassword) {
      setDeleteError(appT.settings.backup.resetConfirmPwdErr);
      return;
    }
    if (user?.has_pin && !/^\d{6}$/.test(deletePin)) {
      setDeleteError(appT.settings.backup.pinVerifyRequired || appT.settings.backup.pinMismatch);
      return;
    }
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await authService.deleteAccount(deletePassword, user?.has_pin ? deletePin : '');
      setShowDeleteAccountModal(false);
      setDeletePassword('');
      setDeletePin('');
      if (onAccountDeleted) onAccountDeleted();
    } catch (err) {
      setDeleteError(apiErrorMessage(err, appT.settings.backup.deletePwdErr));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="page-enter space-y-6">
      {backupNotice && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
            backupNotice.type === 'error'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {backupNotice.type === 'error' ? <AlertCircle size={15} className="shrink-0" /> : <CheckCircle2 size={15} className="shrink-0" />}
            <span>{backupNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBackupNotice(null)}
            aria-label={appT.common.close}
            className="rounded-lg p-1 opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 backdrop-blur-xl space-y-4 shadow-xl">
          <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <Download size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{appT.settings.backup.exportTitle}</h3>
              <p className="text-[11px] text-slate-400">{appT.settings.backup.exportSubtitle}</p>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">{appT.settings.backup.exportDesc}</p>

          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 py-3 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
          >
            <Download size={15} />
            <span>{appT.settings.backup.exportBtn}</span>
          </button>
        </div>

        <div className="rounded-3xl border border-white/[0.11] bg-[#081026]/78 p-6 backdrop-blur-xl space-y-4 shadow-xl">
          <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30">
              <Upload size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{appT.settings.backup.importTitle}</h3>
              <p className="text-[11px] text-slate-400">{appT.settings.backup.importSubtitle}</p>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">{appT.settings.backup.importDesc}</p>

          <div className="space-y-2.5">
            <label className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-white/5 py-3 text-xs font-bold text-slate-300 hover:bg-white/10 hover:border-blue-400 hover:text-white transition-all cursor-pointer">
              <Upload size={15} />
              <span>{appT.settings.backup.importBtn}</span>
              <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
            </label>
            <label className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-500/30 bg-emerald-500/5 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/15 hover:border-emerald-400 hover:text-white transition-all cursor-pointer">
              <FileSpreadsheet size={15} />
              <span>{appT.settings.backup.importCsvBtn || 'Impor Transaksi CSV'}</span>
              <input type="file" accept=".csv,text/csv" onChange={handleImportCsv} className="hidden" />
            </label>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-rose-500/25 bg-rose-500/5 p-6 backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <RefreshCw size={17} className="text-rose-400" /> {appT.settings.backup.dangerResetTitle}
          </h3>
          <p className="text-xs text-slate-400 mt-1">{appT.settings.backup.dangerResetDesc}</p>
        </div>
        <button
          type="button"
          onClick={handleResetData}
          className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-600/25 hover:bg-rose-700 hover:scale-105 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
        >
          {appT.settings.backup.dangerResetBtn}
        </button>
      </div>

      <div className="rounded-3xl border border-rose-500/35 bg-rose-950/20 p-6 backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Trash2 size={17} className="text-rose-400" /> {appT.settings.backup.dangerDeleteTitle}
          </h3>
          <p className="text-xs text-slate-400 mt-1">{appT.settings.backup.dangerDeleteDesc}</p>
        </div>
        <button
          type="button"
          onClick={() => { setDeletePassword(''); setDeletePin(''); setDeleteError(''); setShowDeleteAccountModal(true); }}
          className="rounded-xl border border-rose-500/50 bg-rose-600/20 px-5 py-2.5 text-xs font-bold text-rose-200 hover:bg-rose-600 hover:text-white transition-all whitespace-nowrap cursor-pointer"
        >
          {appT.settings.backup.dangerDeleteBtn}
        </button>
      </div>

      {importPreview && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onMouseDown={(e) => e.target === e.currentTarget && !importVerifying && setImportPreview(null)}
        >
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-amber-500/30 bg-[#081026]/92 backdrop-blur-2xl p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-amber-400">
                <Upload size={18} />
                <h2 className="text-base font-bold text-white">{appT.settings.backup.importModalTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                disabled={importVerifying}
                aria-label={appT.common.close}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <p className="text-slate-300 leading-relaxed">
              {tr(appT.settings.backup.importModalWarn, { file: importPreview.fileName })}
            </p>
            <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
              <div>
                <span className="text-slate-400 block">{appT.settings.backup.walletsCount}</span>
                <span className="text-sm font-bold text-white">{importPreview.counts.wallets}</span>
              </div>
              <div>
                <span className="text-slate-400 block">{appT.settings.backup.txCount}</span>
                <span className="text-sm font-bold text-white">{importPreview.counts.transactions}</span>
              </div>
              <div>
                <span className="text-slate-400 block">{appT.settings.backup.budgetsCount}</span>
                <span className="text-sm font-bold text-white">{importPreview.counts.budgets}</span>
              </div>
              <div>
                <span className="text-slate-400 block">{appT.settings.backup.goalsCount}</span>
                <span className="text-sm font-bold text-white">{importPreview.counts.goals}</span>
              </div>
            </div>
            {importPreview.exportedAt && (
              <p className="text-[11px] text-slate-400">{tr(appT.settings.backup.exportedAt, { date: importPreview.exportedAt })}</p>
            )}
            {user?.has_pin && (
              <div>
                <label htmlFor="import-backup-pin" className="mb-1.5 block font-semibold text-slate-300">
                  {appT.settings.backup.pinLabel}
                </label>
                <input
                  id="import-backup-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="one-time-code"
                  value={importPin}
                  onChange={(e) => {
                    setImportPin(e.target.value.replace(/\D/g, ''));
                    if (importPinError) setImportPinError('');
                  }}
                  placeholder="••••••"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-center tracking-[0.4em] font-bold text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                />
                {importPinError && <p className="mt-1.5 text-[11px] font-semibold text-rose-400">{importPinError}</p>}
              </div>
            )}
            {!user?.has_pin && importPinError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] font-semibold text-rose-300">
                {importPinError}
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={importVerifying}
                onClick={() => setImportPreview(null)}
                className="rounded-xl border border-white/10 px-4 py-2 font-semibold text-slate-300 hover:bg-white/5 disabled:opacity-60 cursor-pointer"
              >
                {appT.common.cancel}
              </button>
              <button
                type="button"
                disabled={importVerifying}
                onClick={handleConfirmImportBackup}
                className="rounded-xl bg-amber-600 px-5 py-2 font-bold text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
              >
                {importVerifying ? appT.settings.backup.pinVerifying : appT.settings.backup.importConfirmBtn}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {showResetModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onMouseDown={(e) => e.target === e.currentTarget && !resetLoading && setShowResetModal(false)}
        >
          <form
            onSubmit={handleConfirmResetData}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-rose-500/30 bg-[#081026]/92 backdrop-blur-2xl p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-rose-400">
                <AlertCircle size={18} />
                <h2 className="text-base font-bold text-white">{appT.settings.backup.resetModalTitle}</h2>
              </div>
              <button
                type="button"
                disabled={resetLoading}
                onClick={() => setShowResetModal(false)}
                aria-label={appT.common.close}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <p className="text-slate-300 leading-relaxed">{appT.settings.backup.resetModalDesc}</p>
            {resetError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-300">{resetError}</div>
            )}
            <div>
              <label htmlFor="reset-password" className="mb-1.5 block font-semibold text-slate-300">{appT.settings.backup.accountPwdLabel}</label>
              <input
                id="reset-password"
                type="password"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                required
                autoFocus
                placeholder={appT.settings.backup.accountPwdPlaceholder}
                className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-xs text-white placeholder-slate-500 focus:border-rose-500 focus:outline-none"
              />
            </div>
            {user?.has_pin && (
              <div>
                <label htmlFor="reset-pin" className="mb-1.5 block font-semibold text-slate-300">{appT.settings.backup.pinLabel}</label>
                <input
                  id="reset-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="one-time-code"
                  value={resetPin}
                  onChange={(e) => setResetPin(e.target.value.replace(/\D/g, ''))}
                  required
                  placeholder="••••••"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-center tracking-[0.4em] font-bold text-xs text-white placeholder-slate-500 focus:border-rose-500 focus:outline-none"
                />
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={resetLoading}
                onClick={() => setShowResetModal(false)}
                className="rounded-xl border border-white/10 px-4 py-2 font-semibold text-slate-300 hover:bg-white/5 cursor-pointer"
              >
                {appT.common.cancel}
              </button>
              <button
                type="submit"
                disabled={resetLoading}
                className="rounded-xl bg-rose-600 px-5 py-2 font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {resetLoading ? appT.settings.backup.resetting : appT.settings.backup.resetConfirmBtn}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {showDeleteAccountModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onMouseDown={(e) => e.target === e.currentTarget && !deleteLoading && setShowDeleteAccountModal(false)}
        >
          <form
            onSubmit={handleDeleteAccount}
            className="w-full max-w-md rounded-3xl border border-rose-500/30 bg-[#081026]/92 backdrop-blur-2xl p-6 shadow-2xl space-y-4 text-xs text-slate-300"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{appT.settings.backup.deleteModalTitle}</h3>
              <button
                type="button"
                disabled={deleteLoading}
                onClick={() => setShowDeleteAccountModal(false)}
                aria-label={appT.common.close}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <p className="text-slate-300 leading-relaxed">{appT.settings.backup.deleteModalDesc}</p>
            {deleteError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-rose-300">{deleteError}</div>
            )}
            <div>
              <label htmlFor="delete-account-password" className="mb-1.5 block font-semibold text-slate-300">{appT.settings.backup.accountPwdLabel}</label>
              <input
                id="delete-account-password"
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                required
                autoFocus
                placeholder={appT.settings.backup.accountPwdPlaceholder}
                className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-xs text-white placeholder-slate-500 focus:border-rose-500 focus:outline-none"
              />
            </div>
            {user?.has_pin && (
              <div>
                <label htmlFor="delete-account-pin" className="mb-1.5 block font-semibold text-slate-300">{appT.settings.backup.pinLabel}</label>
                <input
                  id="delete-account-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="one-time-code"
                  value={deletePin}
                  onChange={(e) => setDeletePin(e.target.value.replace(/\D/g, ''))}
                  required
                  placeholder="••••••"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-center tracking-[0.4em] font-bold text-xs text-white placeholder-slate-500 focus:border-rose-500 focus:outline-none"
                />
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleteLoading}
                onClick={() => setShowDeleteAccountModal(false)}
                className="rounded-xl border border-white/10 px-4 py-2 font-semibold text-slate-300 hover:bg-white/5 cursor-pointer"
              >
                {appT.common.cancel}
              </button>
              <button
                type="submit"
                disabled={deleteLoading}
                className="rounded-xl bg-rose-600 px-5 py-2 font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {deleteLoading ? appT.settings.backup.deleting : appT.settings.backup.deleteConfirmBtn}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      <PrivacyVerifyModal
        open={showExportPrivacyModal}
        user={user}
        onVerified={() => {
          setShowExportPrivacyModal(false);
          performExportBackup();
        }}
        onClose={() => setShowExportPrivacyModal(false)}
      />
    </div>
  );
}
