import { describe, expect, it } from 'vitest';
import { apply } from '../apply';
import { createGame, type Fight, type GameState } from '../state';
import type { CardDef, Color, ContentSet, Effect } from '../types';

const card = (id: string, over: Partial<CardDef> = {}): CardDef => ({
  id,
  colors: [id.split('.')[0] as Color],
  cost: 0,
  rarity: 'common',
  type: 'skill',
  target: 'ally',
  effects: [],
  keywords: [],
  tags: [],
  ...over,
});
const attack = (id: string, effects: Effect[], over: Partial<CardDef> = {}) =>
  card(id, { type: 'attack', target: 'enemy', effects, ...over });
const amount = (
  op: 'damage' | 'block' | 'heal' | 'draw' | 'gainEnergy',
  value: number,
): Effect => ({
  op,
  amount: value,
});

const content: ContentSet = {
  cats: (['white', 'red'] as const).map((color) => ({
    color,
    baseHp: 30,
    basicAttack: `${color}.attack`,
    basicBlock: `${color}.block`,
    signature: `${color}.signature`,
  })),
  cards: [
    ...['white.attack', 'white.block', 'white.signature'].map((id) => card(id)),
    ...['red.attack', 'red.block', 'red.signature'].map((id) => card(id)),
    attack('red.hit', [amount('damage', 10)]),
    attack('red.sweep', [amount('damage', 3), amount('block', 2)], { target: 'allEnemies' }),
    card('white.guard', { effects: [amount('block', 5)] }),
    card('white.wall', { target: 'allAllies', effects: [amount('block', 4)] }),
    card('white.mend', { effects: [amount('heal', 8)] }),
    card('white.think', { target: 'none', effects: [amount('draw', 4)] }),
    card('white.purr', { target: 'none', cost: 1, effects: [amount('gainEnergy', 3)] }),
    attack('white.shame', [{ op: 'applyStatus', status: 'exposed', amount: 2 }]),
    attack('red.blood', [amount('damage', 10), { op: 'sacrifice', amount: 3 }]),
    card('white.once', { keywords: ['exhaust'] }),
    card('white.dear', { cost: 2 }),
  ],
  enemies: [{ id: 'rat', hp: { min: 40, max: 40 }, pattern: { kind: 'sequence', intents: [] } }],
  encounters: [{ id: 'twoRats', act: 1, kind: 'fight', enemies: ['rat', 'rat'] }],
  relics: [],
  events: [],
  completePools: [],
};

const fight = (state: GameState): Fight => {
  if (!state.fight) throw new Error('no fight');
  return state.fight;
};
/** A white (index 0) and red (index 1) fight with the given fields replaced. */
const start = (hand: string[], over: Partial<Fight> = {}): GameState => {
  const state = apply(
    createGame('seed'),
    { type: 'startFight', party: ['white', 'red'], encounterId: 'twoRats' },
    content,
  );
  return { ...state, fight: { ...fight(state), hand, ...over } };
};
const play = (state: GameState, target?: number, handIndex = 0) =>
  apply(state, { type: 'playCard', handIndex, target }, content);
const cats = (state: GameState) => fight(state).cats;
const enemies = (state: GameState) => fight(state).enemies;
const patch = <T>(units: readonly T[], index: number, over: Partial<T>): T[] =>
  units.map((unit, i) => (i === index ? { ...unit, ...over } : unit));

