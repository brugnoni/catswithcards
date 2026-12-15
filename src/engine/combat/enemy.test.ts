import { describe, expect, it } from 'vitest';
import { apply } from '../apply';
import { createGame, type CatState, type EnemyState, type Fight, type GameState } from '../state';
import type { ContentSet, IntentDef, Pattern } from '../types';

const attack = (amount: number): IntentDef => ({ type: 'attack', amount });
const sequence = (...intents: IntentDef[]): Pattern => ({ kind: 'sequence', intents });

/** One White and one Red cat against one or more enemies sharing a pattern. */
const contentFor = (pattern: Pattern, enemies = 1): ContentSet => ({
  cats: (['white', 'red'] as const).map((color) => ({
    color,
    baseHp: 100,
    basicAttack: `${color}.attack`,
    basicBlock: `${color}.block`,
    signature: `${color}.signature`,
  })),
  cards: [
    'white.attack',
    'white.block',
    'white.signature',
    'red.attack',
    'red.block',
    'red.signature',
    'curse.hairball',
  ].map((id) => ({
    id,
    colors: [],
    cost: 1,
    rarity: 'basic',
    type: id.startsWith('curse') ? 'curse' : 'attack',
    target: 'enemy',
    effects: [],
    keywords: [],
    tags: [],
  })),
  enemies: [{ id: 'rat', hp: { min: 100, max: 100 }, pattern }],
  encounters: [{ id: 'fight', act: 1, kind: 'fight', enemies: Array<string>(enemies).fill('rat') }],
  relics: [],
  events: [],
  completePools: [],
  unlocks: [],
});

function setup(pattern: Pattern, { seed = 'seed', enemies = 1 } = {}) {
  const content = contentFor(pattern, enemies);
  const state = apply(
    createGame(seed),
    { type: 'startFight', party: ['white', 'red'], encounterId: 'fight' },
    content,
  );
  return { state, end: (from: GameState) => apply(from, { type: 'endTurn' }, content) };
}
const fight = (state: GameState): Fight => {
  if (!state.fight) throw new Error('no fight');
  return state.fight;
};
const cat = (state: GameState, i: number) => fight(state).cats[i] as CatState;
const enemy = (state: GameState, i = 0) => fight(state).enemies[i] as EnemyState;
const setCat = (state: GameState, index: number, over: Partial<CatState>): GameState => ({
  ...state,
  fight: {
    ...fight(state),
    cats: fight(state).cats.map((c, i) => (i === index ? { ...c, ...over } : c)),
  },
});
const setEnemy = (state: GameState, over: Partial<EnemyState>): GameState => ({
  ...state,
  fight: { ...fight(state), enemies: fight(state).enemies.map((e) => ({ ...e, ...over })) },
});
const lost = (before: GameState, after: GameState, i: number) =>
  cat(before, i).hp - cat(after, i).hp;

