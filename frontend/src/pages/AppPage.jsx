import React, { Suspense, lazy, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const Dashboard = lazy(() => import('./Dashboard'));
const Transactions = lazy(() => import('./Transactions'));
const Wallets = lazy(() => import('./Wallets'));
const Budgets = lazy(() => import('./Budgets'));
const Goals = lazy(() => import('./Goals'));
const Reports = lazy(() => import('./Reports'));
const Settings = lazy(() => import('./Settings'));
const Help = lazy(() => import('./Help'));
import { Target, SlidersHorizontal, X, Tag } from 'lucide-react';
import { getCurrencySymbol, getCurrencyStep, normalizeAmountInput } from '../utils/helpers';
import { categoryOptions } from '../utils/constants';
import { stateService } from '../services/stateService';
import { apiErrorMessage } from '../services/api';
import { useI18n } from '../i18n/I18nContext';

export default function AppPage({ active, data, stateVersion = 1, totals, onAdd, onEdit, onDelete, setActive, user, setUser, onStateReplaced, onAccountDeleted, commitGranularState, runGranularAction }) {
  const { appT, translateCategory } = useI18n();

  // State modal Anggaran & Target Tabungan
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);

  const [budgetForm, setBudgetForm] = useState({ category: 'Makanan', limit: '' });
  const [editingBudgetId, setEditingBudgetId] = useState(null);
  const [budgetSaving, setBudgetSaving] = useState(false);

  // State Form Target Tabungan
  const [goalForm, setGoalForm] = useState({ title: '', target: '', current: '' });
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [goalSaving, setGoalSaving] = useState(false);

  useEffect(() => {
    if (!showBudgetModal && !showGoalModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (showBudgetModal && !budgetSaving) setShowBudgetModal(false);
      if (showGoalModal && !goalSaving) setShowGoalModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBudgetModal, showGoalModal, budgetSaving, goalSaving]);

  // Handler Anggaran (CRUD Granular)
  const handleAddBudget = async (e) => {
    e.preventDefault();
    if (budgetSaving) return;
    const limitNum = normalizeAmountInput(budgetForm.limit, user?.currency);
    const existingList = data.budgets || [];
    const targetLower = (budgetForm.category || '').trim().toLowerCase();

    const otherSameCat = editingBudgetId !== null
      ? existingList.find((b) => String(b.id) !== String(editingBudgetId) && (b.category || '').trim().toLowerCase() === targetLower)
      : null;
    if (editingBudgetId !== null && otherSameCat) {
      alert(appT.budgets.duplicateAlert);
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
              category: budgetForm.category,
              limit: limitNum,
            })
          : await stateService.createBudget({
              category: budgetForm.category,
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
      setBudgetForm({ category: 'Makanan', limit: '' });
      setEditingBudgetId(null);
      setShowBudgetModal(false);
    } catch (err) {
      alert(apiErrorMessage(err, appT.api.saveServerFailed));
    } finally {
      setBudgetSaving(false);
    }
  };

  const handleDeleteBudget = async (id) => {
    if (!window.confirm(appT.budgets.confirmDelete)) return;
    try {
      let nextVersion = null;
      await runGranularAction(async () => {
        const res = await stateService.deleteBudget(id);
        nextVersion = res.stateVersion;
      });
      commitGranularState((d) => ({
        ...d,
        budgets: (d.budgets || []).filter((b) => String(b.id) !== String(id)),
      }), nextVersion);
    } catch {
      // error sudah ditampilkan di serverErrorNotice
    }
  };

  // Handler Target Tabungan (CRUD Granular)
  const handleSaveGoal = async (e) => {
    e.preventDefault();
    if (goalSaving) return;
    const targetNum = normalizeAmountInput(goalForm.target, user?.currency);
    const currentNum = normalizeAmountInput(goalForm.current, user?.currency);
    if (currentNum > targetNum) {
      alert(appT.goals.exceedAlert);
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
      setShowGoalModal(false);
    } catch (err) {
      alert(apiErrorMessage(err, appT.api.saveServerFailed));
    } finally {
      setGoalSaving(false);
    }
  };

  const handleOpenEditGoal = (goal) => {
    setEditingGoalId(goal.id);
    setGoalForm({ title: goal.title, target: goal.target, current: goal.current });
    setShowGoalModal(true);
  };

  const handleDeleteGoal = async (id) => {
    if (!window.confirm(appT.goals.confirmDelete)) return;
    try {
      let nextVersion = null;
      await runGranularAction(async () => {
        const res = await stateService.deleteGoal(id);
        nextVersion = res.stateVersion;
      });
      commitGranularState((d) => ({
        ...d,
        goals: (d.goals || []).filter((g) => String(g.id) !== String(id)),
      }), nextVersion);
    } catch {
      // error sudah ditampilkan di serverErrorNotice
    }
  };

  return (
    <div className="space-y-6 transition-all duration-500 ease-out">
      {/* 📊 DASHBOARD */}
      {active === 'Dashboard' && (
        <Suspense fallback={<div className="py-12 text-center text-xs text-slate-400">{appT.common.loadingDashboard}</div>}>
          <Dashboard
            data={data}
            onAdd={onAdd}
            setActive={setActive}
            paydayCycle={user?.payday_cycle || 25}
            notifyBudget80={user?.preferences?.notify_budget_80 ?? true}
            notifyLowBalance={user?.preferences?.notify_low_balance ?? true}
          />
        </Suspense>
      )}

      {/* 📝 TRANSAKSI */}
      {active === 'Transaksi' && (
        <Suspense fallback={<div className="py-12 text-center text-xs text-slate-400">{appT.common.loadingPage}</div>}>
          <Transactions
            data={data}
            totals={totals}
            onOpenAddModal={onAdd}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </Suspense>
      )}

      {/* 💳 DOMPET */}
      {active === 'Dompet' && (
        <Suspense fallback={<div className="py-12 text-center text-xs text-slate-400">{appT.common.loadingWallets}</div>}>
          <Wallets
            data={data}
            commitGranularState={commitGranularState}
            runGranularAction={runGranularAction}
          />
        </Suspense>
      )}

      {/* 🎯 ANGGARAN */}
      {active === 'Anggaran' && (
        <Suspense fallback={<div className="py-12 text-center text-xs text-slate-400">{appT.common.loadingPage}</div>}>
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
              setBudgetForm({ category: categoryOptions.expense[0], limit: '' });
              setShowBudgetModal(true);
            }}
            onApplySuggestion={(category, limit) => {
              const existing = (data.budgets || []).find(
                (b) => String(b.category || '').trim().toLowerCase() === String(category).trim().toLowerCase()
              );
              setEditingBudgetId(existing?.id ?? null);
              setBudgetForm({ category, limit: String(limit) });
              setShowBudgetModal(true);
            }}
            onEditBudget={(b) => {
              setEditingBudgetId(b.id ?? null);
              setBudgetForm({ category: b.category, limit: b.limit });
              setShowBudgetModal(true);
            }}
            onDeleteBudget={handleDeleteBudget}
          />
        </Suspense>
      )}

      {/* 🚀 TARGET TABUNGAN */}
      {active === 'Target Tabungan' && (
        <Suspense fallback={<div className="py-12 text-center text-xs text-slate-400">{appT.common.loadingPage}</div>}>
          <Goals
            data={data}
            onOpenCreateGoal={() => {
              setEditingGoalId(null);
              setGoalForm({ title: '', target: '', current: '' });
              setShowGoalModal(true);
            }}
            onOpenEditGoal={handleOpenEditGoal}
            onDeleteGoal={handleDeleteGoal}
          />
        </Suspense>
      )}

      {/* 📈 LAPORAN KEUANGAN */}
      {active === 'Laporan' && (
        <Suspense fallback={<div className="py-12 text-center text-xs text-slate-400">{appT.common.loadingPage}</div>}>
          <Reports data={data} user={user} paydayCycle={user?.payday_cycle || 25} />
        </Suspense>
      )}

      {/* ⚙️ PENGATURAN */}
      {active === 'Pengaturan' && (
        <Suspense fallback={<div className="py-12 text-center text-xs text-slate-400">{appT.common.loadingPage}</div>}>
          <Settings
            data={data}
            stateVersion={stateVersion}
            user={user}
            setUser={setUser}
            onStateReplaced={onStateReplaced}
            onAccountDeleted={onAccountDeleted}
          />
        </Suspense>
      )}

      {/* ❓ BANTUAN */}
      {active === 'Bantuan' && (
        <Suspense fallback={<div className="py-12 text-center text-xs text-slate-400">{appT.common.loadingPage}</div>}>
          <Help setActive={setActive} />
        </Suspense>
      )}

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
                    step={getCurrencyStep()}
                    min={getCurrencyStep()}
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
                  <select
                    id="budget-category"
                    value={budgetForm.category}
                    onChange={e => setBudgetForm({ ...budgetForm, category: e.target.value })}
                    className="w-full rounded-xl border border-white/12 bg-white/[0.06] pl-11 pr-4 py-3 font-medium text-white hover:border-white/25 focus:border-cyan-400 focus:bg-white/[0.1] focus:outline-none focus:ring-[3px] focus:ring-cyan-400/20 transition-all"
                  >
                    {categoryOptions.expense.map(c => (
                      <option key={c} value={c} className="bg-[#081026] text-white">
                        {translateCategory(c)}
                      </option>
                    ))}
                    {budgetForm.category && !categoryOptions.expense.includes(budgetForm.category) && (
                      <option value={budgetForm.category} className="bg-[#081026] text-white">
                        {translateCategory(budgetForm.category)}
                      </option>
                    )}
                  </select>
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
                    step={getCurrencyStep()}
                    min={getCurrencyStep()}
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
                    step={getCurrencyStep()}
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
    </div>
  );
}
