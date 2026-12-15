// The only way to change the game. An invalid action returns the same state object.

import { startFight } from './combat/setup';
import { cardDef, endTurn } from './combat/turn';
import type { FightingState, GameState } from './state';
import type { Color, ContentSet } from './types';

export type Action =
  | { type: 'startFight'; party: readonly Color[]; encounterId: string }
  | { type: 'playCard'; handIndex: number }
  | { type: 'endTurn' };

export function apply(state: GameState, action: Action, content: ContentSet): GameState {
  const { fight } = state;
  const fighting = fight && !fight.outcome ? { ...state, fight } : null;
  switch (action.type) {
    case 'startFight':
      return fighting ? state : startFight(state, action.party, action.encounterId, content);
    case 'playCard':
      return (fighting && playCard(fighting, action.handIndex, content)) ?? state;
    case 'endTurn':
      return fighting ? endTurn(fighting, content) : state;
  }
}

/** Card effects, targets and Exhaust come with the effects ticket (#7). */
function playCard(state: FightingState, handIndex: number, content: ContentSet): GameState | null {
  const { fight } = state;
  const id = fight.hand[handIndex];
  if (id === undefined) return null;
  const card = cardDef(content, id);
  if (card.type === 'curse' || card.cost > fight.energy) return null;
  return {
    ...state,
    fight: {
      ...fight,
      energy: fight.energy - card.cost,
      hand: fight.hand.filter((_, i) => i !== handIndex),
      discardPile: [...fight.discardPile, id],
    },
  };
}
