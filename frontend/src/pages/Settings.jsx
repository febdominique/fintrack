import React, { useState } from 'react';
import { Database, ShieldCheck, SlidersHorizontal, User } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import CinemaHeroBanner from '../components/CinemaHeroBanner';
import ProfileTab from '../components/settings/ProfileTab';
import PreferencesTab from '../components/settings/PreferencesTab';
import SecurityTab from '../components/settings/SecurityTab';
import BackupTab from '../components/settings/BackupTab';

export default function Settings({ data, stateVersion = 1, user, setUser, onStateReplaced, onAccountDeleted }) {
  const { appT, tr } = useI18n();
  const [settingsTab, setSettingsTab] = useState('profil');

  const currency = user?.currency || 'IDR';
  const paydayCycle = String(user?.payday_cycle || 25);
  const privacyMode = Boolean(user?.privacy_mode);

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
