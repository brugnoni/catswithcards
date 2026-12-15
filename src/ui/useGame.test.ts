import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from '../engine/apply';
import { createGame } from '../engine/state';
import { saveRun } from '../save/save';
import { initialGame, keyCommand, reducer } from './useGame';

describe('keyCommand', () => {
  it('maps 1 to 0 to the hand cards in order', () => {
    expect(keyCommand('1')).toEqual({ type: 'select', index: 0 });
    expect(keyCommand('9')).toEqual({ type: 'select', index: 8 });
    expect(keyCommand('0')).toEqual({ type: 'select', index: 9 });
  });

  it.each([
    ['Tab', 'cycle'],
    ['Enter', 'play'],
    ['e', 'endTurn'],
    ['E', 'endTurn'],
    ['Escape', 'cancel'],
    ['d', 'drawPile'],
    ['S', 'discardPile'],
  ])('maps %s to %s', (key, type) => {
    expect(keyCommand(key)).toEqual({ type });
  });

  it('ignores other keys', () => {
    for (const key of ['x', 'Shift', 'F1', 'toString', ' ']) expect(keyCommand(key)).toBeNull();
  });
});

describe('initialGame', () => {
  it('resumes a saved Run and otherwise starts fresh', () => {
    const items: Record<string, string> = {};
    const storage = {
      getItem: (key: string) => items[key] ?? null,
      setItem: (key: string, value: string) => void (items[key] = value),
      removeItem: (key: string) => void delete items[key],
    };
    expect(initialGame(storage).run).toBeNull();
    expect(initialGame(null).run).toBeNull();
    const state = apply(
      createGame('s'),
      { type: 'startRun', party: ['white'], seed: 's' },
      content,
    );
    saveRun(storage, state);
    expect(initialGame(storage)).toEqual(state);
  });
});

describe('reducer', () => {
  const run = apply(createGame('s'), { type: 'startRun', party: ['white'], seed: 's' }, content);

  it('adds play time and earned achievements to the Run in progress', () => {
    const ticked = reducer(reducer(run, { type: 'tick', ms: 5000 }), { type: 'tick', ms: 2500 });
    expect(ticked.run!.playMs).toBe(7500);
    expect(reducer(ticked, { type: 'earned', ids: ['firstPounce'] }).run!.earned).toEqual([
      'firstPounce',
    ]);
  });

  it('counts no time outside a Run or after it ended', () => {
    const none = createGame('s');
    expect(reducer(none, { type: 'tick', ms: 5000 })).toBe(none);
    const over = { ...run, run: { ...run.run!, outcome: 'lost' as const } };
    expect(reducer(over, { type: 'tick', ms: 5000 })).toBe(over);
  });

  it('keeps the play time and the earned list through a reload', () => {
    const items: Record<string, string> = {};
    const storage = {
      getItem: (key: string) => items[key] ?? null,
      setItem: (key: string, value: string) => void (items[key] = value),
      removeItem: (key: string) => void delete items[key],
    };
    saveRun(
      storage,
      reducer(reducer(run, { type: 'tick', ms: 4000 }), { type: 'earned', ids: ['topCat'] }),
    );
    expect(initialGame(storage).run).toMatchObject({ playMs: 4000, earned: ['topCat'] });
  });
});
