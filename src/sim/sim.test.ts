import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from '../engine/apply';
import { createGame } from '../engine/state';
import type { Color, ContentSet } from '../engine/types';
import { casual } from './casual';
import { tryhard } from './tryhard';
import { runOnce } from './runner';

const PARTIES: Color[][] = [
  ['white'],
  ['blue'],
  ['blue', 'red'],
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

describe('casual bot and Recall', () => {
  it('plays a Recall card when the discard pile has cards, and not when it is empty', () => {
    const start = apply(
      createGame('s'),
      { type: 'startFight', party: ['white'], encounterId: 'act1.crowAndRat' },
      content,
    );
    const fight = (discardPile: string[]) => ({
      ...start,
      fight: { ...start.fight!, hand: ['white.callToArms'], discardPile },
    });
    expect(casual.fightAction(fight(['white.paw']), content)).toEqual({
      type: 'playCard',
      handIndex: 0,
      target: undefined,
    });
    expect(casual.fightAction(fight([]), content)).toEqual({ type: 'endTurn' });
  });
});

describe('bots answering Scry', () => {
  const blue = apply(
    createGame('s'),
    { type: 'startFight', party: ['blue'], encounterId: 'act1.crowAndRat' },
    content,
  );
  const scrying = (drawPile: string[], scry: number) => ({
    ...blue,
    fight: { ...blue.fight!, drawPile, scry },
  });

  it.each([
    ['casual', casual],
    ['tryhard', tryhard],
  ])('%s discards curses first and keeps the cards it can play', (_name, bot) => {
    const state = scrying(['blue.swat', 'curse.hairball', 'blue.veil'], 2);
    expect(bot.fightAction(state, content)).toEqual({ type: 'scry', discard: [1] });
    expect(apply(state, bot.fightAction(state, content), content)).not.toBe(state);
  });

  it('discards a card that costs more than a turn of energy', () => {
    const dear = {
      ...content,
      cards: [...content.cards, { ...content.cards[0]!, id: 'white.dear', cost: 4 }],
    };
    const state = scrying(['white.dear', 'blue.swat'], 2);
    expect(casual.fightAction(state, dear)).toEqual({ type: 'scry', discard: [0] });
  });
});

describe('Mischief 10', () => {
  it.each(PARTIES.slice(0, 4))(
    'the casual bot finishes a Run for %s, won or lost, under the turn cap',
    (...party) => {
      const result = runOnce({ seed: 'm10', party, bot: casual, mischief: 10 }, content);
      expect(result.fights.length).toBeGreaterThan(0);
      expect(Math.max(...result.fights.map((fight) => fight.turns))).toBeLessThan(30);
    },
  );
});
