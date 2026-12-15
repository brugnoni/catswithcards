import { useRef, useState } from 'react';
import type { Lang } from '../i18n/t';
import { parseSave, type SaveFile } from '../save/save';
import { LanguageToggle } from './LanguageToggle';
import type { T } from './run/DeckView';

interface Props {
  lang: Lang;
  t: T;
  /** What an import would replace. */
  fish: number;
  hasRun: boolean;
  onChange: (lang: Lang) => void;
  onExport: () => void;
  onImport: (file: SaveFile) => void;
  onClose: () => void;
}

/** A real save is a few KB; anything bigger is not one. */
const MAX_FILE_BYTES = 1_000_000;

export function Settings({ lang, t, fish, hasRun, onChange, onExport, onImport, onClose }: Props) {
  const [pending, setPending] = useState<SaveFile | null>(null);
  const [failed, setFailed] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    const parsed = file.size <= MAX_FILE_BYTES ? parseSave(await file.text()) : null;
    setPending(parsed);
    setFailed(!parsed);
  };

  return (
    <main className="node-screen">
      <h2>{t('ui.settings')}</h2>
      <LanguageToggle lang={lang} t={t} onChange={onChange} />
      <button onClick={onExport}>{t('ui.export')}</button>
      <button onClick={() => picker.current?.click()}>{t('ui.import')}</button>
      <input
        ref={picker}
        type="file"
        accept="application/json,.json"
        aria-label={t('ui.import')}
        hidden
        onChange={(e) => {
          void choose(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {failed && <p role="alert">{t('ui.importFailed')}</p>}
      {pending && (
        <div role="alert">
          <p>{hasRun ? t('ui.importLosesRun', { fish }) : t('ui.importLoses', { fish })}</p>
          <button onClick={() => onImport(pending)}>{t('ui.importYes')}</button>
          <button
            onClick={() => {
              setPending(null);
              setFailed(false);
            }}
          >
            {t('ui.cancel')}
          </button>
        </div>
      )}
      <button onClick={onClose}>{t('ui.close')}</button>
    </main>
  );
}