describe('patterns', () => {
  it('announces a fixed sequence in order and performs it', () => {
    const { state: first, end } = setup(sequence(attack(5), { type: 'block', amount: 7 }));
    let state = first;
    expect(enemy(state).intent).toMatchObject({ def: attack(5) });
    const start = state;
    state = end(state);
    const target = enemy(start).intent?.target as number;
    expect(lost(start, state, target)).toBe(5);
    expect(enemy(state).intent).toEqual({ def: { type: 'block', amount: 7 }, target: null });
    state = end(state);
    expect(enemy(state).block).toBe(7);
    expect(enemy(state).intent?.def).toEqual(attack(5));
    expect(enemy(end(state)).block).toBe(0);
  });

  it('gives the same intents and targets for a seed', () => {
    const weighted: Pattern = {
      kind: 'weighted',
      choices: [
        { weight: 1, intent: attack(1) },
        { weight: 1, intent: attack(2) },
      ],
    };
    const play = (seed: string) => {
      const { state: first, end } = setup(weighted, { seed });
      let state = first;
      const intents = [];
      for (let i = 0; i < 8; i++) {
        intents.push(enemy(state).intent);
        state = end(state);
      }
      return intents;
    };
    expect(play('a')).toEqual(play('a'));
    expect(play('a')).not.toEqual(play('b'));
    const seen = play('a');
    expect(new Set(seen.map((intent) => intent?.target))).toEqual(new Set([0, 1]));
    expect(new Set(seen.map((intent) => JSON.stringify(intent?.def))).size).toBe(2);
  });

  it('switches below an HP threshold and starts that sequence from its first intent', () => {
    const { state, end } = setup({
      kind: 'threshold',
      belowHpPercent: 50,
      above: sequence(attack(1), attack(2)),
      below: sequence(attack(8), attack(9)),
    });
    expect(enemy(state).intent?.def).toEqual(attack(1));
    const hurt = end(setEnemy(state, { hp: 49 }));
    expect(enemy(hurt).intent?.def).toEqual(attack(8));
    expect(enemy(end(hurt)).intent?.def).toEqual(attack(9));
    expect(enemy(end(setEnemy(state, { hp: 50 }))).intent?.def).toEqual(attack(2));
  });
});

describe('enemy turn', () => {
  it('hits the taunting cat instead of the announced target, until the next turn', () => {
    const { state, end } = setup(sequence(attack(5)));
    const other = 1 - (enemy(state).intent?.target as number);
    const after = end(setCat(state, other, { statuses: { taunt: 1 } }));
    expect(lost(state, after, other)).toBe(5);
    expect(lost(state, after, 1 - other)).toBe(0);
    expect(cat(after, other).statuses).toEqual({});
  });

  it('retargets when the target fell', () => {
    const { state, end } = setup(sequence(attack(5)));
    const target = enemy(state).intent?.target as number;
    const after = end(setCat(state, target, { hp: 0 }));
    expect(lost(state, after, 1 - target)).toBe(5);
    expect(cat(after, target).hp).toBe(0);
    expect(enemy(after).intent?.target).toBe(1 - target);
  });

  it('adds Strength and Enraged together to attack damage', () => {
    const { state, end } = setup(sequence(attack(5)));
    const buffed = {
      ...state,
      fight: {
        ...fight(state),
        enemies: fight(state).enemies.map((e) => ({ ...e, statuses: { strength: 3, enraged: 2 } })),
      },
    } as typeof state;
    const target = enemy(buffed).intent?.target as number;
    expect(lost(buffed, end(buffed), target)).toBe(10);
  });

  it('attacks all standing cats, block first', () => {
    const { state, end } = setup(sequence({ type: 'attackAll', amount: 6 }));
    const after = end(setCat(state, 0, { block: 4 }));
    expect([lost(state, after, 0), lost(state, after, 1)]).toEqual([2, 6]);
  });

  it('adds its own damage buff to later attacks', () => {
    const { state: first, end } = setup(sequence({ type: 'buffSelf', amount: 3 }, attack(5)));
    let state = first;
    state = end(state);
    const target = enemy(state).intent?.target as number;
    expect(enemy(state).statuses.strength).toBe(3);
    expect(enemy(state).statuses.enraged).toBeUndefined();
    expect(lost(state, end(state), target)).toBe(8);
  });

  it('keeps a 1-turn debuff for the next turn of both sides, then drops it', () => {
    const { state: first, end } = setup(
      sequence({ type: 'debuff', status: 'exposed', amount: 1 }, { type: 'block', amount: 1 }),
    );
    let state = first;
    const target = enemy(state).intent?.target as number;
    state = end(state);
    expect(cat(state, target).statuses).toEqual({ exposed: 1 });
    state = end(state);
    expect(cat(state, target).statuses).toEqual({});
  });

  it('counts down the Weak and Exposed an enemy had', () => {
    const { state, end } = setup(sequence(attack(8)));
    const target = enemy(state).intent?.target as number;
    const after = end(setEnemy(state, { statuses: { weak: 2, exposed: 1 } }));
    expect(lost(state, after, target)).toBe(6);
    expect(enemy(after).statuses).toEqual({ weak: 1 });
  });

  it('ticks Poison before acting and skips an enemy it kills', () => {
    const { state, end } = setup(sequence(attack(5)));
    const poisoned = end(setEnemy(state, { statuses: { poison: 3 } }));
    expect(enemy(poisoned)).toMatchObject({ hp: 97, statuses: { poison: 2 } });
    const dead = end(setEnemy(state, { hp: 2, statuses: { poison: 3 } }));
    expect(enemy(dead)).toMatchObject({ hp: 0, intent: null });
    expect(fight(dead).cats).toEqual(fight(state).cats);
  });

  it('shuffles a curse into the draw pile', () => {
    const { state, end } = setup(sequence({ type: 'addCurse', cardId: 'curse.hairball' }));
    const f = fight(end(state));
    const cards = [...f.drawPile, ...f.hand, ...f.discardPile];
    expect(cards.filter((id) => id === 'curse.hairball')).toHaveLength(1);
    expect(cards).toHaveLength(13);
  });
});

