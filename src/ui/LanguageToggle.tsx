import type { Lang } from '../i18n/t';
import type { T } from './run/DeckView';

interface Props {
  lang: Lang;
  t: T;
  onChange: (lang: Lang) => void;
}

export function LanguageToggle({ lang, t, onChange }: Props) {
  const other: Lang = lang === 'en' ? 'es' : 'en';
  return (
    <button className="language" lang={other} onClick={() => onChange(other)}>
      {t('ui.language')}
    </button>
  );
}