describe('effect ops', () => {
  it('damage: block absorbs first and HP stops at 0', () => {
    const state = start(['red.hit']);
    const blocked = start(['red.hit'], { enemies: patch(enemies(state), 0, { block: 4 }) });
    expect(enemies(play(blocked))[0]).toMatchObject({ block: 0, hp: 34 });
    const weakened = start(['red.hit'], { enemies: patch(enemies(state), 0, { hp: 3 }) });
    expect(enemies(play(weakened))[0]?.hp).toBe(0);
  });

  it('damage: Weak takes 25 % off and Exposed adds 50 %', () => {
    const state = start(['red.hit']);
    const weak = start(['red.hit'], { cats: patch(cats(state), 1, { statuses: { weak: 1 } }) });
    expect(enemies(play(weak))[0]?.hp).toBe(33);
    const exposed = start(['red.hit'], {
      enemies: patch(enemies(state), 0, { statuses: { exposed: 1 } }),
    });
    expect(enemies(play(exposed))[0]?.hp).toBe(25);
  });

  it('damage: hits the chosen enemy or all of them, block goes to the owner', () => {
    expect(enemies(play(start(['red.hit']), 1)).map((e) => e.hp)).toEqual([40, 30]);
    const after = play(start(['red.sweep']));
    expect(enemies(after).map((e) => e.hp)).toEqual([37, 37]);
    expect(cats(after).map((c) => c.block)).toEqual([0, 2]);
  });

  it('block: goes to the owner by default, to another cat when chosen', () => {
    expect(cats(play(start(['white.guard']))).map((c) => c.block)).toEqual([5, 0]);
    expect(cats(play(start(['white.guard']), 1)).map((c) => c.block)).toEqual([0, 5]);
  });

  it('sacrifice: pays HP through block, and a card is unplayable at that many HP or fewer', () => {
    const state = start(['red.blood']);
    const blocked = start(['red.blood'], { cats: patch(cats(state), 1, { block: 9 }) });
    expect(cats(play(blocked))[1]).toMatchObject({ hp: 42, block: 9 });
    const four = start(['red.blood'], { cats: patch(cats(state), 1, { hp: 4 }) });
    expect(cats(play(four))[1]?.hp).toBe(1);
    const three = start(['red.blood'], { cats: patch(cats(state), 1, { hp: 3 }) });
    expect(play(three)).toBe(three);
    expect(enemies(play(three))[0]?.hp).toBe(40);
  });

  it('allAllies: hits every standing cat', () => {
    expect(cats(play(start(['white.wall']))).map((c) => c.block)).toEqual([4, 4]);
    const fallen = start(['white.wall'], {
      cats: patch(cats(start([])), 1, { hp: 0 }),
    });
    expect(cats(play(fallen)).map((c) => c.block)).toEqual([4, 0]);
  });

  it('heal: stops at max HP', () => {
    const state = start(['white.mend'], { cats: patch(cats(start([])), 0, { hp: 45 }) });
    expect(cats(play(state))[0]?.hp).toBe(45);
  });

  it('draw: draws without drawing itself', () => {
    const state = start(['white.think'], {
      drawPile: ['red.attack'],
      discardPile: ['red.block'],
    });
    const after = fight(play(state));
    expect(after.hand).toEqual(['red.attack', 'red.block']);
    expect(after.discardPile).toEqual(['white.think']);
  });

  it('applyStatus: adds turns to the target', () => {
    const once = play(start(['white.shame', 'white.shame']));
    expect(enemies(once)[0]?.statuses).toEqual({ exposed: 2 });
    expect(enemies(play(once))[0]?.statuses).toEqual({ exposed: 4 });
  });

  it('gainEnergy: adds after paying the cost', () => {
    expect(fight(play(start(['white.purr'], { energy: 1 }))).energy).toBe(2);
  });

  it('exhaust: removes the card', () => {
    expect(fight(play(start(['white.once']))).discardPile).toEqual([]);
  });
});

describe('invalid plays', () => {
  it('returns the same object for a bad target or too little energy', () => {
    const dead = start(['red.hit'], { enemies: patch(enemies(start([])), 1, { hp: 0 }) });
    expect(play(dead, 1)).toBe(dead);
    expect(play(dead, 2)).toBe(dead);
    const guard = start(['white.guard']);
    expect(play(guard, 2)).toBe(guard);
    const poor = start(['white.dear'], { energy: 1 });
    expect(play(poor)).toBe(poor);
  });
});

describe('caps', () => {
  it('allows 60 actions per turn and resets on the next one', () => {
    const state = start(['white.guard', 'white.guard'], { actions: 59 });
    const last = play(state);
    expect(fight(last).actions).toBe(60);
    expect(play(last)).toBe(last);
    expect(fight(apply(last, { type: 'endTurn' }, content)).actions).toBe(0);
  });

  it('gives at most 2 extra energy per turn', () => {
    let state = start(['white.purr', 'white.purr'], { energy: 3 });
    state = play(play(state));
    expect(fight(state)).toMatchObject({ energy: 3, extraEnergy: 2 });
    expect(fight(apply(state, { type: 'endTurn' }, content)).extraEnergy).toBe(0);
  });

  it('gives at most 10 extra draws per turn', () => {
    const state = start(['white.think'], {
      extraDraws: 8,
      drawPile: Array<string>(6).fill('red.attack'),
    });
    const after = fight(play(state));
    expect(after.hand).toHaveLength(2);
    expect(after.extraDraws).toBe(10);
  });
});
