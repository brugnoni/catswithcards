import { useEffect, useState } from 'react';
import { baseId } from '../../engine/run/upgrade';
import type { CardDef } from '../../engine/types';
import { cardText } from '../cardText';
import type { T } from './CatView';

/** Marks or unmarks one card. */
export const toggle = (marked: readonly number[], index: number): number[] =>
  marked.includes(index)
    ? marked.filter((i) => i !== index)
    : [...marked, index].sort((a, b) => a - b);

export type ScryCommand = { type: 'toggle'; index: number } | { type: 'confirm' };

/** What a key asks for: `1` to `9` mark the 1st to 9th card, Enter confirms. */
export function scryCommand(key: string, count: number): ScryCommand | null {
  if (key === 'Enter') return { type: 'confirm' };
  const index = /^[1-9]$/.test(key) ? Number(key) - 1 : -1;
  return index >= 0 && index < count ? { type: 'toggle', index } : null;
}

/** The top cards of the draw pile, first card first; the player marks the ones to discard. */
export function ScryDialog({
  cards,
  t,
  onConfirm,
}: {
  cards: readonly CardDef[];
  t: T;
  onConfirm: (discard: number[]) => void;
}) {
  const [marked, setMarked] = useState<number[]>([]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const command = scryCommand(event.key, cards.length);
      if (!command || event.ctrlKey || event.metaKey || event.altKey) return;
      // Stops a focused button from also reacting to the key.
      event.preventDefault();
      if (command.type === 'confirm') onConfirm(marked);
      else setMarked(toggle(marked, command.index));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="scry" role="dialog" aria-modal="true" aria-label={t('ui.scry')}>
      <p>{t('ui.scryHelp')}</p>
      <ol>
        {cards.map((card, i) => {
          const base = baseId(card.id);
          const name = t(`card.${base}.name`) + (base === card.id ? '' : '+');
          const state = marked.includes(i) ? t('ui.scryDiscard') : t('ui.scryKeep');
          return (
            <li key={i}>
              <button
                className={marked.includes(i) ? 'marked' : ''}
                aria-pressed={marked.includes(i)}
                aria-label={`${i + 1}. ${name}, ${t('ui.cost', { cost: card.cost })}. ${cardText(t, card)} (${state})`}
                onClick={() => setMarked(toggle(marked, i))}
              >
                <strong>{name}</strong>
                <span>{t('ui.cost', { cost: card.cost })}</span>
                <small>{cardText(t, card)}</small>
                <em>{state}</em>
              </button>
            </li>
          );
        })}
      </ol>
      <button autoFocus onClick={() => onConfirm(marked)}>
        {t('ui.scryConfirm')}
      </button>
    </div>
  );
}
