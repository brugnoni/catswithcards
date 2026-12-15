import { useState } from 'react';
import { content } from '../content';
import type { Color } from '../engine/types';
import { Sprite } from './combat/Sprite';
import type { T } from './run/DeckView';

export function PartySelect({ t, onStart }: { t: T; onStart: (party: Color[]) => void }) {
  const [party, setParty] = useState<Color[]>([]);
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
      <button disabled={party.length === 0} onClick={() => onStart(party)}>
        {t('ui.start')}
      </button>
    </main>
  );
}
