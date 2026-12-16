import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../content/achievements';
import { COSMETICS } from '../content/cosmetics';
import { toggleCosmetic } from './progress';
import { content } from '../content';
import { apply } from '../engine/apply';
import { createGame, type GameState, type Run } from '../engine/state';
import type { Color } from '../engine/types';
import { en } from '../i18n/en';
import { es } from '../i18n/es';
import { DEFAULT_AUDIO, type Profile } from '../save/save';
import { earn, newAchievements } from './progress';

const profile: Profile = {
  settings: {},
  fish: 0,
  unlocks: [],
  openLevel: 0,
  lastLevel: 0,
  achievements: [],
  wonWith: [],
  seenEvents: [],
  cosmetics: [],
  ...DEFAULT_AUDIO,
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
  const before = withRun(start(party), { act: 3, playMs: 30 * 60_000 });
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
  it('has 25 achievements with unique ids, each named and explained in both languages', () => {
    expect(ACHIEVEMENTS).toHaveLength(25);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(25);
    for (const { id } of ACHIEVEMENTS)
      for (const catalog of [en, es]) {
        expect(catalog).toHaveProperty([`achievement.${id}.name`]);
        expect(catalog).toHaveProperty([`achievement.${id}.condition`]);
      }
  });
});

describe('achievements 13 to 25', () => {
  const fight = (state: GameState, over: Partial<NonNullable<GameState['fight']>>): GameState => ({
    ...state,
    fight: { ...state.fight!, ...over },
  });
  const atBoss = (state: GameState) =>
    withRun(state, { map: [[{ kind: 'boss', next: [] }]], position: { floor: 1, column: 0 } });
  const cards = (count: number) => Array.from({ length: count }, () => 'white.paw');
  const wins = (over: Partial<Run>) => {
    const [before, after] = winning(['white']);
    return earned(withRun(before, over), withRun(after, over));
  };

  it('Nine Lives: 3 falls, not 2', () => {
    expect(wins({ falls: 3 })).toContain('nineLives');
    expect(wins({ falls: 2 })).not.toContain('nineLives');
  });

  it('Untouchable: a boss fight won with no HP lost, block aside', () => {
    const before = atBoss(inFight(start(['white'])));
    const won = (lostHp: boolean) => fight(wonFight(before), { lostHp });
    expect(earned(before, won(false))).toContain('untouchable');
    expect(earned(before, won(true))).not.toContain('untouchable');
    const plain = inFight(start(['white']));
    expect(earned(plain, fight(wonFight(plain), { lostHp: false }))).not.toContain('untouchable');
  });

  it('Fat Purse: 500 gold, not 499', () => {
    const state = start(['white']);
    expect(earned(state, withRun(state, { gold: 500 }))).toContain('fatPurse');
    expect(earned(state, withRun(state, { gold: 499 }))).not.toContain('fatPurse');
  });

  it('Minimalist: 10 cards, not 11; Hoarder: 40 cards, not 39', () => {
    expect(wins({ deck: cards(10) })).toContain('minimalist');
    expect(wins({ deck: cards(11) })).not.toContain('minimalist');
    expect(wins({ deck: cards(40) })).toContain('hoarder');
    expect(wins({ deck: cards(39) })).not.toContain('hoarder');
  });

  it('Overkill: 60 damage with one card, not 59', () => {
    const before = inFight(start(['white']));
    expect(earned(before, fight(before, { bestHit: 60 }))).toContain('overkill');
    expect(earned(before, fight(before, { bestHit: 59 }))).not.toContain('overkill');
  });

  it('Toxic: 50 Poison on one enemy, not 49. Fortress: 60 block on one cat, not 59', () => {
    const before = inFight(start(['white']));
    const poisoned = (poison: number) =>
      fight(before, {
        enemies: before.fight!.enemies.map((e, i) =>
          i === 0 ? { ...e, statuses: { poison } } : e,
        ),
      });
    expect(earned(before, poisoned(50))).toContain('toxic');
    expect(earned(before, poisoned(49))).not.toContain('toxic');
    const blocked = (block: number) =>
      fight(before, { cats: before.fight!.cats.map((c) => ({ ...c, block })) });
    expect(earned(before, blocked(60))).toContain('fortress');
    expect(earned(before, blocked(59))).not.toContain('fortress');
  });

  it('Zoomies: under 25 minutes of play, not exactly 25', () => {
    expect(wins({ playMs: 25 * 60_000 - 1 })).toContain('zoomies');
    expect(wins({ playMs: 25 * 60_000 })).not.toContain('zoomies');
  });

  it('Explorer: every event over many Runs, not one short', () => {
    const ids = content.events.map((e) => e.id);
    const state = start(['white']);
    expect(earned(state, state, { seenEvents: ids })).toContain('explorer');
    expect(earned(state, state, { seenEvents: ids.slice(1) })).not.toContain('explorer');
    // The events of the Run in progress count too.
    const met = withRun(state, { seenEvents: ids.slice(1) });
    expect(earned(state, met, { seenEvents: [ids[0]!] })).toContain('explorer');
    expect(earn(profile, state, met).seenEvents).toEqual(ids.slice(1));
  });

  it('Relic Hunter: 10 relics, not 9', () => {
    const state = start(['white']);
    const relics = (n: number) =>
      withRun(state, { relics: content.relics.slice(0, n).map((r) => r.id) });
    expect(earned(state, relics(10))).toContain('relicHunter');
    expect(earned(state, relics(9))).not.toContain('relicHunter');
  });

  it('Troublemaker: a win on Mischief 5 or more; Agent of Chaos: on 10', () => {
    expect(wins({ mischief: 4 })).not.toContain('troublemaker');
    expect(wins({ mischief: 5 })).toContain('troublemaker');
    expect(wins({ mischief: 5 })).not.toContain('agentOfChaos');
    expect(wins({ mischief: 10 })).toEqual(
      expect.arrayContaining(['troublemaker', 'agentOfChaos']),
    );
  });
});

