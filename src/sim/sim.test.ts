import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from '../engine/apply';
import { createGame } from '../engine/state';
import type { Color, ContentSet } from '../engine/types';
import { casual } from './casual';
import { runOnce } from './runner';

const PARTIES: Color[][] = [
  ['white'],
  ['red'],
  ['green'],
  ['black'],
  ['white', 'red'],
  ['white', 'green'],
  ['red', 'green'],
  ['white', 'red', 'green'],
];

describe('runOnce', () => {
  it('gives the same result for the same seed and party', () => {
    const run = () => runOnce({ seed: 'a', party: ['white', 'red'], bot: casual }, content);
    expect(run()).toEqual(run());
  });

  it.each(PARTIES)('finishes a Run for %s under the action limit', (...party) => {
    const result = runOnce({ seed: 'limit', party, bot: casual }, content);
    expect(result.floorReached).toBeGreaterThan(0);
    expect(result.fights.length).toBeGreaterThan(0);
  });

  it('throws when the bot plays an invalid action', () => {
    const bad = { ...casual, fightAction: () => ({ type: 'finishNode' as const }) };
    expect(() => runOnce({ seed: 'x', party: ['white'], bot: bad }, content)).toThrow(/invalid/);
  });
});

describe('casual fight play', () => {
  const card = (id: string, cost: number, damage: number) => ({
    id,
    colors: [],
    cost,
    rarity: 'basic' as const,
    type: 'attack' as const,
    target: 'enemy' as const,
    effects: [{ op: 'damage' as const, amount: damage }],
    keywords: [],
    tags: [],
  });
  const fake: ContentSet = {
    ...content,
    cats: [
      { color: 'white', baseHp: 30, basicAttack: 'small', basicBlock: 'small', signature: 'big' },
    ],
    cards: [card('small', 0, 1), card('big', 1, 999)],
    enemies: [
      {
        id: 'rat',
        hp: { min: 10, max: 10 },
        pattern: { kind: 'sequence', intents: [{ type: 'block', amount: 1 }] },
      },
    ],
    encounters: [{ id: 'e', act: 1, kind: 'fight', enemies: ['rat'] }],
  };

  it('picks a lethal card over a higher damage per energy one', () => {
    const start = apply(
      createGame('s'),
      { type: 'startFight', party: ['white'], encounterId: 'e' },
      fake,
    );
    const state = { ...start, fight: { ...start.fight!, hand: ['small', 'big'] } };
    expect(casual.fightAction(state, fake)).toEqual({ type: 'playCard', handIndex: 1, target: 0 });
  });
});
