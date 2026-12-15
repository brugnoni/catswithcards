import { useReducer } from 'react';
import { content } from '../content';
import { apply, type Action } from '../engine/apply';
import { createGame, type GameState } from '../engine/state';

const reducer = (state: GameState, action: Action) => apply(state, action, content);

/** The game state; `first` is applied once to a new game. */
export function useGame(first: Action) {
  return useReducer(reducer, first, (action) => reducer(createGame(String(Date.now())), action));
}
