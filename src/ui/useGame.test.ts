import { describe, expect, it } from 'vitest';
import { keyCommand } from './useGame';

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
