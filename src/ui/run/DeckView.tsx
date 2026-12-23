import { useEffect, useState } from 'react';
import { content } from '../../content';
import { baseId, cardDef } from '../../engine/run/upgrade';
import type { CardId } from '../../engine/types';
import type { createT } from '../../i18n/t';
import { Sprite } from '../combat/Sprite';
import { cardText } from '../cardText';
import './run.css';

export type T = ReturnType<typeof createT>;

interface CardsProps {
  ids: readonly CardId[];
  t: T;
  /** Makes the cards buttons. */
  onPick?: (index: number) => void;
  enabled?: (id: CardId) => boolean;
  /** Extra line under each card, such as its price. */
  note?: (id: CardId) => string;
}

export function Cards({ ids, t, onPick, enabled, note }: CardsProps) {
  return (
    <ul className="cards">
      {ids.map((id, i) => {
        const card = cardDef(content, id);
        const base = baseId(id);
        const face = (
          <>
            <span className="cost">{card.cost}</span>
            <Sprite
              art={`cards/${base}`}
              label={t(`card.${base}.name`)}
              size="art"
              tone={card.colors[0] ?? 'colorless'}
            />
            <strong>
              {t(`card.${base}.name`)}
              {base === id ? '' : '+'}
            </strong>
            <small>{cardText(t, card)}</small>
            {note && <span>{note(id)}</span>}
          </>
        );
        return (
          <li
            key={i}
            style={{
              backgroundImage: `url(${import.meta.env.BASE_URL}art/ui/frame-${card.colors[0] ?? 'colorless'}.png)`,
            }}
          >
            {onPick ? (
              <button onClick={() => onPick(i)} disabled={enabled && !enabled(id)}>
                {face}
              </button>
            ) : (
              face
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The whole deck, opened with `V` from any screen of a Run. */
export function DeckView({ deck, t }: { deck: readonly CardId[]; t: T }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === 'v' || event.key === 'V') setOpen((was) => !was);
      else if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <aside className="deck">
      <button onClick={() => setOpen(!open)}>{t('ui.deck', { count: deck.length })}</button>
      {open && (
        <div role="dialog" aria-label={t('ui.deck', { count: deck.length })}>
          <Cards ids={[...deck].sort()} t={t} />
        </div>
      )}
    </aside>
  );
}
