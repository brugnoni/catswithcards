import type { Dispatch } from 'react';
import type { Action } from '../../engine/apply';
import type { Run } from '../../engine/state';
import type { T } from './DeckView';

export function TreasureScreen({
  run,
  dispatch,
  t,
}: {
  run: Run;
  dispatch: Dispatch<Action>;
  t: T;
}) {
  const found = run.treasure;
  return (
    <main className="node-screen">
      <h2>{t('node.treasure')}</h2>
      {found?.relic ? (
        <p role="status">
          {t('ui.foundRelic', { relic: t(`relic.${found.relic}.name`) })}{' '}
          {t(`relic.${found.relic}.desc`)}
        </p>
      ) : (
        <p role="status">{t('ui.foundGold', { amount: found?.gold ?? 0 })}</p>
      )}
      <button autoFocus onClick={() => dispatch({ type: 'finishNode' })}>
        {t('ui.continue')}
      </button>
    </main>
  );
}
