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
    card('white.back', { target: 'none', effects: [{ op: 'recall', amount: 2 }] }),
    card('white.purr', { target: 'none', cost: 1, effects: [amount('gainEnergy', 3)] }),
    attack('white.shame', [{ op: 'applyStatus', status: 'exposed', amount: 2 }]),
    attack('red.blood', [amount('damage', 10), { op: 'sacrifice', amount: 3 }]),
    card('white.once', { keywords: ['exhaust'] }),
    card('white.dear', { cost: 2 }),
    card('white.thorny', {
      effects: [amount('block', 5), { op: 'applyStatus', status: 'thorns', amount: 3 }],
    }),
    attack('red.festerOnly', [{ op: 'fester', amount: 2 }]),
    attack('red.poisonThenFester', [
      { op: 'applyStatus', status: 'poison', amount: 3 },
      { op: 'fester', amount: 2 },
    ]),
    card('white.veil', { effects: [{ op: 'moonVeil', amount: 2 }] }),
    card('white.veilAll', { target: 'allAllies', effects: [{ op: 'moonVeil', amount: 2 }] }),
    attack('red.burst', [{ op: 'moonBurst', amount: 2 }]),
    card('white.focus', {
      cost: 0,
      target: 'none',
      effects: [{ op: 'focus', amount: 1 }],
      keywords: ['exhaust'],
    }),
    card('white.one', { cost: 1 }),
    card('white.zero', { cost: 0 }),
    card('white.prepare', {
      target: 'none',
      effects: [{ op: 'scry', amount: 4 }, amount('draw', 1)],
    }),
    card('white.peek', { target: 'none', effects: [{ op: 'scry', amount: 2 }] }),
    card('white.curious', {
      target: 'none',
      effects: [amount('draw', 1), { op: 'scry', amount: 2 }],
    }),
    { ...card('white.hairball', { type: 'curse', colors: [] }) },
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

  it('recall: returns the last cards of the discard pile, never the card played', () => {
    const state = start(['white.back'], {
      discardPile: ['red.attack', 'red.block', 'white.guard'],
    });
    const after = fight(play(state));
    expect(after.hand).toEqual(['red.block', 'white.guard']);
    expect(after.discardPile).toEqual(['red.attack', 'white.back']);
    expect(after.extraDraws).toBe(2);
    expect(fight(play(start(['white.back']))).hand).toEqual([]);
  });

  it('recall: counts against the extra-draw cap', () => {
    const state = start(['white.back'], {
      extraDraws: 9,
      discardPile: ['red.attack', 'red.block'],
    });
    const after = fight(play(state));
    expect(after.hand).toEqual(['red.block']);
    expect(after.extraDraws).toBe(10);
  });

  it('applyStatus: Thorns lands on the cat the card is aimed at, with its block', () => {
    const after = cats(play(start(['white.thorny']), 1));
    expect(after.map((cat) => [cat.block, cat.statuses.thorns])).toEqual([
      [0, undefined],
      [5, 3],
    ]);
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

describe('Scry', () => {
  const piled = (over: Partial<Fight> = {}) =>
    start(['white.peek'], {
      drawPile: ['red.attack', 'white.hairball', 'red.block', 'white.guard'],
      ...over,
    });

  it('opens a choice over the top cards of the draw pile', () => {
    expect(fight(play(piled())).scry).toBe(2);
    expect(fight(play(piled({ drawPile: ['red.attack'] }))).scry).toBe(1);
  });

  it('looks at the cards a draw leaves, reshuffling the discard pile when the pile is empty', () => {
    const state = start(['white.curious'], {
      drawPile: ['red.attack'],
      discardPile: ['red.block', 'white.guard'],
    });
    const after = fight(play(state));
    expect(after.hand).toEqual(['red.attack']);
    expect(after.scry).toBe(2);
    expect([...after.drawPile].sort()).toEqual(['red.block', 'white.guard']);
  });

  it('keeps the rest of the window when a draw follows the Scry', () => {
    const pile = ['red.attack', 'white.hairball', 'red.block', 'white.guard', 'white.once'];
    const after = fight(play(start(['white.prepare'], { drawPile: pile })));
    expect(after.hand).toEqual(['red.attack']);
    expect(after.scry).toBe(3);
    const short = fight(play(start(['white.prepare'], { drawPile: ['red.attack', 'red.block'] })));
    expect(short.scry).toBe(1);
    expect(fight(play(start(['white.prepare'], { drawPile: ['red.attack'] }))).scry).toBeNull();
  });

  it('opens nothing when there are no cards to look at', () => {
    expect(fight(play(piled({ drawPile: [], discardPile: [] }))).scry).toBeNull();
  });

  it('discards the chosen cards and keeps the order of the rest', () => {
    const after = fight(apply(play(piled()), { type: 'scry', discard: [0] }, content));
    expect(after.scry).toBeNull();
    expect(after.drawPile).toEqual(['white.hairball', 'red.block', 'white.guard']);
    expect(after.discardPile).toEqual(['white.peek', 'red.attack']);
    const curse = fight(apply(play(piled()), { type: 'scry', discard: [1] }, content));
    expect(curse.drawPile).toEqual(['red.attack', 'red.block', 'white.guard']);
    const keep = fight(apply(play(piled()), { type: 'scry', discard: [] }, content));
    expect(keep.drawPile).toEqual(fight(piled()).drawPile);
  });

  it('accepts only the Scry answer while the choice is open', () => {
    const open = play(piled());
    expect(apply(open, { type: 'endTurn' }, content)).toBe(open);
    expect(apply(open, { type: 'playCard', handIndex: 0 }, content)).toBe(open);
  });

  it('rejects invalid answers and a Scry with no choice open', () => {
    const open = play(piled());
    for (const discard of [[2], [-1], [0, 0], [0.5], [1, 5]])
      expect(apply(open, { type: 'scry', discard }, content)).toBe(open);
    const closed = piled();
    expect(apply(closed, { type: 'scry', discard: [] }, content)).toBe(closed);
  });
});

describe('Moon burst', () => {
  it('deals its number per other card in hand', () => {
    const state = start(['red.burst', 'white.one', 'white.one', 'white.zero']);
    expect(enemies(play(state))[0]?.hp).toBe(40 - 3 * 2);
    expect(enemies(play(start(['red.burst'])))[0]?.hp).toBe(40);
    const grown = start(['red.burst', 'white.one'], {
      cats: patch(cats(start([])), 1, { statuses: { grow: 3 } }),
    });
    expect(enemies(play(grown))[0]?.hp).toBe(40 - 2 - 3);
  });
});

describe('Fester', () => {
  const poisoned = (hand: string[], over: Partial<Fight> = {}) => {
    const state = start(hand, over);
    return {
      ...state,
      fight: {
        ...fight(state),
        enemies: fight(state).enemies.map((e) => ({ ...e, statuses: { poison: 4 } })),
        ...over,
      },
    };
  };

  it('deals its number times the enemy Poison, and the Poison stays', () => {
    const after = enemies(play(poisoned(['red.festerOnly'])))[0]!;
    expect(after.hp).toBe(40 - 2 * 4);
    expect(after.statuses.poison).toBe(4);
    expect(enemies(play(start(['red.festerOnly'])))[0]?.hp).toBe(40);
  });

  it('counts Poison applied earlier by the same card, and Exposed raises it', () => {
    expect(enemies(play(poisoned(['red.poisonThenFester'])))[0]?.hp).toBe(40 - 2 * 7);
    const exposed = poisoned(['red.festerOnly']);
    const hurt = {
      ...exposed,
      fight: {
        ...fight(exposed),
        enemies: fight(exposed).enemies.map((e) => ({
          ...e,
          statuses: { poison: 4, exposed: 1 },
        })),
      },
    };
    expect(enemies(play(hurt))[0]?.hp).toBe(40 - 12);
  });

  it('is lowered by Weak on the attacker', () => {
    const state = poisoned(['red.festerOnly'], {
      cats: patch(cats(start([])), 1, { statuses: { weak: 1 } }),
    });
    expect(enemies(play(state))[0]?.hp).toBe(40 - 6);
  });

  it('adds Grow once', () => {
    const state = poisoned(['red.festerOnly'], {
      cats: patch(cats(start([])), 1, { statuses: { grow: 3 } }),
    });
    expect(enemies(play(state))[0]?.hp).toBe(40 - 8 - 3);
  });
});

describe('Moon veil', () => {
  it('gives its number of block per other card in hand', () => {
    const state = start(['white.veil', 'white.one', 'white.one', 'white.zero']);
    expect(cats(play(state))[0]?.block).toBe(3 * 2);
    expect(cats(play(start(['white.veil'])))[0]?.block).toBe(0);
  });

  it('reaches every cat when it is aimed at all of them', () => {
    const after = play(start(['white.veilAll', 'white.one', 'white.one']));
    expect(cats(after).map((cat) => cat.block)).toEqual([4, 4]);
  });

  it('adds Grow once, not per card', () => {
    const grown = start(['white.veil', 'white.one', 'white.one'], {
      cats: patch(cats(start([])), 0, { statuses: { grow: 3 } }),
    });
    expect(cats(play(grown))[0]?.block).toBe(2 * 2 + 3);
  });
});

describe('Focus', () => {
  const focused = (hand: string[]) => play(start(['white.focus', ...hand]));

  it('makes the next card cost 1 less, never below 0, and only once', () => {
    const after = focused(['white.one', 'white.one']);
    const first = play(after);
    expect(fight(first).energy).toBe(3);
    expect(fight(play(first)).energy).toBe(2);
    expect(fight(play(focused(['white.zero', 'white.one']))).energy).toBe(3);
  });

  it('lets a 2-cost card through with 1 energy and ends with the turn', () => {
    const state = start(['white.focus', 'white.dear'], { energy: 1 });
    expect(fight(play(play(state))).energy).toBe(0);
    const ended = apply(play(state), { type: 'endTurn' }, content);
    expect(cats(ended).every((cat) => cat.statuses.focus === undefined)).toBe(true);
  });
});
