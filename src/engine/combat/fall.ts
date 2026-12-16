// The fall rule and how a fight ends.

import type { CatState, FightingState } from '../state';
import { passive } from '../relics';
import type { CardDef, ContentSet } from '../types';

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

/**
 * Clears fallen cats and sets the outcome. A won fight stands them with 1 HP below Mischief 3, or
 * with more, at any level, when a relic says so (Spare Life).
 */
export function settle(state: FightingState, content: ContentSet): FightingState {
  const { fight } = state;
  const cleared = fight.cats.map((cat) => (cat.hp > 0 ? cat : { ...cat, block: 0, statuses: {} }));
  let outcome = fight.outcome;
  if (cleared.every((cat) => cat.hp <= 0)) outcome = 'lost';
  else if (fight.enemies.every((enemy) => enemy.hp <= 0)) outcome = 'won';
  const standUp = passive(state.run?.relics ?? [], content, 'standUp');
  const cats =
    outcome === 'won' && (fight.revive || standUp > 0)
      ? cleared.map((cat) =>
          cat.hp > 0 ? cat : { ...cat, hp: Math.max(1, Math.floor((cat.maxHp * standUp) / 100)) },
        )
      : cleared;
  // Cats that stood when the fight began and fell in it, counted once as it is won (Nine Lives).
  const run = state.run;
  const fell =
    outcome === 'won' && !fight.outcome && run
      ? cleared.filter((cat, i) => cat.hp <= 0 && (run.cats[i]?.hp ?? 0) > 0).length
      : 0;
  return {
    ...state,
    run: fell > 0 ? { ...run!, falls: run!.falls + fell } : state.run,
    fight: { ...fight, cats, outcome },
  };
}