describe('Thorns', () => {
  const thorns = (n: number) => ({ statuses: { thorns: n } });
  const damaged = (before: GameState, after: GameState) => enemy(before).hp - enemy(after).hp;

  it('hurts the attacker even when block absorbed the hit, and ends with the enemy turn', () => {
    const { state, end } = setup(sequence(attack(5)));
    const target = enemy(state).intent?.target as number;
    const armed = setCat(state, target, { block: 20, ...thorns(3) });
    const after = end(armed);
    expect(damaged(state, after)).toBe(3);
    expect(cat(after, target).statuses).toEqual({});
  });

  it('triggers the Thorns of every cat an attack on all of them hits', () => {
    const { state, end } = setup(sequence({ type: 'attackAll', amount: 6 }));
    const armed = setCat(setCat(state, 0, thorns(2)), 1, thorns(3));
    expect(damaged(state, end(armed))).toBe(5);
  });

  it('is not triggered by a debuff, or by an attack that makes the cat fall', () => {
    const { state: debuff, end: endDebuff } = setup(
      sequence({ type: 'debuff', status: 'weak', amount: 1 }),
    );
    const t = enemy(debuff).intent?.target as number;
    expect(damaged(debuff, endDebuff(setCat(debuff, t, thorns(3))))).toBe(0);

    const { state, end } = setup(sequence(attack(50)));
    const target = enemy(state).intent?.target as number;
    expect(damaged(state, end(setCat(state, target, { hp: 10, ...thorns(3) })))).toBe(0);
  });

  it('is increased by Exposed on the attacker', () => {
    const { state, end } = setup(sequence(attack(5)));
    const target = enemy(state).intent?.target as number;
    const armed = setCat(state, target, thorns(4));
    expect(damaged(state, end(setEnemy(armed, { statuses: { exposed: 2 } })))).toBe(6);
  });
});

describe('long fights', () => {
  it('enrages every enemy by 2 more per turn from turn 12 and loses at turn 30', () => {
    const { state: first, end } = setup(sequence({ type: 'block', amount: 1 }), { enemies: 2 });
    let state = first;
    const enraged: (number | undefined)[] = [];
    while (fight(state).turn < 29) {
      state = end(state);
      const [first, second] = [enemy(state, 0).statuses, enemy(state, 1).statuses];
      expect(second).toEqual(first);
      enraged[fight(state).turn] = first.enraged;
    }
    expect([enraged[11], enraged[12], enraged[13], enraged[14]]).toEqual([undefined, 2, 4, 6]);
    expect(fight(state).outcome).toBeNull();
    state = end(state);
    expect(fight(state)).toMatchObject({ turn: 30, outcome: 'lost' });
    expect(end(state)).toBe(state);
  });
});

