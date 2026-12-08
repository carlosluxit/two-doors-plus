import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './en';
import es from './es';
import pagesEn from './pages.en';
import pagesEs from './pages.es';

const DICTS = { en: { ...en, ...pagesEn }, es: { ...es, ...pagesEs } };
export const LANGUAGES = { en: 'English', es: 'Español' };
const STORAGE_KEY = 'ezpz_lang';

export function translate(lang, key, vars) {
  let s = DICTS[lang]?.[key] ?? DICTS.en[key] ?? key;
  if (vars) for (const k of Object.keys(vars)) s = s.replaceAll(`{${k}}`, () => String(vars[k]));
  return s;
}

function initialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && DICTS[saved]) return saved;
  } catch { /* storage unavailable */ }
  return 'en';
}

const LanguageContext = createContext({ lang: 'en', setLang: () => {}, t: (k, v) => translate('en', k, v) });

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);

  const setLang = useCallback((next) => {
    if (!DICTS[next]) return;
    setLangState(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
  }, []);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t: (key, vars) => translate(lang, key, vars) }), [lang, setLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

// const { t, lang, setLang } = useLang();   t('some.key', { name: 'x' }) replaces {name}
export function useLang() {
  return useContext(LanguageContext);
}
