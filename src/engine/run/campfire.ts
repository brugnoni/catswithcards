// The campfire node: exactly one choice, which also leaves the node.

import { restPercent } from '../mischief';
import { passive } from '../relics';
import type { GameState } from '../state';
import type { ContentSet } from '../types';
import { finishNode } from './run';
import { upgradeCard } from './upgrade';

export type CampfireChoice =
  { choice: 'rest' } | { choice: 'upgrade' | 'remove'; deckIndex: number };

/** Percent of max HP a Rest heals in this Run. */
export const restHeal = (mischief: number, relics: readonly string[], content: ContentSet) =>
  restPercent(mischief) + passive(relics, content, 'restBonus');

/** The same state outside a campfire or for a card that cannot be upgraded or removed. */
export function campfire(state: GameState, action: CampfireChoice, content: ContentSet): GameState {
  const { run } = state;
  if (!run?.inNode || run.outcome || !run.position) return state;
  if (run.map[run.position.floor - 1]?.[run.position.column]?.kind !== 'campfire') return state;

  if (action.choice === 'rest') {
    // A fallen cat stands up with what it heals.
    const cats = run.cats.map((cat) => {
      const heal = Math.floor((cat.maxHp * restHeal(run.mischief, run.relics, content)) / 100);
      return { ...cat, hp: Math.min(cat.maxHp, cat.hp + heal) };
    });
    return finishNode({ ...state, run: { ...run, cats } });
  }
  if (action.choice === 'upgrade') {
    const upgraded = upgradeCard(state, action.deckIndex, content);
    return upgraded === state ? state : finishNode(upgraded);
  }
  if (run.deck[action.deckIndex] === undefined) return state;
  const deck = run.deck.filter((_, i) => i !== action.deckIndex);
  return finishNode({ ...state, run: { ...run, deck } });
}
