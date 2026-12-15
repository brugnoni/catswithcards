import { describe, expect, it } from 'vitest';
import { apply, type Action } from '../apply';
import { createGame, type Fight, type GameState } from '../state';
import { COLORS, type CardDef, type Color, type ContentSet } from '../types';

const card = (color: Color, name: string, over: Partial<CardDef> = {}): CardDef => ({
  id: `${color}.${name}`,
  colors: [color],
  cost: 1,
  rarity: 'basic',
  type: 'attack',
  target: 'enemy',
  effects: [],
  keywords: [],
  tags: [],
  ...over,
});

const BASE_HP = { white: 34, blue: 26, black: 28, red: 28, green: 32 };

const content: ContentSet = {
  cats: COLORS.map((color) => ({
    color,
    baseHp: BASE_HP[color],
    basicAttack: `${color}.attack`,
    basicBlock: `${color}.block`,
    signature: `${color}.signature`,
  })),
  cards: COLORS.flatMap((color) => [
    card(color, 'attack'),
    card(color, 'block'),
    card(color, 'signature', color === 'green' ? { keywords: ['retain'] } : {}),
  ]),
  enemies: [{ id: 'rat', hp: { min: 10, max: 12 }, pattern: { kind: 'sequence', intents: [] } }],
  encounters: [{ id: 'twoRats', act: 1, kind: 'fight', enemies: ['rat', 'rat'] }],
  relics: [],
  events: [],
  completePools: [],
  unlocks: [],
};

const start = (party: Color[], seed = 'seed') =>
  apply(createGame(seed), { type: 'startFight', party, encounterId: 'twoRats' }, content);
const fight = (state: GameState): Fight => {
  if (!state.fight) throw new Error('no fight');
  return state.fight;
};
const withFight = (state: GameState, over: Partial<Fight>): GameState => ({
  ...state,
  fight: { ...fight(state), ...over },
});
const endTurn = (state: GameState) => apply(state, { type: 'endTurn' }, content);
const counts = (ids: readonly string[]) => {
  const result: Record<string, number> = {};
  for (const id of ids) result[id] = (result[id] ?? 0) + 1;
  return result;
};
const allCards = (f: Fight) => [...f.drawPile, ...f.hand, ...f.discardPile];

describe('startFight', () => {
  it('builds a 12-card deck and HP for 1 cat', () => {
    const f = fight(start(['white']));
    expect(counts(allCards(f))).toEqual({
      'white.attack': 5,
      'white.block': 4,
      'white.signature': 3,
    });
    expect(f.cats).toEqual([{ color: 'white', hp: 81, maxHp: 81, block: 0, statuses: {} }]);
  });

  it('builds the deck and HP for 2 cats', () => {
    const f = fight(start(['white', 'blue']));
    expect(counts(allCards(f))).toEqual({
      'white.attack': 3,
      'white.block': 2,
      'white.signature': 1,
      'blue.attack': 3,
      'blue.block': 2,
      'blue.signature': 1,
    });
    expect(f.cats.map((cat) => cat.maxHp)).toEqual([51, 39]);
  });

  it('builds the deck and HP for 3 cats', () => {
    const f = fight(start(['red', 'black', 'green']));
    expect(counts(allCards(f))).toEqual({
      'red.attack': 2,
      'red.block': 1,
      'red.signature': 1,
      'black.attack': 2,
      'black.block': 1,
      'black.signature': 1,
      'green.attack': 2,
      'green.block': 1,
      'green.signature': 1,
    });
    expect(f.cats.map((cat) => cat.maxHp)).toEqual([35, 35, 40]);
  });

  it('starts turn 1 with 3 energy, 5 cards and the encounter enemies', () => {
    const f = fight(start(['white']));
    expect(f).toMatchObject({ turn: 1, energy: 3, outcome: null, discardPile: [] });
    expect(f.hand).toHaveLength(5);
    expect(f.drawPile).toHaveLength(7);
    expect(f.enemies).toHaveLength(2);
    for (const enemy of f.enemies) {
      expect(enemy).toMatchObject({ id: 'rat', hp: enemy.maxHp, block: 0 });
      expect(enemy.hp).toBeGreaterThanOrEqual(10);
      expect(enemy.hp).toBeLessThanOrEqual(12);
    }
  });

  it('rejects a bad party, an unknown encounter or a fight already running', () => {
    const game = createGame('seed');
    const bad: Action[] = [
      { type: 'startFight', party: [], encounterId: 'twoRats' },
      { type: 'startFight', party: ['red', 'red'], encounterId: 'twoRats' },
      { type: 'startFight', party: ['red', 'blue', 'white', 'green'], encounterId: 'twoRats' },
      { type: 'startFight', party: ['red'], encounterId: 'nope' },
    ];
    for (const action of bad) expect(apply(game, action, content)).toBe(game);
    const running = start(['red']);
    expect(
      apply(running, { type: 'startFight', party: ['red'], encounterId: 'twoRats' }, content),
    ).toBe(running);
  });
});

