// The only way to change the game. An invalid action returns the same state object.

import { playCard } from './combat/effects';
import { startFight } from './combat/setup';
import { endTurn } from './combat/turn';
import type { GameState } from './state';
import type { Color, ContentSet } from './types';

export type Action =
  | { type: 'startFight'; party: readonly Color[]; encounterId: string }
  | { type: 'playCard'; handIndex: number; target?: number }
  | { type: 'endTurn' };

export function apply(state: GameState, action: Action, content: ContentSet): GameState {
  const { fight } = state;
  const fighting = fight && !fight.outcome ? { ...state, fight } : null;
  switch (action.type) {
    case 'startFight':
      return fighting ? state : startFight(state, action.party, action.encounterId, content);
    case 'playCard':
      return (fighting && playCard(fighting, action.handIndex, action.target, content)) ?? state;
    case 'endTurn':
      return fighting ? endTurn(fighting, content) : state;
  }
}
