import type { Dispatch } from 'react';
import { content } from '../../content';
import type { Action } from '../../engine/apply';
import type { Run } from '../../engine/state';
import type { EventOp } from '../../engine/types';
import type { T } from './DeckView';

/** What an outcome does, in words. */
function describe(ops: readonly EventOp[], t: T): string {
  if (ops.length === 0) return t('event.op.nothing');
  return ops
    .map((op) => {
      switch (op.op) {
        case 'gold':
          return t(op.amount > 0 ? 'event.op.gold' : 'event.op.goldLoss', {
            amount: Math.abs(op.amount),
          });
        case 'damage':
        case 'heal': {
          const cat = op.cat === 'random' ? t('event.op.randomCat') : t(`cat.${op.cat}.name`);
          return t(`event.op.${op.op}`, { cat, amount: op.amount });
        }
        case 'addCard':
          return t('event.op.addCard', { card: t(`card.${op.cardId}.name`) });
        default:
          return t(`event.op.${op.op}`);
      }
    })
    .join(', ');
}

interface Props {
  run: Run;
  dispatch: Dispatch<Action>;
  t: T;
}

export function EventScreen({ run, dispatch, t }: Props) {
  const event = content.events.find((e) => e.id === run.event);
  if (!event) return null;
  const { choices } = event;
  const result = run.eventResult;
  // Focus goes to the first choice the player can afford.
  const firstOpen = choices.findIndex(({ cost = 0 }) => cost <= run.gold);
  return (
    <main className="node-screen">
      <h2>{t(`event.${event.id}.name`)}</h2>
      <p>{t(`event.${event.id}.text`)}</p>
      {result ? (
        <>
          <p role="status">
            {t(`event.${event.id}.choice.${result.choice}`)}:{' '}
            {describe(choices[result.choice]?.outcomes[result.outcome]?.ops ?? [], t)}
          </p>
          <button autoFocus onClick={() => dispatch({ type: 'finishNode' })}>
            {t('ui.continue')}
          </button>
        </>
      ) : (
        <div className="choices">
          {choices.map(({ outcomes, cost = 0 }, choice) => (
            <button
              key={choice}
              autoFocus={choice === firstOpen}
              disabled={cost > run.gold}
              onClick={() => dispatch({ type: 'chooseEventOption', choice })}
            >
              {t(`event.${event.id}.choice.${choice}`)}
              <br />
              <small>
                {cost > 0 && `${t('event.cost', { amount: cost })} · `}
                {outcomes
                  .map(
                    ({ chance, ops }) =>
                      (outcomes.length > 1 ? `${chance} %: ` : '') + describe(ops, t),
                  )
                  .join(' · ')}
              </small>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
