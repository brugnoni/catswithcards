import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from './apply';
import { actsTwice, enrageTurn, scaleGold, scaleHp } from './mischief';
import { createStreams } from './rng';
import { rollCards } from './run/rewards';
import { createGame, type GameState } from './state';
import type { ContentSet } from './types';

const fake: ContentSet = {
  ...content,
  enemies: [
    {
      id: 'boss',
      hp: { min: 200, max: 200 },
      pattern: { kind: 'sequence', intents: [{ type: 'attackAll', amount: 5 }] },
    },
    {
      id: 'calm',
      hp: { min: 50, max: 50 },
      pattern: { kind: 'sequence', intents: [{ type: 'block', amount: 1 }] },
    },
  ],
  encounters: [
    { id: 'b', act: 3, kind: 'boss', enemies: ['boss'] },
    { id: 'c', act: 1, kind: 'fight', enemies: ['calm'] },
  ],
};

/** A Run of one white cat standing in a single fight or act 3 boss node. */
const fighting = (kind: 'boss' | 'fight', mischief: number): GameState => {
  const begin = apply(
    createGame('s'),
    { type: 'startRun', party: ['white'], seed: 's', mischief },
    fake,
  );
  const run = {
    ...begin.run!,
    act: kind === 'boss' ? 3 : 1,
    map: [[{ kind, next: [] }]],
  };
  return apply({ ...begin, run }, { type: 'chooseNode', column: 0 }, fake);
};
const end = (state: GameState) => apply(state, { type: 'endTurn' }, fake);
const hp = (state: GameState) => state.fight!.cats[0]!.hp;
/** The HP lost on each of the next turns. */
const losses = (state: GameState, turns: number) => {
  const lost: number[] = [];
  for (let i = 0; i < turns; i++) {
    const next = end(state);
    lost.push(hp(state) - hp(next));
    state = next;
  }
  return lost;
};

describe('Mischief 6 to 10', () => {
  it('level 6 starts the Run with a Hairball curse', () => {
    const deck = (mischief: number) =>
      apply(createGame('s'), { type: 'startRun', party: ['white'], seed: 's', mischief }, content)
        .run!.deck;
    expect(deck(6).filter((id) => id === 'curse.hairball')).toHaveLength(1);
    expect(deck(6)).toHaveLength(deck(5).length + 1);
    expect(deck(5)).not.toContain('curse.hairball');
  });

  it('level 7 lowers gold by 25 %, rounded down, on the total after relic bonuses', () => {
    expect([15, 20, 30, 75].map((gold) => scaleGold(gold, 7))).toEqual([11, 15, 22, 56]);
    expect(scaleGold(20, 6)).toBe(20);
  });

  it('level 8 enrages enemies from turn 9', () => {
    const enraged = (mischief: number, turns: number) => {
      let state = fighting('fight', mischief);
      for (let i = 0; i < turns; i++) state = end(state);
      return state.fight!.enemies[0]!.statuses.enraged;
    };
    expect([enrageTurn(7), enrageTurn(8)]).toEqual([12, 9]);
    expect(enraged(8, 7)).toBeUndefined();
    expect(enraged(8, 8)).toBe(2);
    expect(enraged(7, 8)).toBeUndefined();
  });

  it('level 9 halves the rare odds of fights and elites, and leaves bosses alone', () => {
    const rare = (kind: 'fight' | 'elite', mischief: number) => {
      let found = 0;
      let total = 0;
      for (let i = 0; i < 1500; i++) {
        const [cards] = rollCards(
          createStreams(`r${i}`),
          ['white'],
          kind,
          3,
          content,
          true,
          mischief,
        );
        total += cards.length;
        found += cards.filter(
          (id) => content.cards.find((c) => c.id === id)?.rarity === 'rare',
        ).length;
      }
      return found / total;
    };
    for (const kind of ['fight', 'elite'] as const) {
      const [before, after] = [rare(kind, 8), rare(kind, 9)];
      expect(before).toBeGreaterThan(0);
      expect(after / before).toBeGreaterThan(0.3);
      expect(after / before).toBeLessThan(0.7);
    }
    const streams = createStreams('boss');
    expect(rollCards(streams, ['white'], 'boss', 3, content, true, 9)).toEqual(
      rollCards(streams, ['white'], 'boss', 3, content, true, 0),
    );
  });

  it('level 10 gives the act 3 boss 25 % more HP on top of level 4', () => {
    expect([9, 10].map((level) => scaleHp(200, level, 'boss', 3))).toEqual([230, 288]);
    expect(scaleHp(200, 10, 'boss', 2)).toBe(230);
    expect(scaleHp(200, 10, 'elite', 3)).toBe(230);
    expect(fighting('boss', 10).fight!.enemies[0]!.maxHp).toBe(288);
  });

  it('a level 10 boss acts once on turns 1 and 2 and twice on turn 3', () => {
    expect([2, 3, 6].map((turn) => actsTwice(10, turn))).toEqual([false, true, true]);
    expect(losses(fighting('boss', 10), 4)).toEqual([5, 5, 10, 5]);
    expect(losses(fighting('boss', 9), 3)).toEqual([5, 5, 5]);
  });

  it('shows the doubled intent before the player acts on turn 3', () => {
    let state = fighting('boss', 10);
    expect(state.fight!.enemies[0]!.intent!.twice).toBeUndefined();
    state = end(end(state));
    expect(state.fight!.turn).toBe(3);
    expect(state.fight!.enemies[0]!.intent!.twice).toBe(true);
  });

  it('a Delay moves the whole doubled intent to the next turn', () => {
    let state = end(end(fighting('boss', 10)));
    const enemy = state.fight!.enemies[0]!;
    state = {
      ...state,
      fight: {
        ...state.fight!,
        enemies: [{ ...enemy, statuses: { ...enemy.statuses, delay: 1 } }],
      },
    };
    const delayed = end(state);
    expect(hp(delayed)).toBe(hp(state));
    expect(delayed.fight!.turn).toBe(4);
    expect(delayed.fight!.enemies[0]!.intent!.twice).toBe(true);
    expect(hp(delayed) - hp(end(delayed))).toBe(10);
  });
});
