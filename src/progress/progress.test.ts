import { describe, expect, it } from 'vitest';
import { createGame, type GameState } from '../engine/state';
import type { Profile } from '../save/save';
import { payout, payRun } from './progress';

const profile: Profile = { settings: {}, fish: 7 };
const map = Array.from({ length: 8 }, () => []);
const game = (run: Record<string, unknown>): GameState => ({
  ...createGame('p'),
  run: { act: 1, map, position: null, elites: 0, bosses: 0, outcome: null, ...run } as never,
});

describe('payRun', () => {
  it('pays a win: 24 floors, elites and 3 bosses', () => {
    const won = game({ act: 3, position: { floor: 8, column: 0 }, elites: 2, bosses: 3 });
    expect(payout(won).lines.map((line) => line.fish)).toEqual([24, 10, 30]);
    expect(payRun(profile, won)).toEqual({ settings: {}, fish: 7 + 64, finishedRun: true });
  });

  it('pays a loss in act 2 for the floors of both acts', () => {
    const lost = game({ act: 2, position: { floor: 3, column: 0 }, elites: 1, bosses: 1 });
    expect(payout(lost).total).toBe(11 + 5 + 10);
  });

  it('pays an abandoned Run at the start of an act for the acts behind it', () => {
    expect(payout(game({ act: 2 })).total).toBe(8);
    expect(payout(game({})).total).toBe(0);
  });

  it('pays nothing without a Run', () => {
    expect(payRun(profile, createGame('p')).fish).toBe(7);
  });
});
