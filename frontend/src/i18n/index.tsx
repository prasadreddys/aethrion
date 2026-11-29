import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { en, zh, type Dict } from './dict';
import { LANG_HTML, LANG_STORAGE_KEY, type Language } from './types';

function readStoredLang(): Language {
  try {
    const v = window.localStorage.getItem(LANG_STORAGE_KEY);
    return v === 'zh' ? 'zh' : 'en';
  } catch {
    return 'en';
  }
}

function lookup(dict: Dict, key: string): unknown {
  let cur: unknown = dict;
  for (const part of key.split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  /** Translate a dotted key, e.g. t('home.hero.title'). Falls back to
      English, then to the key itself. Supports {var} interpolation. */
  t: (key: string, vars?: Record<string, string | number>) => string;
  /** The whole dictionary for the current language (for lists etc.). */
  dict: Dict;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => readStoredLang());

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Storage unavailable (private mode etc.): language still applies
      // for this session.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = LANG_HTML[lang];
  }, [lang]);

  const value = useMemo<LanguageContextValue>(() => {
    const dict = lang === 'zh' ? zh : en;
    const t = (key: string, vars?: Record<string, string | number>) => {
      const raw = lookup(dict, key) ?? lookup(en, key);
      let out = typeof raw === 'string' ? raw : key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          out = out.split(`{${k}}`).join(String(v));
        }
      }
      return out;
    };
    return { lang, setLang, t, dict };
  }, [lang, setLang]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}

/** Pill switcher: EN / 中文. Active segment gold, inactive platinum on
    a dark surface pill. */
export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { lang, setLang } = useLanguage();
  const seg = (active: boolean) =>
    `rounded-full px-3 py-1 text-xs font-bold transition ${
      active ? 'bg-gold text-white' : 'text-platinum hover:text-white'
    }`;
  return (
    <div
      role="group"
      aria-label="Language / 语言"
      className={`inline-flex items-center rounded-full border border-line bg-surface p-0.5 ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        aria-label="Switch to English"
        className={seg(lang === 'en')}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('zh')}
        aria-pressed={lang === 'zh'}
        aria-label="切换到中文"
        className={seg(lang === 'zh')}
      >
        中文
      </button>
    </div>
  );
}
