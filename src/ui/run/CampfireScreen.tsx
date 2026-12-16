import { useState, type Dispatch } from 'react';
import { content } from '../../content';
import type { Action } from '../../engine/apply';
import { restHeal } from '../../engine/run/campfire';
import { baseId, cardDef } from '../../engine/run/upgrade';
import type { Run } from '../../engine/state';
import type { CardId } from '../../engine/types';
import { Cards, type T } from './DeckView';

const canUpgrade = (id: CardId) => baseId(id) === id && !!cardDef(content, id).upgrade;

export function CampfireScreen({
  run,
  dispatch,
  t,
}: {
  run: Run;
  dispatch: Dispatch<Action>;
  t: T;
}) {
  const [picking, setPicking] = useState<'upgrade' | 'remove'>();
  return (
    <main className="node-screen">
      <h2>{t('node.campfire')}</h2>
      {picking ? (
        <>
          <Cards
            ids={run.deck}
            t={t}
            enabled={picking === 'upgrade' ? canUpgrade : undefined}
            onPick={(deckIndex) => dispatch({ type: 'campfire', choice: picking, deckIndex })}
          />
          <button onClick={() => setPicking(undefined)}>{t('ui.back')}</button>
        </>
      ) : (
        <div className="choices">
          <button autoFocus onClick={() => dispatch({ type: 'campfire', choice: 'rest' })}>
            {t('ui.rest', { percent: restHeal(run.mischief, run.relics, content) })}
          </button>
          <button onClick={() => setPicking('upgrade')} disabled={!run.deck.some(canUpgrade)}>
            {t('ui.upgrade')}
          </button>
          <button onClick={() => setPicking('remove')}>{t('ui.remove')}</button>
        </div>
      )}
    </main>
  );
}
