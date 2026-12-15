import { useEffect, useReducer } from 'react';
import { content } from '../content';
import { apply, type Action } from '../engine/apply';
import { createGame, type GameState } from '../engine/state';
import { loadRun, saveRun, type SaveStorage } from '../save/save';

/** `abandon` drops the Run in progress; the engine itself never lets a Run be replaced. */
type GameAction = Action | { type: 'abandon' };
const reducer = (state: GameState, action: GameAction) =>
  action.type === 'abandon' ? createGame('app') : apply(state, action, content);

/** The saved game when there is one; else a fresh state, which `startRun` reseeds. */
export const initialGame = (storage: SaveStorage | null): GameState =>
  (storage && loadRun(storage)) || createGame('app');

/** Private browsing or a blocked setting can make `localStorage` throw: play without saving. */
export function browserStorage(): SaveStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The game state, saved after every change. */
export function useGame(storage: SaveStorage | null = browserStorage()) {
  const game = useReducer(reducer, storage, initialGame);
  const [state] = game;
  useEffect(() => {
    if (storage) saveRun(storage, state);
  }, [storage, state]);
  return game;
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
