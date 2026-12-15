import { describe, expect, it } from 'vitest';
import { apply } from '../apply';
import { createGame, type CatState, type Fight, type GameState } from '../state';
import { COLORS, type CardDef, type Color, type ContentSet } from '../types';

const card = (id: string, colors: readonly Color[], over: Partial<CardDef> = {}): CardDef => ({
  id,
  colors,
  cost: 0,
  rarity: 'basic',
  type: 'attack',
  target: 'enemy',
  effects: [{ op: 'damage', amount: 100 }],
  keywords: [],
  tags: [],
  ...over,
});

const content: ContentSet = {
  cats: COLORS.map((color) => ({
    color,
    baseHp: 30,
    basicAttack: `${color}.attack`,
    basicBlock: `${color}.attack`,
    signature: `${color}.attack`,
  })),
  cards: [
    ...COLORS.map((color) => card(`${color}.attack`, [color])),
    card('white.pair', ['white', 'red']),
    card('colorless.zap', []),
  ],
  enemies: [
    {
      id: 'rat',
      hp: { min: 10, max: 10 },
      pattern: { kind: 'sequence', intents: [{ type: 'attackAll', amount: 5 }] },
    },
  ],
  encounters: [{ id: 'fight', act: 1, kind: 'fight', enemies: ['rat'] }],
  relics: [],
  events: [],
  completePools: [],
  unlocks: [],
};

const start = () =>
  apply(
    createGame('seed'),
    { type: 'startFight', party: ['white', 'red'], encounterId: 'fight' },
    content,
  );
const fight = (state: GameState): Fight => {
  if (!state.fight) throw new Error('no fight');
  return state.fight;
};
const withFight = (state: GameState, over: Partial<Fight>): GameState => ({
  ...state,
  fight: { ...fight(state), ...over },
});
const withCats = (state: GameState, ...over: Partial<CatState>[]) =>
  withFight(state, { cats: fight(state).cats.map((cat, i) => ({ ...cat, ...over[i] })) });
const play = (state: GameState) => apply(state, { type: 'playCard', handIndex: 0 }, content);
const end = (state: GameState) => apply(state, { type: 'endTurn' }, content);

describe('falling', () => {
  it('clears the block and statuses of a cat at 0 HP', () => {
    const state = withCats(start(), { hp: 5, statuses: { weak: 3, exposed: 3 } });
    const [white, red] = fight(end(state)).cats;
    expect(white).toMatchObject({ hp: 0, block: 0, statuses: {} });
    expect(red?.hp).toBeGreaterThan(0);
    expect(fight(end(state)).outcome).toBeNull();
  });

  it('makes its cards and multicolor cards with its color unplayable, but not colorless ones', () => {
    const state = withCats(start(), {}, { hp: 0 });
    for (const id of ['red.attack', 'white.pair']) {
      const holding = withFight(state, { hand: [id] });
      expect(play(holding)).toBe(holding);
    }
    for (const id of ['white.attack', 'colorless.zap']) {
      const holding = withFight(state, { hand: [id] });
      expect(play(holding)).not.toBe(holding);
    }
  });

  it('still cycles the cards of a fallen cat', () => {
    const state = withFight(withCats(start(), {}, { hp: 0 }), {
      hand: ['red.attack'],
      drawPile: [],
      discardPile: [],
    });
    expect(fight(end(state)).hand).toEqual(['red.attack']);
  });
});

describe('end of fight', () => {
  it('wins when every enemy is at 0 HP and stands fallen cats with 1 HP', () => {
    const state = withFight(withCats(start(), {}, { hp: 0 }), { hand: ['white.attack'] });
    const after = play(state);
    expect(fight(after).outcome).toBe('won');
    expect(fight(after).cats[1]?.hp).toBe(1);
    expect(end(after)).toBe(after);
  });

  it('leaves fallen cats down when the fight does not revive them (Mischief 3)', () => {
    const state = withFight(withCats(start(), {}, { hp: 0 }), {
      hand: ['white.attack'],
      revive: false,
    });
    expect(fight(play(state)).cats[1]?.hp).toBe(0);
  });

  it('loses when every cat has fallen', () => {
    const after = end(withCats(start(), { hp: 1 }, { hp: 1 }));
    expect(fight(after)).toMatchObject({ outcome: 'lost', turn: 1 });
    expect(fight(after).cats.map((cat) => cat.hp)).toEqual([0, 0]);
  });

  it('wins when Poison kills the last enemy, even at the turn cap', () => {
    const state = start();
    const poisoned = withFight(state, {
      turn: 29,
      enemies: fight(state).enemies.map((enemy) => ({ ...enemy, statuses: { poison: 10 } })),
    });
    expect(fight(end(poisoned))).toMatchObject({ outcome: 'won', turn: 29 });
  });
});
