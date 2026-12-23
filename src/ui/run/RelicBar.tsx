import { Icon } from '../combat/Sprite';
import { content } from '../../content';
import { relicPrice } from '../../engine/run/vendor';
import type { T } from './DeckView';
import './run.css';

/** A relic's name and text, readable on hover and on keyboard focus. */
function RelicChip({ id, t }: { id: string; t: T }) {
  return (
    <li
      className="relic"
      tabIndex={0}
      aria-label={`${t(`relic.${id}.name`)}: ${t(`relic.${id}.desc`)}`}
    >
      <Icon name={id} />
      <strong>{t(`relic.${id}.name`)}</strong>
      <span role="tooltip">{t(`relic.${id}.desc`)}</span>
    </li>
  );
}

/** The relics the party owns, on every screen of a Run. */
export function RelicBar({ relics, t }: { relics: readonly string[]; t: T }) {
  if (relics.length === 0) return null;
  return (
    <ul className="relic-bar" aria-label={t('ui.relics')}>
      {relics.map((id) => (
        <RelicChip key={id} id={id} t={t} />
      ))}
    </ul>
  );
}

interface ChoiceProps {
  ids: readonly string[];
  t: T;
  onPick: (index: number) => void;
  /** Show the price and disable what the party cannot pay for. */
  gold?: number;
  /** Percent off the shown price. */
  discount?: number;
}

/** Relics to take or buy, as buttons. */
export function RelicChoices({ ids, t, onPick, gold, discount }: ChoiceProps) {
  return (
    <ul className="cards relic-choices">
      {ids.map((id, i) => {
        const cost = content.relics.find((relic) => relic.id === id);
        const price = gold === undefined || !cost ? undefined : relicPrice(cost, discount);
        return (
          <li key={id}>
            <button onClick={() => onPick(i)} disabled={price !== undefined && price > gold!}>
              <Icon name={id} />
              <strong>{t(`relic.${id}.name`)}</strong>
              <small>{t(`relic.${id}.desc`)}</small>
              {price !== undefined && <span>{t('ui.gold', { amount: price })}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
