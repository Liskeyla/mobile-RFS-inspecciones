import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { DICT } from './dictionaries';
import { readWebLang, writeWebLang } from './storage';
import type { Lang } from './types';

type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

type I18nValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: TranslateFn;
};

const I18nContext = createContext<I18nValue | null>(null);

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  let result = template;
  for (const [key, value] of Object.entries(params)) {
    result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), String(value));
  }
  return result;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => readWebLang() ?? 'es');

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    writeWebLang(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Lang = prev === 'es' ? 'en' : 'es';
      writeWebLang(next);
      return next;
    });
  }, []);

  const value = useMemo<I18nValue>(() => {
    const t: TranslateFn = (key, params) => {
      const tableLang = DICT[lang]?.[key];
      if (typeof tableLang === 'string') return interpolate(tableLang, params);
      const fallback = DICT.es?.[key];
      if (typeof fallback === 'string') return interpolate(fallback, params);
      return key;
    };
    return { lang, setLang, toggleLang, t };
  }, [lang, setLang, toggleLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n debe usarse dentro de <I18nProvider>.');
  }
  return ctx;
}
