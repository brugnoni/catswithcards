import { useReducer } from 'react';
import { content } from '../content';
import { apply, type Action } from '../engine/apply';
import { createGame, type GameState } from '../engine/state';

const reducer = (state: GameState, action: Action) => apply(state, action, content);

/** The game state; `first` is applied once to a new game. */
export function useGame(first: Action) {
  return useReducer(reducer, first, (action) => reducer(createGame(String(Date.now())), action));
}

export type Command =
  | { type: 'select'; index: number }
  | { type: 'cycle' | 'play' | 'endTurn' | 'cancel' | 'drawPile' | 'discardPile' };

const KEYS: Record<string, Exclude<Command['type'], 'select'>> = {
  Tab: 'cycle',
  Enter: 'play',
  e: 'endTurn',
  Escape: 'cancel',
  d: 'drawPile',
  s: 'discardPile',
};

/** What a `KeyboardEvent.key` asks for in a fight. `1` to `0` are the 1st to 10th hand card. */
export function keyCommand(key: string): Command | null {
  if (/^[0-9]$/.test(key)) return { type: 'select', index: (Number(key) + 9) % 10 };
  const name = key.length === 1 ? key.toLowerCase() : key;
  return Object.hasOwn(KEYS, name) ? { type: KEYS[name]! } : null;
}
