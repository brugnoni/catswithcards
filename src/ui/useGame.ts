import { useEffect, useReducer } from 'react';
import { content } from '../content';
import { apply, type Action } from '../engine/apply';
import { createGame, type GameState } from '../engine/state';
import { loadRun, saveRun, type SaveStorage } from '../save/save';

/**
 * `abandon` drops the Run in progress; the engine itself never lets a Run be replaced. `tick` adds
 * play time and `earned` records achievements with the Run: the engine has no clock and no profile.
 */
type GameAction =
  | Action
  | { type: 'abandon' }
  | { type: 'tick'; ms: number }
  | { type: 'earned'; ids: readonly string[] };
export const reducer = (state: GameState, action: GameAction): GameState => {
  const { run } = state;
  switch (action.type) {
    case 'abandon':
      return createGame('app');
    case 'tick':
      return run && !run.outcome
        ? { ...state, run: { ...run, playMs: run.playMs + action.ms } }
        : state;
    case 'earned':
      return run ? { ...state, run: { ...run, earned: [...run.earned, ...action.ids] } } : state;
    default:
      return apply(state, action, content);
  }
};

/** How often play time is counted, and the most one count may add (a sleeping computer is not play). */
const TICK_MS = 5_000;
const MAX_TICK_MS = 10_000;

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
  const [, dispatch] = game;
  // Play time counts only while the page is visible.
  useEffect(() => {
    let last = performance.now();
    const count = () => {
      const now = performance.now();
      dispatch({ type: 'tick', ms: Math.min(now - last, MAX_TICK_MS) });
      last = now;
    };
    const timer = setInterval(() => document.visibilityState === 'visible' && count(), TICK_MS);
    const onVisibility = () =>
      document.visibilityState === 'hidden' ? count() : (last = performance.now());
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [dispatch]);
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
