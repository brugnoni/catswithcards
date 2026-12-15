import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from '../engine/apply';
import { createGame } from '../engine/state';
import { saveRun } from '../save/save';
import { initialGame, keyCommand } from './useGame';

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
