import { useState, type Dispatch } from 'react';
import { content } from '../../content';
import type { Action } from '../../engine/apply';
import { cardDef } from '../../engine/run/upgrade';
import { price, removalPrice, vendorDiscount } from '../../engine/run/vendor';
import type { Run } from '../../engine/state';
import { Cards, type T } from './DeckView';
import { RelicChoices } from './RelicBar';

export function VendorScreen({ run, dispatch, t }: { run: Run; dispatch: Dispatch<Action>; t: T }) {
  const [removing, setRemoving] = useState(false);
  const removal = removalPrice(run, content);
  const discount = vendorDiscount(run, content);
  return (
    <main className="node-screen">
      <h2>{t('node.vendor')}</h2>
      <p>{t('ui.gold', { amount: run.gold })}</p>
      {removing ? (
        <>
          <Cards
            ids={run.deck}
            t={t}
            onPick={(deckIndex) => {
              dispatch({ type: 'buyRemoval', deckIndex });
              setRemoving(false);
            }}
          />
          <button onClick={() => setRemoving(false)}>{t('ui.back')}</button>
        </>
      ) : (
        <>
          <Cards
            ids={run.vendor?.cards ?? []}
            t={t}
            note={(id) => t('ui.gold', { amount: price(cardDef(content, id), discount) })}
            enabled={(id) => price(cardDef(content, id), discount) <= run.gold}
            onPick={(index) => dispatch({ type: 'buyCard', index })}
          />
          <RelicChoices
            ids={run.vendor?.relics ?? []}
            t={t}
            gold={run.gold}
            discount={discount}
            onPick={(index) => dispatch({ type: 'buyRelic', index })}
          />
          <div className="choices">
            <button
              onClick={() => setRemoving(true)}
              disabled={run.vendor?.removed || removal > run.gold}
            >
              {t('ui.buyRemoval', { amount: removal })}
            </button>
            <button autoFocus onClick={() => dispatch({ type: 'finishNode' })}>
              {t('ui.continue')}
            </button>
          </div>
        </>
      )}
    </main>
  );
}
