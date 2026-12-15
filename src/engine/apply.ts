// The only way to change the game. An invalid action returns the same state object.

import { answerScry, playCard } from './combat/effects';
import { startFight } from './combat/setup';
import { endTurn } from './combat/turn';
import { chooseEventOption } from './run/events';
import { campfire, type CampfireChoice } from './run/campfire';
import { buyCard, buyRelic, buyRemoval, shop } from './run/vendor';
import { chooseNode, finishNode, settleRun, startRun, takeRelic, takeReward } from './run/run';
import type { GameState } from './state';
import type { Color, ContentSet } from './types';

export type Action =
  | { type: 'startFight'; party: readonly Color[]; encounterId: string }
  | { type: 'playCard'; handIndex: number; target?: number }
  | { type: 'endTurn' }
  /** Indexes into the cards being scried (0 is the top card) to send to the discard pile. */
  | { type: 'scry'; discard: readonly number[] }
  | {
      type: 'startRun';
      party: readonly Color[];
      seed: string;
      unlocks?: readonly string[];
      mischief?: number;
    }
  | { type: 'chooseNode'; column: number }
  | { type: 'finishNode' }
  | { type: 'takeReward'; index: number }
  | { type: 'takeRelic'; index: number }
  | { type: 'buyRelic'; index: number }
  | ({ type: 'campfire' } & CampfireChoice)
  | { type: 'chooseEventOption'; choice: number }
  | { type: 'buyCard'; index: number }
  | { type: 'buyRemoval'; deckIndex: number };

export function apply(state: GameState, action: Action, content: ContentSet): GameState {
  const { fight } = state;
  const fighting = fight && !fight.outcome ? { ...state, fight } : null;
  switch (action.type) {
    case 'startFight':
      // Inside a Run, fights start by choosing a node.
      return fighting || (state.run && !state.run.outcome)
        ? state
        : startFight(state, action.party, action.encounterId, content);
    case 'playCard': {
      const next =
        fighting &&
        !fighting.fight.scry &&
        playCard(fighting, action.handIndex, action.target, content);
      return next ? settleRun(next, content) : state;
    }
    case 'endTurn':
      return fighting && !fighting.fight.scry
        ? settleRun(endTurn(fighting, content), content)
        : state;
    case 'scry':
      return (fighting && answerScry(fighting, action.discard)) || state;
    case 'startRun':
      return startRun(state, action.party, action.seed, content, action.unlocks, action.mischief);
    case 'chooseNode':
      return chooseNode(state, action.column, content);
    case 'finishNode':
      return finishNode(state);
    case 'takeRelic':
      return takeRelic(state, action.index);
    case 'buyRelic':
      return shop(state, (run) => buyRelic(run, action.index, content));
    case 'takeReward':
      return takeReward(state, action.index);
    case 'campfire':
      return campfire(state, action, content);
    case 'chooseEventOption':
      return chooseEventOption(state, action.choice, content);
    case 'buyCard':
      return shop(state, (run) => buyCard(run, action.index, content));
    case 'buyRemoval':
      return shop(state, (run) => buyRemoval(run, action.deckIndex, content));
  }
}
