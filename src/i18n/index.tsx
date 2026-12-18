import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Lang } from '../config';
import { ru, type TranslationDict } from './ru';
import { uz } from './uz';

interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: TranslationDict;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_KEY = 'jobfinder_lang';

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window === 'undefined') return 'ru';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'uz' ? 'uz' : 'ru';
  });

  const setLang = (next: Lang) => {
    setLangState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, next);
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang: () => setLang(lang === 'ru' ? 'uz' : 'ru'),
      t: lang === 'uz' ? uz : ru,
    }),
    [lang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
