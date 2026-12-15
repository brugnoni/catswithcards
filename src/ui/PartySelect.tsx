import { useState } from 'react';
import { content } from '../content';
import type { Color } from '../engine/types';
import { Sprite } from './combat/Sprite';
import type { T } from './run/DeckView';

interface Props {
  t: T;
  onStart: (party: Color[]) => void;
  /** Set when a Run is saved: resumes it. Starting a new one then asks to abandon it. */
  onContinue?: () => void;
}

export function PartySelect({ t, onStart, onContinue }: Props) {
  const [party, setParty] = useState<Color[]>([]);
  const [confirming, setConfirming] = useState(false);
  const toggle = (color: Color) =>
    setParty(party.includes(color) ? party.filter((c) => c !== color) : [...party, color]);
  return (
    <main className="node-screen">
      <h2>{t('ui.choose')}</h2>
      <div className="choices">
        {content.cats.map(({ color }) => (
          <button
            key={color}
            aria-pressed={party.includes(color)}
            disabled={party.length === 3 && !party.includes(color)}
            onClick={() => toggle(color)}
          >
            <Sprite art={`cats/${color}`} label={t(`cat.${color}.name`)} tone={color} />
            <br />
            {t(`cat.${color}.name`)}
          </button>
        ))}
      </div>
      {confirming ? (
        <p role="alert">
          {t('ui.abandon')} <button onClick={() => onStart(party)}>{t('ui.abandonYes')}</button>{' '}
          <button onClick={() => setConfirming(false)}>{t('ui.cancel')}</button>
        </p>
      ) : (
        <button
          disabled={party.length === 0}
          onClick={() => (onContinue ? setConfirming(true) : onStart(party))}
        >
          {t('ui.start')}
        </button>
      )}
      {onContinue && <button onClick={onContinue}>{t('ui.resume')}</button>}
    </main>
  );
}
