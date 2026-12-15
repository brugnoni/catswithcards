// The fall rule and how a fight ends.

import type { CatState, FightingState } from '../state';
import type { CardDef } from '../types';

/**
 * Every color of the card needs its cat standing; a colorless card needs none. A Sacrifice card
 * needs its owner (the first color) to have more HP than it costs.
 */
export function canPlay(cats: readonly CatState[], card: CardDef): boolean {
  const owner = cats.find((cat) => cat.color === card.colors[0]);
  const price = card.effects.reduce((sum, e) => sum + (e.op === 'sacrifice' ? e.amount : 0), 0);
  if (price > 0 && (owner?.hp ?? 0) <= price) return false;
  return card.colors.every((color) => cats.some((cat) => cat.color === color && cat.hp > 0));
}

/** Clears fallen cats and sets the outcome. A won fight stands them with 1 HP, below Mischief 3. */
export function settle(state: FightingState): FightingState {
  const { fight } = state;
  const cleared = fight.cats.map((cat) => (cat.hp > 0 ? cat : { ...cat, block: 0, statuses: {} }));
  let outcome = fight.outcome;
  if (cleared.every((cat) => cat.hp <= 0)) outcome = 'lost';
  else if (fight.enemies.every((enemy) => enemy.hp <= 0)) outcome = 'won';
  const cats =
    outcome === 'won' && fight.revive
      ? cleared.map((cat) => (cat.hp > 0 ? cat : { ...cat, hp: 1 }))
      : cleared;
  return { ...state, fight: { ...fight, cats, outcome } };
}
