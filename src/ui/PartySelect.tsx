import { content } from '../content';
import type { Color } from '../engine/types';
import { Sprite } from './combat/Sprite';
import type { T } from './run/DeckView';

interface Props {
  t: T;
  onStart: (party: Color[]) => void;
  /** Set when a Run is saved: resumes it. Starting a new one then asks to abandon it. */
  onContinue?: () => void;
  onCollection: () => void;
  /** The chosen cats, kept by the caller so the choice survives opening Settings. */
  party: Color[];
  onChange: (party: Color[]) => void;
  /** Whether the abandon-Run confirmation shows; kept by the caller so it survives opening Settings. */
  confirming: boolean;
  onConfirming: (confirming: boolean) => void;
  /** White alone is marked as the suggestion for a first Run, until another pick. */
  suggesting?: boolean;
}

export function PartySelect({
  t,
  onStart,
  onContinue,
  onCollection,
  party,
  onChange,
  suggesting,
  confirming,
  onConfirming,
}: Props) {
  const toggle = (color: Color) =>
    onChange(party.includes(color) ? party.filter((c) => c !== color) : [...party, color]);
  return (
    <main className="node-screen">
      <h2>{t('ui.choose')}</h2>
      <div className="choices party">
        {content.cats.map(({ color }) => (
          <button
            key={color}
            aria-pressed={party.includes(color)}
            disabled={party.length === 3 && !party.includes(color)}
            onClick={() => toggle(color)}
          >
            <Sprite art={`cats/${color}`} label={t(`cat.${color}.name`)} tone={color} />
            {t(`cat.${color}.name`)}
            {suggesting && color === 'white' && <small> {t('ui.suggested')}</small>}
          </button>
        ))}
      </div>
      {confirming ? (
        <p role="alert">
          {t('ui.abandon')} <button onClick={() => onStart(party)}>{t('ui.abandonYes')}</button>{' '}
          <button onClick={() => onConfirming(false)}>{t('ui.cancel')}</button>
        </p>
      ) : (
        <button
          disabled={party.length === 0}
          onClick={() => (onContinue ? onConfirming(true) : onStart(party))}
        >
          {t('ui.start')}
        </button>
      )}
      <button onClick={onCollection}>{t('ui.collection')}</button>
      {onContinue && <button onClick={onContinue}>{t('ui.resume')}</button>}
    </main>
  );
}
