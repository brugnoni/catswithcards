import type { CardDef } from '../../engine/types';
import { baseId } from '../../engine/run/upgrade';
import type { T } from './CatView';
import { Sprite } from './Sprite';
import { cardText } from '../cardText';

interface Props {
  cards: readonly CardDef[];
  playable: (card: CardDef) => boolean;
  /** What the card costs now (Focus). */
  costOf: (card: CardDef) => number;
  selected: number | null;
  onClick: (index: number) => void;
  t: T;
}

export function Hand({ cards, playable, costOf, selected, t, onClick }: Props) {
  return (
    <div className="hand" style={{ '--n': cards.length } as React.CSSProperties}>
      {cards.map((card, i) => {
        const base = baseId(card.id);
        const name = t(`card.${base}.name`) + (base === card.id ? '' : '+');
        return (
          <button
            key={i}
            className={`card ${card.colors.length > 0 ? card.colors.join(' ') : card.type === 'curse' ? 'curse' : 'colorless'} ${card.colors.length > 1 ? 'multi' : ''} ${i === selected ? 'chosen' : ''}`}
            style={
              {
                backgroundImage: `url(${import.meta.env.BASE_URL}art/ui/frame-${card.colors[0] ?? 'colorless'}.png)`,
                '--a': card.colors.length > 1 ? `var(--card-${card.colors[0]})` : undefined,
                '--b': card.colors.length > 1 ? `var(--card-${card.colors[1]})` : undefined,
              } as React.CSSProperties
            }
            aria-label={`${name}, ${t('ui.cost', { cost: costOf(card) })}. ${cardText(t, card)}`}
            aria-disabled={!playable(card)}
            aria-pressed={i === selected}
            onClick={() => onClick(i)}
          >
            <span className="cost">{costOf(card)}</span>
            <Sprite
              art={`cards/${base}`}
              label={name}
              size="art"
              tone={card.colors[0] ?? 'colorless'}
            />
            <strong>{name}</strong>
            <small>{cardText(t, card)}</small>
          </button>
        );
      })}
    </div>
  );
}
