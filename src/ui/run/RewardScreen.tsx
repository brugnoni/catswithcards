import type { Dispatch } from 'react';
import type { Action } from '../../engine/apply';
import type { Run } from '../../engine/state';
import { Cards, type T } from './DeckView';
import { RelicChoices } from './RelicBar';

export function RewardScreen({ run, dispatch, t }: Props) {
  return (
    <main className="node-screen">
      <h2>{t('ui.reward')}</h2>
      <p>{t('ui.gold', { amount: run.gold })}</p>
      {run.reward && (
        <Cards ids={run.reward} t={t} onPick={(index) => dispatch({ type: 'takeReward', index })} />
      )}
      {run.relicReward && (
        <>
          <h3>{t('ui.relicReward')}</h3>
          <RelicChoices
            ids={run.relicReward}
            t={t}
            onPick={(index) => dispatch({ type: 'takeRelic', index })}
          />
        </>
      )}
      <button autoFocus onClick={() => dispatch({ type: 'finishNode' })}>
        {t('ui.continue')}
      </button>
    </main>
  );
}

interface Props {
  run: Run;
  dispatch: Dispatch<Action>;
  t: T;
}
