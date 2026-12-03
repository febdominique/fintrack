import React, { Suspense, lazy, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { pageLoaders, prefetchAllPages } from '../utils/pageLoaders';

const Dashboard = lazy(pageLoaders.Dashboard);
const Transactions = lazy(pageLoaders.Transaksi);
const Wallets = lazy(pageLoaders.Dompet);
const Budgets = lazy(pageLoaders.Anggaran);
const Goals = lazy(pageLoaders['Target Tabungan']);
const Reports = lazy(pageLoaders.Laporan);
const Settings = lazy(pageLoaders.Pengaturan);
const Help = lazy(pageLoaders.Bantuan);
import { AlertCircle, Target, SlidersHorizontal, X, Tag } from 'lucide-react';
import { getCurrencySymbol, getEditableAmountStep, normalizeEditableAmount } from '../utils/helpers';
import { stateService } from '../services/stateService';
import { apiErrorMessage } from '../services/api';
import { useI18n } from '../i18n/I18nContext';

export default function AppPage({ active, data, stateVersion = 1, totals, onAdd, onEdit, onDelete, setActive, user, setUser, onStateReplaced, onAccountDeleted, commitGranularState, runGranularAction }) {
  const { appT, translateCategory } = useI18n();

  // State modal Anggaran & Target Tabungan
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);

  const [budgetForm, setBudgetForm] = useState({ category: '', limit: '' });
  const [editingBudgetId, setEditingBudgetId] = useState(null);
  const [budgetSaving, setBudgetSaving] = useState(false);
  const [budgetError, setBudgetError] = useState('');

  // State Form Target Tabungan
  const [goalForm, setGoalForm] = useState({ title: '', target: '', current: '' });
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [goalSaving, setGoalSaving] = useState(false);
  const [goalError, setGoalError] = useState('');

  // Modal konfirmasi hapus Anggaran / Target Tabungan
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    return prefetchAllPages();
  }, []);

  useEffect(() => {
    if (!showBudgetModal && !showGoalModal && !pendingDelete) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (pendingDelete && !deleteLoading) {
        setPendingDelete(null);
        setDeleteError('');
      }
      else if (showBudgetModal && !budgetSaving) setShowBudgetModal(false);
      else if (showGoalModal && !goalSaving) setShowGoalModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBudgetModal, showGoalModal, pendingDelete, budgetSaving, goalSaving, deleteLoading]);

  // Handler Anggaran (CRUD Granular)
  const editingBudget = editingBudgetId !== null
    ? (data.budgets || []).find((b) => String(b.id) === String(editingBudgetId))
    : null;
  const editingGoal = editingGoalId !== null
    ? (data.goals || []).find((g) => String(g.id) === String(editingGoalId))
    : null;
  const budgetStep = getEditableAmountStep(budgetForm.limit, editingBudget?.limit, user?.currency);
  const goalTargetStep = getEditableAmountStep(goalForm.target, editingGoal?.target, user?.currency);
  const goalCurrentStep = getEditableAmountStep(goalForm.current, editingGoal?.current, user?.currency);

  const handleAddBudget = async (e) => {
    e.preventDefault();
    if (budgetSaving) return;
    const cleanCategory = String(budgetForm.category || '').trim();
    if (!cleanCategory) return;
    setBudgetError('');
    const limitNum = normalizeEditableAmount(budgetForm.limit, editingBudget?.limit, user?.currency);
    const existingList = data.budgets || [];
    const targetLower = cleanCategory.toLowerCase();

    const otherSameCat = editingBudgetId !== null
      ? existingList.find((b) => String(b.id) !== String(editingBudgetId) && (b.category || '').trim().toLowerCase() === targetLower)
      : null;
    if (editingBudgetId !== null && otherSameCat) {
      setBudgetError(appT.budgets.duplicateAlert);
      return;
    }
    const sameCat = existingList.find((b) => (b.category || '').trim().toLowerCase() === targetLower);

    const targetUpdate = editingBudgetId !== null
      ? existingList.find((b) => String(b.id) === String(editingBudgetId))
      : sameCat;

    setBudgetSaving(true);
    try {
      let savedBudget = null;
      let nextVersion = null;
      await runGranularAction(async () => {
        const res = targetUpdate
          ? await stateService.updateBudget(targetUpdate.id, {
              category: cleanCategory,
              limit: limitNum,
            })
          : await stateService.createBudget({
              category: cleanCategory,
              limit: limitNum,
            });
        savedBudget = res.item;
        nextVersion = res.stateVersion;
      });
      commitGranularState((d) => {
        const list = d.budgets || [];
        const updated = targetUpdate
          ? list.map((b) => (String(b.id) === String(targetUpdate.id) ? savedBudget : b))
          : [...list, savedBudget];
        return { ...d, budgets: updated };
      }, nextVersion);
      setBudgetForm({ category: '', limit: '' });
      setEditingBudgetId(null);
      setBudgetError('');
      setShowBudgetModal(false);
    } catch (err) {
      setBudgetError(apiErrorMessage(err, appT.api.saveServerFailed));
    } finally {
      setBudgetSaving(false);
    }
  };

  const handleDeleteBudget = (id) => {
    setDeleteError('');
    setPendingDelete({
      type: 'budget',
      id,
      title: appT.budgets.deleteTitle,
      message: appT.budgets.confirmDelete,
    });
  };

  // Handler Target Tabungan (CRUD Granular)
  const handleSaveGoal = async (e) => {
    e.preventDefault();
    if (goalSaving) return;
    setGoalError('');
    const targetNum = normalizeEditableAmount(goalForm.target, editingGoal?.target, user?.currency);
    const currentNum = normalizeEditableAmount(goalForm.current, editingGoal?.current, user?.currency);
    if (currentNum > targetNum) {
      setGoalError(appT.goals.exceedAlert);
      return;
    }

    const isEdit = Boolean(editingGoalId);
    setGoalSaving(true);
    try {
      let savedGoal = null;
      let nextVersion = null;
      await runGranularAction(async () => {
        const payload = {
          title: String(goalForm.title || '').trim(),
          target: targetNum,
          current: currentNum,
        };
        const res = isEdit
          ? await stateService.updateGoal(editingGoalId, payload)
          : await stateService.createGoal(payload);
        savedGoal = res.item;
        nextVersion = res.stateVersion;
      });
      commitGranularState((d) => {
        const list = d.goals || [];
        const updated = isEdit
          ? list.map((g) => (String(g.id) === String(editingGoalId) ? savedGoal : g))
          : [...list, savedGoal];
        return { ...d, goals: updated };
      }, nextVersion);
      setGoalForm({ title: '', target: '', current: '' });
      setEditingGoalId(null);
      setGoalError('');
      setShowGoalModal(false);
    } catch (err) {
      setGoalError(apiErrorMessage(err, appT.api.saveServerFailed));
    } finally {
      setGoalSaving(false);
    }
  };

  const handleOpenEditGoal = (goal) => {
    setEditingGoalId(goal.id);
    setGoalForm({ title: goal.title, target: goal.target, current: goal.current });
    setGoalError('');
    setShowGoalModal(true);
  };

  const handleDeleteGoal = (id) => {
    setDeleteError('');
    setPendingDelete({
      type: 'goal',
      id,
      title: appT.goals.deleteTitle,
      message: appT.goals.confirmDelete,
    });
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || deleteLoading) return;
    const { type, id } = pendingDelete;
    setDeleteLoading(true);
    setDeleteError('');
    try {
      let nextVersion = null;
      await runGranularAction(async () => {
        const res = type === 'budget'
          ? await stateService.deleteBudget(id)
          : await stateService.deleteGoal(id);
        nextVersion = res.stateVersion;
      });
      commitGranularState((d) => (
        type === 'budget'
          ? { ...d, budgets: (d.budgets || []).filter((b) => String(b.id) !== String(id)) }
          : { ...d, goals: (d.goals || []).filter((g) => String(g.id) !== String(id)) }
      ), nextVersion);
      setPendingDelete(null);
      setDeleteError('');
    } catch (err) {
      setDeleteError(apiErrorMessage(err, appT.api.saveServerFailed));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <>
      <Suspense fallback={<div className="py-12 text-center text-xs text-slate-400">{appT.common.loadingPage}</div>}>
        <div key={active} className="page-enter space-y-6">
          {/* 📊 DASHBOARD */}
          {active === 'Dashboard' && (
            <Dashboard
              data={data}
              setActive={setActive}
              paydayCycle={user?.payday_cycle || 25}
              notifyBudget80={user?.preferences?.notify_budget_80 ?? true}
              notifyLowBalance={user?.preferences?.notify_low_balance ?? true}
            />
          )}

          {/* 📝 TRANSAKSI */}
          {active === 'Transaksi' && (
            <Transactions
              data={data}
              totals={totals}
              onOpenAddModal={onAdd}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          )}

          {/* 💳 DOMPET */}
          {active === 'Dompet' && (
            <Wallets
              data={data}
              commitGranularState={commitGranularState}
              runGranularAction={runGranularAction}
            />
          )}

          {/* 🎯 ANGGARAN */}
          {active === 'Anggaran' && (
            <Budgets
              data={data}
              paydayCycle={String(user?.payday_cycle || 25)}
              notifyBudget80={user?.preferences?.notify_budget_80 ?? true}
              ratios={{
                needs: user?.preferences?.ratio_needs ?? 50,
                wants: user?.preferences?.ratio_wants ?? 30,
                savings: user?.preferences?.ratio_savings ?? 20,
              }}
              onOpenBudgetModal={() => {
                setEditingBudgetId(null);
                setBudgetForm({ category: '', limit: '' });
                setBudgetError('');
                setShowBudgetModal(true);
              }}
              onApplySuggestion={(category, limit) => {
                const existing = (data.budgets || []).find(
                  (b) => String(b.category || '').trim().toLowerCase() === String(category).trim().toLowerCase()
                );
                setEditingBudgetId(existing?.id ?? null);
                setBudgetForm({ category, limit: String(limit) });
                setBudgetError('');
                setShowBudgetModal(true);
              }}
              onEditBudget={(b) => {
                setEditingBudgetId(b.id ?? null);
                setBudgetForm({ category: b.category, limit: b.limit });
                setBudgetError('');
                setShowBudgetModal(true);
              }}
              onDeleteBudget={handleDeleteBudget}
            />
          )}

          {/* 🚀 TARGET TABUNGAN */}
          {active === 'Target Tabungan' && (
            <Goals
              data={data}
              onOpenCreateGoal={() => {
                setEditingGoalId(null);
                setGoalForm({ title: '', target: '', current: '' });
                setGoalError('');
                setShowGoalModal(true);
              }}
              onOpenEditGoal={handleOpenEditGoal}
              onDeleteGoal={handleDeleteGoal}
            />
          )}

          {/* 📈 LAPORAN KEUANGAN */}
          {active === 'Laporan' && (
            <Reports data={data} user={user} paydayCycle={user?.payday_cycle || 25} />
          )}

          {/* ⚙️ PENGATURAN */}
          {active === 'Pengaturan' && (
            <Settings
              data={data}
              stateVersion={stateVersion}
              user={user}
              setUser={setUser}
              onStateReplaced={onStateReplaced}
              onAccountDeleted={onAccountDeleted}
            />
          )}

          {/* ❓ BANTUAN */}
          {active === 'Bantuan' && (
            <Help setActive={setActive} />
          )}
        </div>
      </Suspense>

      {/* MODAL ANGGARAN */}
      {showBudgetModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md transition-all duration-300 print:hidden"
          onMouseDown={e => e.target === e.currentTarget && !budgetSaving && setShowBudgetModal(false)}
        >
          <form
            onSubmit={handleAddBudget}
            className="modal-enter relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-white/[0.14] bg-[#081026]/92 backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all duration-300"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent" />
            <div className="relative border-b border-white/[0.08] bg-gradient-to-br from-cyan-500/12 via-blue-600/12 to-indigo-600/10 p-6 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/15 text-cyan-300">
                    <SlidersHorizontal size={17} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight">
                      {editingBudgetId !== null
                        ? (appT.budgets.modalEditTitle || appT.budgets.modalTitle)
                        : appT.budgets.modalTitle}
                    </h2>
                    <p className="text-xs text-slate-300/80">
                      {appT.budgets.modalSubtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBudgetModal(false)}
                  disabled={budgetSaving}
                  aria-label={appT.common.close}
                  className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              {/* Quick Category Selector Pills */}
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-white/[0.04] p-1.5 backdrop-blur-md border border-white/12">
                {['Makanan', 'Transportasi', 'Belanja'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBudgetForm(f => ({ ...f, category: cat }))}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                      budgetForm.category === cat
                        ? 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-slate-950 shadow-md font-extrabold scale-[1.02]'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span>{translateCategory(cat)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Form Body */}
            <div className="p-6 space-y-4 text-xs">
              {budgetError && (
                <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-rose-200 font-medium">
                  {budgetError}
                </div>
              )}
              {/* Batas Limit Maksimal */}
              <div>
                <label htmlFor="budget-limit" className="mb-1.5 block font-semibold text-slate-200">
                  {appT.budgets.limitFieldLabel}
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 font-bold text-slate-400">{getCurrencySymbol()}</span>
                  <input
                    id="budget-limit"
                    type="number"
                    step={budgetStep}
                    min={budgetStep}
                    value={budgetForm.limit}
                    onChange={e => setBudgetForm({ ...budgetForm, limit: e.target.value })}
                    required
                    placeholder={appT.budgets.limitPlaceholder}
                    className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-11 pr-4 py-3 font-semibold text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Pilih Kategori */}
              <div>
                <label htmlFor="budget-category" className="mb-1.5 block font-semibold text-slate-200">
                  {appT.budgets.categoryFieldLabel}
                </label>
                <div className="relative flex items-center">
                  <Tag size={16} className="absolute left-4 text-slate-400 pointer-events-none" aria-hidden="true" />
                  <input
                    id="budget-category"
                    type="text"
                    maxLength={80}
                    required
                    value={budgetForm.category}
                    onChange={e => setBudgetForm({ ...budgetForm, category: e.target.value })}
                    placeholder={appT.budgets.categoryFieldLabel}
                    className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-11 pr-4 py-3 font-medium text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  disabled={budgetSaving}
                  onClick={() => setShowBudgetModal(false)}
                  className="rounded-xl border border-white/12 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.1] hover:text-white disabled:opacity-50 transition-all cursor-pointer"
                >
                  {appT.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={budgetSaving}
                  className="rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-6 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
                >
                  {budgetSaving ? appT.common.saving : appT.budgets.saveBtn}
                </button>
              </div>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* MODAL TARGET TABUNGAN */}
      {showGoalModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md transition-all duration-300 print:hidden"
          onMouseDown={e => e.target === e.currentTarget && !goalSaving && setShowGoalModal(false)}
        >
          <form
            onSubmit={handleSaveGoal}
            className="modal-enter relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-white/[0.14] bg-[#081026]/92 backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all duration-300"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent" />
            <div className="relative border-b border-white/[0.08] bg-gradient-to-br from-cyan-500/12 via-blue-600/12 to-indigo-600/10 p-6 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/15 text-cyan-300">
                    <Target size={17} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight">
                      {editingGoalId ? appT.goals.modalEditTitle : appT.goals.modalCreateTitle}
                    </h2>
                    <p className="text-xs text-slate-300/80">
                      {appT.goals.modalSubtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGoalModal(false)}
                  disabled={goalSaving}
                  aria-label={appT.common.close}
                  className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              {/* Quick Preset Pills for Common Targets */}
              <div className="mt-5 grid grid-cols-4 gap-1.5 rounded-2xl bg-white/[0.04] p-1.5 backdrop-blur-md border border-white/12 text-[11px]">
                {appT.goals.presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGoalForm(f => ({ ...f, title: preset }))}
                    className={`flex items-center justify-center py-2 rounded-xl font-semibold transition-all duration-200 cursor-pointer ${
                      goalForm.title === preset
                        ? 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-slate-950 shadow-md font-extrabold scale-[1.02]'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span>{preset}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Form Body */}
            <div className="p-6 space-y-4 text-xs">
              {goalError && (
                <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-rose-200 font-medium">
                  {goalError}
                </div>
              )}
              {/* Nama Target Impian */}
              <div>
                <label htmlFor="goal-title" className="mb-1.5 block font-semibold text-slate-200">
                  {appT.goals.nameFieldLabel}
                </label>
                <div className="relative flex items-center">
                  <Target size={16} className="absolute left-4 text-slate-400 pointer-events-none" aria-hidden="true" />
                  <input
                    id="goal-title"
                    type="text"
                    value={goalForm.title}
                    onChange={e => setGoalForm({ ...goalForm, title: e.target.value })}
                    required
                    placeholder={appT.goals.namePlaceholder}
                    className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-11 pr-4 py-3 font-medium text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all"
                  />
                </div>
              </div>

              {/* Target Nominal (Rp) */}
              <div>
                <label htmlFor="goal-target" className="mb-1.5 block font-semibold text-slate-200">
                  {appT.goals.targetFieldLabel}
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 font-bold text-slate-400">{getCurrencySymbol()}</span>
                  <input
                    id="goal-target"
                    type="number"
                    step={goalTargetStep}
                    min={goalTargetStep}
                    value={goalForm.target}
                    onChange={e => setGoalForm({ ...goalForm, target: e.target.value })}
                    required
                    placeholder="15000000"
                    className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-11 pr-4 py-3 font-semibold text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Dana Terkumpul Saat Ini (Rp) */}
              <div>
                <label htmlFor="goal-current" className="mb-1.5 block font-semibold text-slate-200">
                  {appT.goals.currentFieldLabel}
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 font-bold text-slate-400">{getCurrencySymbol()}</span>
                  <input
                    id="goal-current"
                    type="number"
                    step={goalCurrentStep}
                    min="0"
                    max={goalForm.target || undefined}
                    value={goalForm.current}
                    onChange={e => setGoalForm({ ...goalForm, current: e.target.value })}
                    placeholder="0"
                    className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-11 pr-4 py-3 font-semibold text-white placeholder-slate-400 hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  disabled={goalSaving}
                  onClick={() => setShowGoalModal(false)}
                  className="rounded-xl border border-white/12 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.1] hover:text-white disabled:opacity-50 transition-all cursor-pointer"
                >
                  {appT.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={goalSaving}
                  className="rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-6 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
                >
                  {goalSaving ? appT.common.saving : appT.goals.saveBtn}
                </button>
              </div>
            </div>
          </form>
        </div>,
        document.body
      )}
      {/* MODAL KONFIRMASI HAPUS ANGGARAN / TARGET */}
      {pendingDelete && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md print:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !deleteLoading) {
              setPendingDelete(null);
              setDeleteError('');
            }
          }}
        >
          <div className="modal-enter relative w-full max-w-sm overflow-hidden rounded-3xl border border-rose-500/30 bg-[#081026]/92 p-6 backdrop-blur-2xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)] space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-rose-400">
                <AlertCircle size={18} />
                <h2 className="text-base font-bold text-white">{pendingDelete.title}</h2>
              </div>
              <button
                type="button"
                disabled={deleteLoading}
                onClick={() => { setPendingDelete(null); setDeleteError(''); }}
                aria-label={appT.common.close}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <p className="text-slate-300 leading-relaxed">{pendingDelete.message}</p>
            {deleteError && (
              <div role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-rose-200 font-medium">
                {deleteError}
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                disabled={deleteLoading}
                onClick={() => { setPendingDelete(null); setDeleteError(''); }}
                className="rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 font-semibold text-slate-300 hover:bg-white/[0.1] hover:text-white disabled:opacity-50 cursor-pointer"
              >
                {appT.common.cancel}
              </button>
              <button
                type="button"
                disabled={deleteLoading}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-5 py-2 font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {deleteLoading ? appT.common.saving : pendingDelete.title}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
