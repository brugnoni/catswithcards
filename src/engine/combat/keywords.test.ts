import { describe, expect, it } from 'vitest';
import { apply } from '../apply';
import { createGame, type CatState, type Fight, type GameState } from '../state';
import type { CardDef, Color, ContentSet, Effect, Keyword, Status } from '../types';
import { endCatTurn, endEnemyTurn } from './keywords';

const card = (id: string, effects: Effect[], over: Partial<CardDef> = {}): CardDef => ({
  id,
  colors: [id.split('.')[0] as Color],
  cost: 0,
  rarity: 'common',
  type: 'skill',
  target: 'ally',
  effects,
  keywords: [],
  tags: [],
  ...over,
});
const status = (name: Status, amount: number): Effect => ({
  op: 'applyStatus',
  status: name,
  amount,
});
const keyword = (name: Keyword) => ({ keywords: [name] });
const onEnemy = { type: 'attack', target: 'enemy' } as const;

const content: ContentSet = {
  cats: (['white', 'red', 'green'] as const).map((color) => ({
    color,
    baseHp: 30,
    basicAttack: `${color}.attack`,
    basicBlock: `${color}.block`,
    signature: `${color}.signature`,
  })),
  cards: [
    ...['white', 'red', 'green'].flatMap((color) =>
      ['attack', 'block', 'signature'].map((name) => card(`${color}.${name}`, [])),
    ),
    card('white.stand', [status('taunt', 1)], { target: 'none', ...keyword('taunt') }),
    card('white.rally', [{ op: 'block', amount: 3 }], keyword('rally')),
    card(
      'red.blaze',
      [
        { op: 'damage', amount: 12 },
        { op: 'selfDamage', amount: 4 },
      ],
      { ...onEnemy, ...keyword('overheat') },
    ),
    card('red.burnout', [{ op: 'discard', amount: 2 }], { target: 'none', ...keyword('overheat') }),
    card('red.scorch', [status('scorch', 5)], onEnemy),
    card('green.sprout', [status('grow', 2)], { target: 'none', ...keyword('grow') }),
    card('green.swipe', [{ op: 'damage', amount: 5 }], onEnemy),
    card('green.bark', [{ op: 'block', amount: 5 }]),
    card('green.nap', [status('regen', 3)], keyword('regen')),
    card('green.shell', [{ op: 'block', amount: 5 }, status('bark', 1)]),
  ],
  enemies: [{ id: 'rat', hp: { min: 40, max: 40 }, pattern: { kind: 'sequence', intents: [] } }],
  encounters: [{ id: 'twoRats', act: 1, kind: 'fight', enemies: ['rat', 'rat'] }],
  relics: [],
  events: [],
  completePools: [],
  unlocks: [],
};

const fight = (state: GameState): Fight => {
  if (!state.fight) throw new Error('no fight');
  return state.fight;
};
/** White (0), red (1) and green (2). */
const start = (hand: string[], over: Partial<Fight> = {}): GameState => {
  const state = apply(
    createGame('seed'),
    { type: 'startFight', party: ['white', 'red', 'green'], encounterId: 'twoRats' },
    content,
  );
  return { ...state, fight: { ...fight(state), hand, ...over } };
};
const play = (state: GameState, target?: number) =>
  apply(state, { type: 'playCard', handIndex: 0, target }, content);
const cat = (over: Partial<CatState> = {}): CatState => ({
  color: 'green',
  hp: 10,
  maxHp: 30,
  block: 0,
  statuses: {},
  ...over,
});

