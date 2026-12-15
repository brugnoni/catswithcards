import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../content/achievements';
import { content } from '../content';
import { apply } from '../engine/apply';
import { createGame, type GameState, type Run } from '../engine/state';
import type { Color } from '../engine/types';
import { en } from '../i18n/en';
import { es } from '../i18n/es';
import type { Profile } from '../save/save';
import { earn, newAchievements } from './progress';

const profile: Profile = {
  settings: {},
  fish: 0,
  unlocks: [],
  openLevel: 0,
  lastLevel: 0,
  achievements: [],
  wonWith: [],
};
const start = (party: Color[]) =>
  apply(createGame('a'), { type: 'startRun', party, seed: 'a' }, content);
const inFight = (state: GameState) => apply(state, { type: 'chooseNode', column: 0 }, content);
const withRun = (state: GameState, run: Partial<Run>): GameState => ({
  ...state,
  run: { ...state.run!, ...run },
});
const wonFight = (state: GameState): GameState => ({
  ...state,
  fight: { ...state.fight!, outcome: 'won' },
});
/** The Run ends in a win: the state before it, and the state after. */
const winning = (party: Color[]) => {
  const before = withRun(start(party), { act: 3 });
  return [before, withRun(before, { outcome: 'won' })] as const;
};
const earned = (before: GameState, after: GameState, given: Partial<Profile> = {}) =>
  newAchievements({ ...profile, ...given }, before, after);

describe('achievements 1 to 12', () => {
  it('First Pounce: winning a fight, once', () => {
    const before = inFight(start(['white']));
    expect(earned(before, before)).toEqual([]);
    expect(earned(before, wonFight(before))).toEqual(['firstPounce']);
    expect(earned(wonFight(before), wonFight(before))).toEqual([]);
  });

  it('Backyard Cleared: beating the Act 1 boss, not a later one', () => {
    const before = start(['white']);
    expect(earned(before, withRun(before, { bosses: 1 }))).toEqual(['backyardCleared']);
    const act2 = withRun(before, { act: 2 });
    expect(earned(act2, withRun(act2, { bosses: 2 }))).toEqual([]);
  });

  it('Top Cat: winning a Run, not losing one', () => {
    const [before, after] = winning(['white']);
    expect(earned(before, after)).toContain('topCat');
    expect(earned(before, withRun(before, { outcome: 'lost' }))).toEqual([]);
  });

  it.each([
    [['white'], 'lonePaw'],
    [['white', 'blue'], 'bestFriends'],
    [['white', 'blue', 'black'], 'fullLitter'],
  ] as [Color[], string][])('a win with %j earns %s and no other size', (party, id) => {
    const [before, after] = winning(party);
    const sizes = ['lonePaw', 'bestFriends', 'fullLitter'];
    expect(earned(before, after).filter((found) => sizes.includes(found))).toEqual([id]);
  });

  it.each([
    ['white', 'whiteChampion'],
    ['blue', 'blueChampion'],
    ['black', 'blackChampion'],
    ['red', 'redChampion'],
    ['green', 'greenChampion'],
  ] as [Color, string][])('a win with %s in the party earns %s only', (color, id) => {
    const [before, after] = winning([color]);
    const champions = earned(before, after).filter((found) => found.endsWith('Champion'));
    expect(champions).toEqual([id]);
  });

  it('Rainbow: the colors won with add up over many Runs', () => {
    const [before, after] = winning(['white', 'blue', 'black']);
    expect(earned(before, after)).not.toContain('rainbow');
    const [before2, after2] = winning(['red', 'green']);
    expect(earned(before2, after2, { wonWith: ['white', 'blue', 'black'] })).toContain('rainbow');
    // A loss records nothing.
    const lost = withRun(before2, { outcome: 'lost' });
    expect(earn(profile, before2, lost).wonWith).toEqual([]);
    expect(earn(profile, before, after).wonWith).toEqual(['white', 'blue', 'black']);
  });
});

describe('earn', () => {
  it('pays 20 Fish per achievement and records it', () => {
    const before = inFight(start(['white']));
    const next = earn(profile, before, wonFight(before));
    expect(next).toMatchObject({ fish: 20, achievements: ['firstPounce'] });
  });

  it('pays nothing twice, and returns the same profile when nothing happened', () => {
    const before = inFight(start(['white']));
    const once = earn(profile, before, wonFight(before));
    expect(earn(once, before, wonFight(before))).toBe(once);
    expect(earn(profile, before, before)).toBe(profile);
  });

  it('a win with colors already recorded changes nothing new', () => {
    const [before, after] = winning(['white']);
    const known = {
      ...profile,
      achievements: ['topCat', 'lonePaw', 'whiteChampion'],
      wonWith: ['white' as Color],
    };
    expect(earn(known, before, after)).toBe(known);
  });

  it('keeps the Fish when the Run is lost later', () => {
    const before = inFight(start(['white']));
    const next = earn(profile, before, wonFight(before));
    expect(next.fish).toBe(20);
  });

  it('pays every achievement a win earns at once', () => {
    const [before, after] = winning(['white']);
    const next = earn(profile, before, after);
    expect(next.achievements.sort()).toEqual(['lonePaw', 'topCat', 'whiteChampion']);
    expect(next.fish).toBe(60);
  });
});

describe('the list', () => {
  it('has 12 achievements with unique ids, each named and explained in both languages', () => {
    expect(ACHIEVEMENTS).toHaveLength(12);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(12);
    for (const { id } of ACHIEVEMENTS)
      for (const catalog of [en, es]) {
        expect(catalog).toHaveProperty([`achievement.${id}.name`]);
        expect(catalog).toHaveProperty([`achievement.${id}.condition`]);
      }
  });
});