describe('Delay', () => {
  const delay = { op: 'delay', amount: 1 } as const;
  /** White's hand holds a single-target Delay card and a Delay card for all enemies. */
  const withHush = (pattern: Pattern, enemies = 1) => {
    const content = contentFor(pattern, enemies);
    const hush = (id: string, target: 'enemy' | 'allEnemies') => ({
      ...content.cards[0]!,
      id,
      colors: ['white' as const],
      cost: 0,
      type: 'skill' as const,
      target,
      effects: [delay],
      keywords: ['delay' as const],
    });
    const eclipse = {
      ...hush('white.eclipse', 'enemy'),
      effects: [delay, { op: 'applyStatus' as const, status: 'weak' as const, amount: 2 }],
    };
    const cards = [
      ...content.cards,
      hush('white.hush', 'enemy'),
      hush('white.stop', 'allEnemies'),
      eclipse,
    ];
    const full = { ...content, cards };
    const started = apply(
      createGame('seed'),
      { type: 'startFight', party: ['white', 'red'], encounterId: 'fight' },
      full,
    );
    const state = {
      ...started,
      fight: { ...fight(started), hand: ['white.hush', 'white.hush', 'white.stop'] },
    };
    return {
      state,
      play: (from: GameState, handIndex: number, target?: number) =>
        apply(from, { type: 'playCard', handIndex, target }, full),
      end: (from: GameState) => apply(from, { type: 'endTurn' }, full),
    };
  };

  it('skips the intent for a turn and plays the same intent the turn after', () => {
    const { state, play, end } = withHush(sequence(attack(5), { type: 'block', amount: 7 }));
    const target = enemy(state).intent?.target as number;
    const delayed = play(state, 0, 0);
    expect(enemy(delayed).statuses.delay).toBe(1);
    const skipped = end(delayed);
    expect(lost(state, skipped, target)).toBe(0);
    expect(enemy(skipped).intent).toEqual(enemy(state).intent);
    const acted = end(skipped);
    expect(lost(state, acted, target)).toBe(5);
    expect(enemy(acted).statuses.delay).toBeUndefined();
    expect(enemy(acted).intent?.def).toEqual({ type: 'block', amount: 7 });
  });

  it('refuses a second Delay until the enemy has acted once', () => {
    const { state, play, end } = withHush(sequence(attack(5)));
    const delayed = play(state, 0, 0);
    expect(play(delayed, 0, 0)).toBe(delayed);
    const skipped = end(delayed);
    const again = { ...skipped, fight: { ...fight(skipped), hand: ['white.hush'] } };
    expect(play(again, 0, 0)).toBe(again);
    const acted = end(skipped);
    const later = { ...acted, fight: { ...fight(acted), hand: ['white.hush'] } };
    expect(play(later, 0, 0)).not.toBe(later);
  });

  it('is refused on an enemy without an intent, and Eclipse also applies Weak', () => {
    const { state, play } = withHush(sequence(attack(5)));
    const idle = setEnemy(state, { intent: null });
    expect(play(idle, 0, 0)).toBe(idle);
    const eclipse = {
      ...state,
      fight: { ...fight(state), hand: ['white.eclipse'] },
    };
    const after = play(eclipse, 0, 0);
    expect(enemy(after).statuses).toEqual({ delay: 1, weak: 2 });
  });

  it('Time Stop skips enemies that cannot take a Delay and is refused when none can', () => {
    const { state, play } = withHush(sequence(attack(5)), 2);
    const dead = {
      ...state,
      fight: {
        ...fight(state),
        enemies: fight(state).enemies.map((e, i) => (i === 1 ? { ...e, hp: 0, intent: null } : e)),
      },
    };
    expect(play(dead, 0, 1)).toBe(dead);
    const first = play(dead, 0, 0);
    expect(play(first, 1)).toBe(first);

    const one = play(state, 0, 0);
    const stopped = play(one, 1);
    expect(fight(stopped).enemies.map((e) => e.statuses.delay)).toEqual([1, 1]);
  });
});
