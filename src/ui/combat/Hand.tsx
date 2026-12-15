import type { CardDef } from '../../engine/types';
import type { T } from './CatView';
import { Sprite } from './Sprite';

interface Props {
  cards: readonly CardDef[];
  playable: (card: CardDef) => boolean;
  selected: number | null;
  t: T;
  onClick: (index: number) => void;
}

export function Hand({ cards, playable, selected, t, onClick }: Props) {
  return (
    <div className="hand">
      {cards.map((card, i) => (
        <button
          key={i}
          className={`card ${card.colors[0] ?? 'colorless'} ${i === selected ? 'chosen' : ''}`}
          aria-disabled={!playable(card)}
          aria-pressed={i === selected}
          onClick={() => onClick(i)}
        >
          <span className="cost">{card.cost}</span>
          <Sprite art={`cards/${card.id}`} label={t(`card.${card.id}.name`)} size="card" />
          <strong>{t(`card.${card.id}.name`)}</strong>
          <small>{t(`card.${card.id}.desc`)}</small>
        </button>
      ))}
    </div>
  );
}