describe('what the engine records for them', () => {
  const cat = (color: Color) => content.cats.find((c) => c.color === color)!;
  const fightOf = (party: Color[]) => inFight(start(party));
  const play = (state: GameState, hand: string[]) =>
    apply(
      { ...state, fight: { ...state.fight!, hand } },
      { type: 'playCard', handIndex: 0, target: 0 },
      content,
    );

  it('counts the damage of one card over its targets, block and overkill included', () => {
    const state = fightOf(['white']);
    const weak = state.fight!.enemies.map((e, i) => (i === 0 ? { ...e, hp: 1, block: 5 } : e));
    const hit = play({ ...state, fight: { ...state.fight!, enemies: weak } }, [
      cat('white').basicAttack,
    ]);
    expect(hit.fight!.bestHit).toBeGreaterThan(1);
    expect(hit.fight!.bestHit).toBe(hit.fight!.cardDamage);
  });

  it('remembers HP lost to Sacrifice, but not a card that costs none', () => {
    const state = fightOf(['black']);
    expect(play(state, ['black.ambush']).fight!.lostHp).toBe(true);
    expect(play(state, [cat('black').basicAttack]).fight!.lostHp).toBe(false);
  });

  it('counts a cat that fell in a won fight once, not one already down', () => {
    const state = fightOf(['white', 'red']);
    const { fight } = state;
    const winning = (down: number) => ({
      ...state,
      run: {
        ...state.run!,
        cats: state.run!.cats.map((c, i) => (i === 0 ? { ...c, hp: down } : c)),
      },
      fight: {
        ...fight!,
        hand: [cat('red').basicAttack],
        cats: fight!.cats.map((c, i) => (i === 0 ? { ...c, hp: 0 } : c)),
        enemies: fight!.enemies.map((e, i) => ({ ...e, hp: i === 0 ? 1 : 0 })),
      },
    });
    expect(play(winning(10), [cat('red').basicAttack]).run!.falls).toBe(1);
    expect(play(winning(0), [cat('red').basicAttack]).run!.falls).toBe(0);
  });
});

describe('cosmetics', () => {
  const base = {
    settings: {},
    fish: 0,
    unlocks: [],
    openLevel: 0,
    lastLevel: 0,
    wonWith: [],
    seenEvents: [],
    cosmetics: [],
    ...DEFAULT_AUDIO,
  };

  it('cannot turn on a locked one, and can once its achievement is earned', () => {
    const locked = { ...base, achievements: [] };
    expect(toggleCosmetic(locked, 'whiteHat')).toBe(locked);
    const earned = { ...base, achievements: ['whiteChampion'] };
    const on = toggleCosmetic(earned, 'whiteHat');
    expect(on.cosmetics).toEqual(['whiteHat']);
    expect(toggleCosmetic(on, 'whiteHat').cosmetics).toEqual([]);
  });

  it('keeps one card back in use', () => {
    const profile = { ...base, achievements: ['fullLitter', 'rainbow'] };
    const next = toggleCosmetic(toggleCosmetic(profile, 'litterBack'), 'rainbowBack');
    expect(next.cosmetics).toEqual(['rainbowBack']);
  });

  it('gives every cosmetic an achievement that exists', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(COSMETICS.filter((c) => !ids.includes(c.achievement))).toEqual([]);
    expect(COSMETICS).toHaveLength(9);
  });
});
