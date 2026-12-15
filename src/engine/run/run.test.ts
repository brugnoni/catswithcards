import { describe, expect, it } from 'vitest';
import { apply, type Action } from '../apply';
import { createGame, type Fight, type GameState, type Run } from '../state';
import { COLORS, type ContentSet, type EncounterDef } from '../types';

const kinds = ['fight', 'elite', 'boss'] as const;

const content: ContentSet = {
  cats: COLORS.map((color) => ({
    color,
    baseHp: 30,
    basicAttack: 'colorless.zap',
    basicBlock: 'colorless.zap',
    signature: 'colorless.zap',
  })),
  cards: [
    {
      id: 'colorless.zap',
      colors: [],
      cost: 0,
      rarity: 'basic',
      type: 'attack',
      target: 'allEnemies',
      effects: [{ op: 'damage', amount: 999 }],
      keywords: [],
      tags: [],
    },
  ],
  enemies: [
    {
      id: 'rat',
      hp: { min: 10, max: 10 },
      pattern: { kind: 'sequence', intents: [{ type: 'attackAll', amount: 5 }] },
    },
  ],
  encounters: kinds.map((kind): EncounterDef => ({ id: kind, act: 1, kind, enemies: ['rat'] })),
  completePools: [],
};

const act = (state: GameState, action: Action) => apply(state, action, content);
const start = (seed = 'seed') =>
  act(createGame('other'), { type: 'startRun', party: ['white'], seed });
const run = (state: GameState): Run => {
  if (!state.run) throw new Error('no run');
  return state.run;
};
const fight = (state: GameState): Fight => {
  if (!state.fight) throw new Error('no fight');
  return state.fight;
};
const nextColumn = (state: GameState) => {
  const { map, position } = run(state);
  return position ? (map[position.floor - 1]?.[position.column]?.next[0] ?? 0) : 0;
};
const choose = (state: GameState) => act(state, { type: 'chooseNode', column: nextColumn(state) });
const finish = (state: GameState) => act(state, { type: 'finishNode' });
const win = (state: GameState) => act(state, { type: 'playCard', handIndex: 0 });

describe('run', () => {
  it('starts with the party HP, the starting deck and an act map from the seed', () => {
    const state = start();
    expect(run(state)).toMatchObject({
      cats: [{ color: 'white', hp: 60, maxHp: 60 }],
      position: null,
      outcome: null,
    });
    expect(run(state).deck).toHaveLength(12);
    expect(run(state).map).toHaveLength(8);
    expect(start()).toEqual(state);
    expect(run(start('b')).map).not.toEqual(run(state).map);
  });

  it('goes through fights, a campfire and the boss to a won Run, keeping HP', () => {
    let state = start();
    const visited: string[] = [];
    while (!run(state).outcome) {
      state = choose(state);
      const { position, map } = run(state);
      visited.push(map[position!.floor - 1]![position!.column]!.kind);
      if (state.fight) {
        expect(finish(state)).toBe(state);
        const hp = run(state).cats[0]!.hp;
        expect(fight(state).cats[0]?.hp).toBe(hp);
        state = act(state, { type: 'endTurn' });
        state = win(state);
        expect(fight(state).outcome).toBe('won');
      }
      state = finish(state);
      expect(state.fight).toBeNull();
    }
    expect(visited).toHaveLength(8);
    expect(visited).toContain('campfire');
    expect(visited.at(-1)).toBe('boss');
    expect(run(state).outcome).toBe('won');
    const fights = visited.filter((kind) => ['fight', 'elite', 'boss'].includes(kind)).length;
    expect(run(state).cats[0]?.hp).toBe(60 - 5 * fights);
    expect(choose(state)).toBe(state);
  });

  it('is lost when every cat falls, and a new Run can start', () => {
    let state = choose(start());
    state = {
      ...state,
      fight: { ...fight(state), cats: fight(state).cats.map((cat) => ({ ...cat, hp: 1 })) },
    };
    state = act(state, { type: 'endTurn' });
    expect(run(state).outcome).toBe('lost');
    expect(finish(state)).toBe(state);
    expect(choose(state)).toBe(state);
    expect(run(act(state, { type: 'startRun', party: ['red'], seed: 'x' })).outcome).toBeNull();
  });

  it('rejects invalid actions', () => {
    const idle = createGame('seed');
    expect(finish(idle)).toBe(idle);
    expect(act(idle, { type: 'chooseNode', column: 0 })).toBe(idle);
    expect(act(idle, { type: 'startRun', party: ['red', 'red'], seed: 's' })).toBe(idle);
    const state = start();
    expect(finish(state)).toBe(state);
    expect(act(state, { type: 'chooseNode', column: 9 })).toBe(state);
    expect(act(state, { type: 'startRun', party: ['red'], seed: 's' })).toBe(state);
    expect(act(state, { type: 'startFight', party: ['red'], encounterId: 'fight' })).toBe(state);
    const inNode = choose(state);
    expect(choose(inNode)).toBe(inNode);
  });
});
