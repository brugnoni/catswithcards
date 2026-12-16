import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from '../engine/apply';
import { createGame, type GameState, type Run } from '../engine/state';
import { DEFAULT_AUDIO, type Profile } from '../save/save';
import { buyUnlock, openedLevel, payout, payRun } from './progress';

const profile: Profile = {
  settings: {},
  fish: 7,
  unlocks: [],
  openLevel: 0,
  lastLevel: 0,
  achievements: [],
  wonWith: [],
  seenEvents: [],
  cosmetics: [],
  ...DEFAULT_AUDIO,
};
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
      openLevel: 1,
      lastLevel: 0,
      achievements: [],
      wonWith: [],
      seenEvents: [],
      cosmetics: [],
      ...DEFAULT_AUDIO,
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

describe('Mischief levels', () => {
  const won = (mischief: number) => game({ outcome: 'won', mischief });

  it('a win at the highest open level opens the next one', () => {
    expect(payRun(profile, won(0)).openLevel).toBe(1);
    expect(payRun({ ...profile, openLevel: 3 }, won(3)).openLevel).toBe(4);
  });

  it('a win below the highest level, a loss or an abandoned Run opens nothing', () => {
    const open = { ...profile, openLevel: 3 };
    expect(openedLevel(open, won(2))).toBeNull();
    expect(openedLevel(open, game({ outcome: 'lost', mischief: 3 }))).toBeNull();
    expect(payRun(open, game({ mischief: 3 })).openLevel).toBe(3);
  });

  it('the top level opens nothing more', () => {
    const top = { ...profile, openLevel: 10 };
    expect(payRun(top, won(10)).openLevel).toBe(10);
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
