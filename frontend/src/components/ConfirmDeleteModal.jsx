import React from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

export default function ConfirmDeleteModal({
  open,
  title,
  message,
  confirmLabel,
  loading = false,
  error = '',
  onConfirm,
  onClose,
}) {
  const { appT } = useI18n();

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md print:hidden"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="modal-enter relative w-full max-w-sm overflow-hidden rounded-3xl border border-rose-500/30 bg-[#081026]/92 p-6 backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)] space-y-4 text-xs"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-rose-400">
            <AlertCircle size={18} />
            <h2 className="text-base font-bold text-white">{title}</h2>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label={appT.common.close}
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <p className="text-slate-300 leading-relaxed">{message}</p>
        {error && (
          <div role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-rose-200 font-medium">
            {error}
          </div>
        )}
        <div className="flex justify-end gap-3 pt-2 border-t border-white/[0.08]">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 font-semibold text-slate-300 hover:bg-white/[0.1] hover:text-white disabled:opacity-50 cursor-pointer"
          >
            {appT.common.cancel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="rounded-xl bg-rose-600 px-5 py-2 font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
          >
            {loading ? appT.common.saving : (confirmLabel || title)}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
