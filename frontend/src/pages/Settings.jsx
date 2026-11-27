import React, { useState } from 'react';
import { Bell, Database, ShieldCheck, SlidersHorizontal, User } from 'lucide-react';
import { localTodayStr } from '../utils/helpers';
import { stateService } from '../services/stateService';
import { apiErrorMessage } from '../services/api';
import { useI18n } from '../i18n/I18nContext';
import CinemaHeroBanner, { CINEMA_PRIMARY_BTN } from '../components/CinemaHeroBanner';
import ProfileTab from '../components/settings/ProfileTab';
import PreferencesTab from '../components/settings/PreferencesTab';
import SecurityTab from '../components/settings/SecurityTab';
import NotificationsTab from '../components/settings/NotificationsTab';
import BackupTab from '../components/settings/BackupTab';

export default function Settings({ data, stateVersion = 1, user, setUser, onStateReplaced, onAccountDeleted }) {
  const { appT, tr } = useI18n();
  const [settingsTab, setSettingsTab] = useState('profil');

  const currency = user?.currency || 'IDR';
  const paydayCycle = String(user?.payday_cycle || 25);
  const privacyMode = Boolean(user?.privacy_mode);

  const handleLoadDemoData = async () => {
    const confirmMsg = appT.settings.demoConfirmAlert || 'Memuat data contoh akan menimpa seluruh dompet, transaksi, anggaran, dan target tabungan Anda saat ini. Lanjutkan?';
    if (!window.confirm(confirmMsg)) return;
    let pin = '';
    if (user?.has_pin) {
      const entered = window.prompt(appT.settings.backup.pinLabel || 'Masukkan PIN Keamanan 6-Digit:');
      if (entered === null) return;
      pin = entered.trim();
      if (!/^\d{6}$/.test(pin)) {
        alert(appT.settings.backup.pinRequired);
        return;
      }
    }
    const todayStr = localTodayStr();
    const demo = appT.settings?.demoData || {};
    const bank1 = demo.walletBank1 || 'BCA Utama';
    const bank2 = demo.walletBank2 || 'Mandiri Prioritas';
    const ewallet = demo.walletEwallet || 'GoPay / OVO';
    const cash = demo.walletCash || 'Uang Tunai';
    const demoPayload = {
      wallets: [
        { name: bank1, balance: 15500000 },
        { name: bank2, balance: 8200000 },
        { name: ewallet, balance: 1450000 },
        { name: cash, balance: 750000 },
      ],
      transactions: [
        { title: demo.txSalary || 'Gaji Bulanan Software Engineer', type: 'income', category: 'Gaji', amount: 18500000, wallet: bank1, date: todayStr },
        { title: demo.txFreelance || 'Bonus Proyek Freelance UI/UX', type: 'income', category: 'Freelance', amount: 4500000, wallet: bank2, date: todayStr },
        { title: demo.txGroceries || 'Belanja Supermarket & Kebutuhan Rumah', type: 'expense', category: 'Belanja', amount: 1250000, wallet: bank1, date: todayStr },
        { title: demo.txLunch || 'Makan Siang & Kopi Mingguan', type: 'expense', category: 'Makanan', amount: 420000, wallet: ewallet, date: todayStr },
        { title: demo.txBills || 'Tagihan Listrik & WiFi Fiber Optic', type: 'expense', category: 'Tagihan', amount: 850000, wallet: bank2, date: todayStr },
        { title: demo.txTransport || 'Bensin & Tol Transportasi', type: 'expense', category: 'Transportasi', amount: 350000, wallet: ewallet, date: todayStr },
      ],
      budgets: [
        { category: 'Makanan', limit: 3000000 },
        { category: 'Belanja', limit: 2500000 },
        { category: 'Tagihan', limit: 1500000 },
        { category: 'Transportasi', limit: 1000000 },
      ],
      goals: [
        { title: demo.goalLaptop || 'MacBook Pro M3 Max', target: 35000000, current: 22000000 },
        { title: demo.goalEmergency || 'Dana Darurat 6 Bulan', target: 50000000, current: 31500000 },
        { title: demo.goalVacation || 'Liburan Akhir Tahun ke Jepang', target: 25000000, current: 14000000 },
      ],
    };
    try {
      const savedState = await stateService.save(demoPayload, stateVersion, false, pin);
      onStateReplaced(savedState);
      alert(appT.settings.demoLoadedAlert);
    } catch (err) {
      alert(apiErrorMessage(err, appT.api?.saveServerFailed || 'Gagal menyimpan data contoh.'));
    }
  };

  const settingsMetricCards = [
    {
      id: 'user_profile',
      tab: 'profil',
      label: appT.settings.cards.userProfile.label,
      detail: user?.email || '',
      value: user?.name || appT.common.userFallback,
      icon: User,
      insight: tr(appT.settings.cards.userProfile.insight, { name: user?.name || appT.common.userFallback }),
    },
    {
      id: 'security',
      tab: 'keamanan',
      label: appT.settings.cards.security.label,
      detail: privacyMode ? appT.settings.cards.security.privacyOnDetail : appT.settings.cards.security.privacyOffDetail,
      value: user?.has_pin ? appT.settings.cards.security.pinActiveValue : appT.settings.cards.security.pinUnsetValue,
      icon: ShieldCheck,
      insight: appT.settings.cards.security.insight,
    },
    {
      id: 'preferences',
      tab: 'preferensi',
      label: appT.settings.cards.preferences.label,
      detail: tr(appT.settings.cards.preferences.detail, { day: paydayCycle }),
      value: currency,
      icon: SlidersHorizontal,
      insight: tr(appT.settings.cards.preferences.insight, { currency, day: paydayCycle }),
    },
  ];

  return (
    <div className="space-y-6">
      <CinemaHeroBanner
        badge={appT.settings.heroBadge}
        actions={
          import.meta.env.DEV ? (
            <button type="button" onClick={handleLoadDemoData} className={CINEMA_PRIMARY_BTN}>
              <Database size={15} />
              <span>{appT.settings.loadDemoBtn}</span>
            </button>
          ) : null
        }
        title={appT.settings.heroTitle}
        cards={settingsMetricCards}
        onSelectCard={(_idx, card) => {
          if (card.tab) setSettingsTab(card.tab);
        }}
      />

      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/[0.08]">
        {[
          { id: 'profil', label: appT.settings.tabs.profil, icon: User },
          { id: 'preferensi', label: appT.settings.tabs.preferensi, icon: SlidersHorizontal },
          { id: 'keamanan', label: appT.settings.tabs.keamanan, icon: ShieldCheck },
          { id: 'notifikasi', label: appT.settings.tabs.notifikasi, icon: Bell },
          { id: 'data', label: appT.settings.tabs.data, icon: Database },
        ].map((tab) => {
          const isTabActive = settingsTab === tab.id;
          const TabIcon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSettingsTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 whitespace-nowrap cursor-pointer ${
                isTabActive
                  ? 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-slate-950 font-extrabold shadow-lg shadow-cyan-500/25 scale-[1.02]'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent hover:border-white/10'
              }`}
            >
              <TabIcon size={14} className={isTabActive ? 'text-slate-950' : 'text-cyan-300'} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {settingsTab === 'profil' && <ProfileTab user={user} setUser={setUser} />}
      {settingsTab === 'preferensi' && <PreferencesTab user={user} setUser={setUser} data={data} />}
      {settingsTab === 'keamanan' && <SecurityTab user={user} setUser={setUser} />}
      {settingsTab === 'notifikasi' && <NotificationsTab user={user} setUser={setUser} />}
      {settingsTab === 'data' && (
        <BackupTab
          data={data}
          stateVersion={stateVersion}
          user={user}
          onStateReplaced={onStateReplaced}
          onAccountDeleted={onAccountDeleted}
        />
      )}
    </div>
  );
}
