import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import locationOptions from './locationOptions.json';
import defaultLoginId from './locales/id.json';
import defaultAppId from './appLocales/id.json';
import { setActiveApiMessages, setActiveApiLocale } from '../services/api';
import { formatMessage } from '../utils/helpers';

export { formatMessage };

const loginLocaleModules = import.meta.glob(['./locales/*.json', '!./locales/id.json']);
const appLocaleModules = import.meta.glob(['./appLocales/*.json', '!./appLocales/id.json']);

const I18nContext = createContext(null);

function resolveLocation(locationId) {
  return (
    locationOptions.find((l) => l.id === locationId) ||
    locationOptions.find((l) => l.id === 'id-ID') ||
    locationOptions[0]
  );
}

export function I18nProvider({ children }) {
  const [selectedLocation, setSelectedLocation] = useState(() => {
    try {
      return localStorage.getItem('fintrack_location') || 'id-ID';
    } catch (e) {
      return 'id-ID';
    }
  });

  const currentLocation = useMemo(() => resolveLocation(selectedLocation), [selectedLocation]);
  const lang = currentLocation.lang || 'id';
  const timezone = currentLocation.timezone || 'Asia/Jakarta';

  const [loginLocales, setLoginLocales] = useState({ id: defaultLoginId });
  const [appLocales, setAppLocales] = useState({ id: defaultAppId });

  useEffect(() => {
    setActiveApiLocale(lang);
    try {
      document.documentElement.lang = lang;
    } catch (e) {}
  }, [lang]);

  useEffect(() => {
    if (!lang) return;
    let active = true;

    if (!loginLocales[lang]) {
      const loginLoader = loginLocaleModules[`./locales/${lang}.json`];
      if (loginLoader) {
        loginLoader()
          .then((mod) => {
            if (active) {
              setLoginLocales((prev) => ({ ...prev, [lang]: mod.default || mod }));
            }
          })
          .catch(() => {
            // Tetap gunakan fallback bahasa bawaan bila chunk locale gagal dimuat
          });
      }
    }

    if (!appLocales[lang]) {
      const appLoader = appLocaleModules[`./appLocales/${lang}.json`];
      if (appLoader) {
        appLoader()
          .then((mod) => {
            if (active) {
              setAppLocales((prev) => ({ ...prev, [lang]: mod.default || mod }));
            }
          })
          .catch(() => {
            // Tetap gunakan fallback bahasa bawaan bila chunk locale gagal dimuat
          });
      }
    }

    return () => {
      active = false;
    };
  }, [lang, loginLocales, appLocales]);

  const loginT = loginLocales[lang] || defaultLoginId;
  const appT = appLocales[lang] || defaultAppId;

  useEffect(() => {
    setActiveApiMessages(appT.api);
  }, [appT.api]);

  const setLocationById = useCallback((id) => {
    const resolved = resolveLocation(id);
    setSelectedLocation(resolved.id);
    try {
      localStorage.setItem('fintrack_location', resolved.id);
      localStorage.setItem('fintrack_language', resolved.lang);
      localStorage.setItem('fintrack_timezone', resolved.timezone || 'Asia/Jakarta');
    } catch (e) {}
  }, []);

  const tr = useCallback((template, vars) => formatMessage(template, vars), []);

  const translateNav = useCallback(
    (key) => appT?.nav?.items?.[key] || key,
    [appT]
  );

  const lowerCategoryLabels = useMemo(() => {
    const map = new Map();
    for (const [key, label] of Object.entries(appT?.categories || {})) {
      map.set(key.trim().toLowerCase(), label);
    }
    return map;
  }, [appT?.categories]);

  const translateCategory = useCallback(
    (cat) => appT?.categories?.[cat] || lowerCategoryLabels.get(String(cat || '').trim().toLowerCase()) || cat,
    [appT, lowerCategoryLabels]
  );

  const value = useMemo(
    () => ({
      locationId: currentLocation.id,
      lang,
      timezone,
      currentLocation,
      locationOptions,
      setLocationById,
      loginT,
      appT,
      tr,
      translateNav,
      translateCategory
    }),
    [
      currentLocation,
      lang,
      timezone,
      setLocationById,
      loginT,
      appT,
      tr,
      translateNav,
      translateCategory
    ]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
