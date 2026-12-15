import type { Lang } from '../i18n/t';
import { LanguageToggle } from './LanguageToggle';
import type { T } from './run/DeckView';

interface Props {
  lang: Lang;
  t: T;
  onChange: (lang: Lang) => void;
  onClose: () => void;
}

export function Settings({ lang, t, onChange, onClose }: Props) {
  return (
    <main className="node-screen">
      <h2>{t('ui.settings')}</h2>
      <LanguageToggle lang={lang} t={t} onChange={onChange} />
      <button onClick={onClose}>{t('ui.close')}</button>
    </main>
  );
}