describe('keywords', () => {
  it('Taunt: marks the owner until its next turn', () => {
    const taunting = fight(play(start(['white.stand']))).cats[0]!;
    expect(taunting.statuses).toEqual({ taunt: 1 });
    const next = apply(play(start(['white.stand'])), { type: 'endTurn' }, content);
    expect(fight(next).cats[0]?.statuses).toEqual({});
  });

  it('Rally: applies to every standing cat, skipping fallen ones', () => {
    const state = start(['white.rally']);
    const cats = fight(state).cats.map((c, i) => (i === 1 ? { ...c, hp: 0 } : c));
    const after = play(start(['white.rally'], { cats }));
    expect(fight(after).cats.map((c) => c.block)).toEqual([3, 0, 3]);
  });

  it('Overheat: the owner takes the listed damage after the effect', () => {
    const after = fight(play(start(['red.blaze'])));
    expect(after.enemies[0]?.hp).toBe(28);
    expect(after.cats[1]?.hp).toBe(after.cats[1]!.maxHp - 4);
  });

  it('Overheat: the owner discards the listed number of cards', () => {
    const state = start(['red.burnout', 'red.attack', 'red.block', 'red.signature'], {
      discardPile: [],
    });
    const after = fight(play(state));
    expect(after.hand).toHaveLength(1);
    expect(after.discardPile).toHaveLength(3);
    expect(after.discardPile.at(-1)).toBe('red.burnout');
  });

  it('Grow: adds to the damage and block of the owner only', () => {
    const grown = play(start(['green.sprout', 'green.swipe', 'green.bark', 'white.rally']));
    const swiped = play(grown);
    expect(fight(swiped).enemies[0]?.hp).toBe(33);
    const barked = play(swiped);
    expect(fight(barked).cats[2]?.block).toBe(7);
    expect(fight(play(barked)).cats.map((c) => c.block)).toEqual([3, 3, 10]);
  });

  it('Regen: heals at the end of the turn, then drops by 1', () => {
    const napping = fight(play(start(['green.nap']), 0)).cats[0]!;
    expect(napping.statuses).toEqual({ regen: 3 });
    const once = endCatTurn(cat({ statuses: { regen: 2 } }));
    expect(once).toMatchObject({ hp: 12, statuses: { regen: 1 } });
    expect(endCatTurn(once)).toMatchObject({ hp: 13, statuses: {} });
    expect(endCatTurn(cat({ hp: 29, statuses: { regen: 5 } })).hp).toBe(30);
    const fallen = cat({ hp: 0, statuses: { regen: 2 } });
    expect(endCatTurn(fallen)).toBe(fallen);
  });

  it('Scorch: damages the enemy once at the end of its turn', () => {
    const scorched = fight(play(start(['red.scorch']))).enemies[0]!;
    expect(scorched.statuses).toEqual({ scorch: 5 });
    const after = endEnemyTurn(scorched);
    expect(after).toMatchObject({ hp: 35, statuses: {} });
    expect(endEnemyTurn(after)).toBe(after);
  });

  it('Exhaust removes the card and Retain keeps it in hand', () => {
    const keywords = (id: string, name: Keyword): ContentSet => ({
      ...content,
      cards: content.cards.map((c) => (c.id === id ? { ...c, keywords: [name] } : c)),
    });
    const gone = apply(
      start(['red.attack'], { discardPile: [] }),
      { type: 'playCard', handIndex: 0 },
      keywords('red.attack', 'exhaust'),
    );
    expect(fight(gone).discardPile).toEqual([]);
    const kept = apply(
      start(['red.attack']),
      { type: 'endTurn' },
      keywords('red.attack', 'retain'),
    );
    expect(fight(kept).hand[0]).toBe('red.attack');
  });

  it('Regen and Scorch tick when the turn ends', () => {
    const hurt = fight(start([])).cats.map((c) => ({ ...c, hp: 10 }));
    const state = play(play(start(['green.nap', 'red.scorch'], { cats: hurt }), 0));
    const after = fight(apply(state, { type: 'endTurn' }, content));
    expect(after.cats[0]).toMatchObject({ hp: 13, statuses: { regen: 2 } });
    expect(after.enemies[0]).toMatchObject({ hp: 35, statuses: {} });
  });

  it('Bark: keeps the cat block through its next turn start once, and does not stack', () => {
    const rest = (state: GameState) => apply(state, { type: 'endTurn' }, content);
    const barked = play(start(['green.shell']), 2);
    expect(fight(barked).cats[2]?.statuses).toEqual({ bark: 1 });
    const next = rest(barked);
    expect(fight(next).cats.map((c) => c.block)).toEqual([0, 0, 5]);
    expect(fight(next).cats[2]?.statuses).toEqual({});
    expect(fight(rest(next)).cats[2]?.block).toBe(0);
    // A second Bark in the same turn does not keep the block for a second turn.
    const twice = play(play(start(['green.shell', 'green.shell']), 2), 2);
    expect(fight(twice).cats[2]?.statuses).toEqual({ bark: 1 });
    expect(fight(rest(rest(twice))).cats[2]?.block).toBe(0);
  });
});
