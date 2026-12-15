import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from '../engine/apply';
import { createGame, type GameState, type Run } from '../engine/state';
import type { Profile } from '../save/save';
import { buyUnlock, payout, payRun } from './progress';

const profile: Profile = { settings: {}, fish: 7, unlocks: [] };
const base = apply(createGame('p'), { type: 'startRun', party: ['white'], seed: 'p' }, content);
const game = (run: Partial<Run>): GameState => ({ ...base, run: { ...base.run!, ...run } });

describe('payRun', () => {
  it('pays a win: 24 floors, elites and 3 bosses', () => {
    const won = game({
      act: 3,
      outcome: 'won',
      position: { floor: 8, column: 0 },
      elites: 2,
      bosses: 3,
    });
    expect(payout(won).lines.map((line) => line.fish)).toEqual([24, 10, 30]);
    expect(payRun(profile, won)).toEqual({
      settings: {},
      fish: 7 + 64,
      finishedRun: true,
      unlocks: [],
    });
  });

  it('pays a loss in act 2 for the floors of both acts', () => {
    const lost = game({ act: 2, position: { floor: 3, column: 0 }, elites: 1, bosses: 1 });
    expect(payout(lost).total).toBe(11 + 5 + 10);
  });

  it('pays an abandoned Run at the start of an act for the acts behind it', () => {
    expect(payout(game({ act: 2 })).total).toBe(8);
    expect(payout(game({})).total).toBe(0);
  });

  it('keeps the first-Run suggestion after an abandoned Run, not after a finished one', () => {
    expect(payRun(profile, game({ act: 2 })).finishedRun).toBeFalsy();
    expect(payRun(profile, game({ outcome: 'lost' })).finishedRun).toBe(true);
  });

  it('pays nothing without a Run', () => {
    expect(payRun(profile, createGame('p')).fish).toBe(7);
  });
});

describe('buyUnlock', () => {
  const unlock = { id: 'u', price: 5, events: [], cards: [] };

  it('takes the price once', () => {
    const bought = buyUnlock(profile, unlock);
    expect(bought).toMatchObject({ fish: 2, unlocks: ['u'] });
    expect(buyUnlock(bought, unlock)).toBe(bought);
  });

  it('is refused without enough Fish', () => {
    const poor = { ...profile, fish: 4 };
    expect(buyUnlock(poor, unlock)).toBe(poor);
  });
});