describe('endTurn', () => {
  it('discards the hand, resets block and energy and draws 5', () => {
    let state = start(['white']);
    const before = fight(state);
    state = withFight(state, {
      energy: 0,
      cats: before.cats.map((cat) => ({ ...cat, block: 7 })),
    });
    const after = fight(endTurn(state));
    expect(after).toMatchObject({ turn: 2, energy: 3, discardPile: before.hand });
    expect(after.cats[0]?.block).toBe(0);
    expect(after.hand).toEqual(before.drawPile.slice(0, 5));
  });

  it('keeps Retain cards', () => {
    const state = withFight(start(['green']), { hand: ['green.signature', 'green.attack'] });
    const after = fight(endTurn(state));
    expect(after.hand).toHaveLength(6);
    expect(after.hand[0]).toBe('green.signature');
    expect(after.discardPile).toEqual(['green.attack']);
  });

  it('discards cards drawn past the hand limit of 10', () => {
    const state = withFight(start(['green']), {
      hand: Array<string>(8).fill('green.signature'),
      drawPile: ['green.attack', 'green.attack', 'green.block', 'green.block', 'green.block'],
      discardPile: [],
    });
    const after = fight(endTurn(state));
    expect(after.hand).toHaveLength(10);
    expect(after.discardPile).toEqual(['green.block', 'green.block', 'green.block']);
  });

  it('reshuffles the discard pile when the draw pile runs out', () => {
    const state = withFight(start(['white']), {
      hand: [],
      drawPile: ['white.attack', 'white.attack'],
      discardPile: ['white.block', 'white.block', 'white.block', 'white.signature'],
    });
    const after = endTurn(state);
    expect(fight(after).hand.slice(0, 2)).toEqual(['white.attack', 'white.attack']);
    expect(fight(after).hand).toHaveLength(5);
    expect(fight(after).drawPile).toHaveLength(1);
    expect(fight(after).discardPile).toEqual([]);
    expect(after.streams.shuffle).not.toEqual(state.streams.shuffle);
  });

  it('draws what there is when every other card is retained', () => {
    const state = withFight(start(['green']), {
      hand: ['green.signature'],
      drawPile: [],
      discardPile: [],
    });
    expect(fight(endTurn(state)).hand).toEqual(['green.signature']);
  });

  it('is deterministic for a seed', () => {
    const play = (seed: string) => {
      let state = start(['white', 'red'], seed);
      const hands = [fight(state).hand];
      for (let i = 0; i < 6; i++) {
        state = endTurn(state);
        hands.push(fight(state).hand);
      }
      return hands;
    };
    expect(play('a')).toEqual(play('a'));
    expect(play('a')).not.toEqual(play('b'));
  });
});

describe('playCard', () => {
  it('spends energy and discards the card', () => {
    const state = start(['white']);
    const [first, ...rest] = fight(state).hand;
    const after = fight(apply(state, { type: 'playCard', handIndex: 0 }, content));
    expect(after).toMatchObject({ energy: 2, hand: rest, discardPile: [first] });
  });

  it('returns the same object for an invalid action', () => {
    const state = start(['white']);
    const play = (s: GameState, handIndex: number) =>
      apply(s, { type: 'playCard', handIndex }, content);
    expect(play(state, 5)).toBe(state);
    expect(play(state, -1)).toBe(state);
    const tired = withFight(state, { energy: 0 });
    expect(play(tired, 0)).toBe(tired);
    for (const outcome of ['won', 'lost'] as const) {
      const over = withFight(state, { outcome });
      expect(play(over, 0)).toBe(over);
      expect(endTurn(over)).toBe(over);
    }
    const idle = createGame('seed');
    expect(play(idle, 0)).toBe(idle);
    expect(endTurn(idle)).toBe(idle);
  });

  it('cannot play a curse', () => {
    const curses: ContentSet = {
      ...content,
      cards: [...content.cards, card('white', 'hairball', { type: 'curse', cost: 0 })],
    };
    const state = withFight(start(['white']), { hand: ['white.hairball'] });
    expect(apply(state, { type: 'playCard', handIndex: 0 }, curses)).toBe(state);
  });
});
