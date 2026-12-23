import { useEffect, useState, type Dispatch } from 'react';
import { content } from '../../content';
import type { Action } from '../../engine/apply';
import { canDelay, intentTarget } from '../../engine/combat/enemy';
import { costOf } from '../../engine/combat/effects';
import { canPlay } from '../../engine/combat/fall';
import { baseId, cardDef } from '../../engine/run/upgrade';
import type { Fight } from '../../engine/state';
import type { CardDef } from '../../engine/types';
import { keyCommand } from '../useGame';
import { CatView, type T } from './CatView';
import { EnemyView } from './EnemyView';
import { Hand } from './Hand';
import { Icon } from './Sprite';
import { ScryDialog } from './ScryDialog';
import './combat.css';

/** The equipped card back, drawn on the draw pile button. */
const cardBack = (cosmetics: readonly string[]) => {
  const id = cosmetics.find((cosmetic) => cosmetic.endsWith('Back'));
  return id
    ? { backgroundImage: `url(${import.meta.env.BASE_URL}art/cosmetics/${id}.png)` }
    : undefined;
};

/** The units the player may pick for a card; empty when the card needs no choice. */
function choices(fight: Fight, card: CardDef): number[] {
  const units = card.target === 'enemy' ? fight.enemies : card.target === 'ally' ? fight.cats : [];
  return units.flatMap((unit, i) => (unit.hp > 0 ? [i] : []));
}

interface Selection {
  card: number;
  target: number | undefined;
}

export function CombatScreen({
  fight,
  dispatch,
  t,
  cosmetics = [],
}: {
  fight: Fight;
  dispatch: Dispatch<Action>;
  t: T;
  cosmetics?: readonly string[];
}) {
  const [selection, setSelection] = useState<Selection | null>(null);
  /** A cat clicked before a support card, which then goes to it instead of its owner. */
  const [marked, setMarked] = useState<number>();
  const [pile, setPile] = useState<'drawPile' | 'discardPile' | null>(null);

  const hand = fight.hand.map((id) => cardDef(content, id));
  const scrying = !!fight.scry && !fight.outcome;
  const playable = (card: CardDef) =>
    !fight.outcome &&
    !scrying &&
    card.type !== 'curse' &&
    costOf(fight, card) <= fight.energy &&
    canPlay(fight.cats, card) &&
    // A Delay card needs an enemy that can take it.
    (!card.effects.some((effect) => effect.op === 'delay') || fight.enemies.some(canDelay));
  const selected = selection ? hand[selection.card] : undefined;
  const clear = () => {
    setSelection(null);
    setMarked(undefined);
  };
  const play = (handIndex: number, target?: number) => {
    dispatch({ type: 'playCard', handIndex, target });
    clear();
  };
  const endTurn = () => {
    dispatch({ type: 'endTurn' });
    clear();
  };

  /** Selects a card with its default target: the marked cat, the owner or the first enemy. */
  const select = (index: number) => {
    const card = hand[index];
    if (!card || !playable(card)) return;
    const options = choices(fight, card);
    const owner = fight.cats.findIndex((cat) => cat.color === card.colors[0]);
    const preferred = card.target === 'ally' ? (marked ?? owner) : -1;
    setSelection({ card: index, target: options.includes(preferred) ? preferred : options[0] });
  };

  const clickCard = (index: number) => {
    const card = hand[index];
    if (!card || !playable(card)) return;
    if (selection?.card === index) return play(index, selection.target);
    const options = choices(fight, card);
    if (card.target === 'ally')
      return play(index, marked !== undefined && options.includes(marked) ? marked : undefined);
    if (options.length > 1) return select(index);
    play(index, options[0]);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The Scry dialog owns the keyboard until it is answered.
      if (scrying) return;
      const command = keyCommand(event.key);
      if (!command || event.ctrlKey || event.metaKey || event.altKey) return;
      // Without a selected card, Tab and Enter keep their normal browser meaning.
      if ((command.type === 'cycle' || command.type === 'play') && !selection) return;
      event.preventDefault();
      switch (command.type) {
        case 'select':
          return select(command.index);
        case 'cycle': {
          const options = choices(fight, selected!);
          const next = options[(options.indexOf(selection!.target!) + 1) % options.length];
          return setSelection({ card: selection!.card, target: next });
        }
        case 'play':
          return play(selection!.card, selection!.target);
        case 'endTurn':
          return endTurn();
        case 'cancel':
          setPile(null);
          return clear();
        default:
          return setPile(pile === command.type ? null : command.type);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const threatened = new Set(
    fight.enemies.flatMap((enemy) => {
      const def = enemy.hp > 0 ? enemy.intent?.def : undefined;
      if (def?.type === 'attackAll') return fight.cats.map((_, i) => i);
      if (def?.type !== 'attack' && def?.type !== 'debuff') return [];
      return intentTarget(fight.cats, enemy.intent!) ?? [];
    }),
  );

  return (
    <main className="combat">
      <div className="field">
        <div className="side">
          {fight.cats.map((cat, i) => (
            <CatView
              key={cat.color}
              cat={cat}
              t={t}
              cosmetics={cosmetics}
              chosen={
                selected?.target === 'ally' ? selection?.target === i : marked === i && !selection
              }
              threatened={threatened.has(i)}
              onClick={() => {
                if (selection && selected?.target === 'ally') play(selection.card, i);
                else setMarked(marked === i ? undefined : i);
              }}
            />
          ))}
        </div>
        <div className="side">
          {fight.enemies.map((enemy, i) => (
            <EnemyView
              key={i}
              enemy={enemy}
              cats={fight.cats}
              extraDamage={fight.extraDamage}
              t={t}
              chosen={selected?.target === 'enemy' && selection?.target === i}
              onClick={() => {
                if (selection && selected?.target === 'enemy') play(selection.card, i);
              }}
            />
          ))}
        </div>
      </div>

      {fight.outcome && (
        <p className="outcome" role="status">
          {fight.outcome === 'won' ? t('ui.won') : t('ui.lost')}
        </p>
      )}

      <div className="bar">
        <strong>
          <Icon name="energy" />
          {t('ui.energy', { amount: fight.energy })}
        </strong>
        <button onClick={() => setPile(pile === 'drawPile' ? null : 'drawPile')}>
          <span className="card-back" style={cardBack(cosmetics)} aria-hidden />
          {t('ui.drawPile', { count: fight.drawPile.length })}
        </button>
        <button onClick={() => setPile(pile === 'discardPile' ? null : 'discardPile')}>
          {t('ui.discardPile', { count: fight.discardPile.length })}
        </button>
        <button onClick={endTurn} disabled={!!fight.outcome || scrying}>
          {t('ui.endTurn')}
        </button>
      </div>

      {pile && (
        // Sorted by name, so the draw order stays hidden.
        <ul className="pile">
          {fight[pile]
            .map((id) => t(`card.${baseId(id)}.name`) + (baseId(id) === id ? '' : '+'))
            .sort()
            .map((name, i) => (
              <li key={i}>{name}</li>
            ))}
        </ul>
      )}

      {scrying && (
        <ScryDialog
          cards={fight.drawPile.slice(0, fight.scry!).map((id) => cardDef(content, id))}
          t={t}
          onConfirm={(discard) => dispatch({ type: 'scry', discard })}
        />
      )}

      <Hand
        cards={hand}
        playable={playable}
        costOf={(card) => costOf(fight, card)}
        selected={selection?.card ?? null}
        t={t}
        onClick={clickCard}
      />
    </main>
  );
}
