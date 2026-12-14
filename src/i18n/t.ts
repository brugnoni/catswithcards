import { en } from './en';
import { es } from './es';

export type Lang = 'en' | 'es';

type Catalogs = Record<Lang, Record<string, string>>;

export function detectLanguage(navigatorLanguage: string): Lang {
  return /^es(-|$)/i.test(navigatorLanguage) ? 'es' : 'en';
}

export function createT(lang: Lang, catalogs: Catalogs = { en, es }) {
  const catalog = catalogs[lang];

  // Tests and dev fail loudly; a production build shows what is missing and keeps running.
  const missing = (message: string, shown: string) => {
    if (import.meta.env.PROD) return shown;
    throw new Error(message);
  };

  return function t(key: string, params: Record<string, string | number> = {}): string {
    const text = Object.hasOwn(catalog, key) ? catalog[key] : undefined;
    if (text === undefined) return missing(`Missing ${lang} translation: ${key}`, key);
    return text.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      Object.hasOwn(params, name)
        ? String(params[name])
        : missing(`Missing param ${name} for ${key}`, placeholder),
    );
  };
}
