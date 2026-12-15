import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from '../engine/apply';
import { createGame, type GameState } from '../engine/state';
import type { CardDef, ContentSet } from '../engine/types';
import { casual } from './casual';
import { runOnce } from './runner';
import type { MapNode } from '../engine/map/generate';
import { fightAction, tryhard } from './tryhard';

const card = (
  id: string,
  target: 'enemy' | 'ally',
  effect: CardDef['effects'][number],
): CardDef => ({
  id,
  colors: [],
  cost: 1,
  rarity: 'basic',
  type: 'attack',
  target,
  effects: [effect],
  keywords: [],
  tags: [],
});

const fake: ContentSet = {
  ...content,
  cats: [{ color: 'white', baseHp: 30, basicAttack: 'paw', basicBlock: 'guard', signature: 'paw' }],
  cards: [
    card('paw', 'enemy', { op: 'damage', amount: 5 }),
    card('guard', 'ally', { op: 'block', amount: 5 }),
  ],
  enemies: [
    {
      id: 'rat',
      hp: { min: 10, max: 10 },
      pattern: { kind: 'sequence', intents: [{ type: 'attack', amount: 4 }] },
    },
  ],
  encounters: [{ id: 'e', act: 1, kind: 'fight', enemies: ['rat'] }],
};

/** One cat against the rat, with the given hand, energy and cat HP. */
function setup(hand: string[], over: { energy?: number; hp?: number; enemyHp?: number } = {}) {
  const start = apply(
    createGame('s'),
    { type: 'startFight', party: ['white'], encounterId: 'e' },
    fake,
  );
  const fight = start.fight!;
  return {
    ...start,
    fight: {
      ...fight,
      hand,
      energy: over.energy ?? 2,
      cats: fight.cats.map((cat) => ({ ...cat, hp: over.hp ?? cat.hp })),
      enemies: fight.enemies.map((e) => ({ ...e, hp: over.enemyHp ?? e.hp })),
    },
  } satisfies GameState;
}

const RUN_BUDGET_MS = 12_000;

describe('tryhard fight search', () => {
  it('finds lethal where the casual bot blocks first and falls short', () => {
    const state = setup(['guard', 'paw', 'paw']);
    expect(casual.fightAction(state, fake)).toMatchObject({ handIndex: 0 });
    const first = fightAction(state, fake);
    const after = apply(
      apply(state, first, fake),
      fightAction(apply(state, first, fake), fake),
      fake,
    );
    expect(after.fight?.outcome).toBe('won');
  });

  it('blocks instead of attacking when the cat would fall', () => {
    const state = setup(['paw', 'guard'], { energy: 1, hp: 4, enemyHp: 20 });
    expect(fightAction(state, fake)).toMatchObject({ type: 'playCard', handIndex: 1 });
  });

  it('does not block against a Delayed enemy that will skip its attack', () => {
    const state = setup(['paw', 'guard'], { energy: 1, hp: 4, enemyHp: 20 });
    const delayed = {
      ...state,
      fight: {
        ...state.fight,
        enemies: state.fight.enemies.map((e) => ({ ...e, statuses: { delay: 1 } })),
      },
    };
    expect(fightAction(delayed, fake)).toMatchObject({ type: 'playCard', handIndex: 0 });
  });

  it('ends the turn when no play improves the state', () => {
    expect(fightAction(setup(['paw'], { energy: 0 }), fake)).toEqual({ type: 'endTurn' });
  });

  // A three-act Run takes about 4 s idle; the budget is per Run and the test timeout covers both Runs.
  it(
    'is deterministic for a seed, and a whole Run is quick',
    () => {
      const run = () => {
        const t0 = performance.now();
        const result = runOnce({ seed: 'th', party: ['white', 'red'], bot: tryhard }, content);
        return { result, ms: performance.now() - t0 };
      };
      const [a, b] = [run(), run()];
      console.log(`tryhard Run: ${Math.round(a.ms)} ms`);
      expect(a.result).toEqual(b.result);
      expect(a.ms).toBeLessThan(RUN_BUDGET_MS);
      expect(b.ms).toBeLessThan(RUN_BUDGET_MS);
    },
    4 * RUN_BUDGET_MS,
  );
});

describe('tryhard deck decisions', () => {
  const base = apply(createGame('s'), { type: 'startRun', party: ['white'], seed: 's' }, content);
  const inReward = (reward: string[]): GameState => ({
    ...base,
    run: {
      ...base.run!,
      // A badly hurt party with a thin deck, so the deck decides the elites and the boss (a quarter HP: the buffed White Paw Tap wins the lookahead at half).
      cats: base.run!.cats.map((cat) => ({ ...cat, hp: Math.ceil(cat.maxHp / 4) })),
      deck: base.run!.deck.slice(0, 8),
      map: [[{ kind: 'fight', next: [] } as MapNode]],
      position: { floor: 1, column: 0 },
      inNode: true,
      reward,
    },
  });

  it('takes a clearly better card over a useless one and over skipping', () => {
    const state = inReward(['curse.hairball', 'white.judgement', 'curse.hairball']);
    expect(tryhard.runAction(state, content)).toEqual({ type: 'takeReward', index: 1 });
  });

  it('skips a reward that only hurts the deck', () => {
    const state = inReward(['curse.hairball']);
    expect(tryhard.runAction(state, content)).toEqual({ type: 'finishNode' });
  });

  it('is deterministic for a seed', () => {
    const state = inReward(['white.judgement', 'white.bulwark']);
    expect(tryhard.runAction(state, content)).toEqual(tryhard.runAction(state, content));
  });
});
