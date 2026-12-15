import { describe, expect, it } from 'vitest';
import { content as real } from '../../content';
import { apply } from '../apply';
import { createGame, type GameState } from '../state';
import type { ContentSet, EventDef, EventOp } from '../types';

const eventWith = (...outcomes: { chance: number; ops: EventOp[] }[]): EventDef => ({
  id: 'e',
  choices: [{ outcomes }],
});
const withEvents = (...events: EventDef[]): ContentSet => ({
  ...real,
  events,
  relics: [
    {
      id: 'r',
      rarity: 'common',
      source: 'elite',
      trigger: 'passive',
      effects: [{ op: 'goldGain', amount: 1 }],
    },
  ],
});

/** A Run standing on a single event node, with a bit of everything to change. */
const atEvent = (content: ContentSet, seed = 's'): GameState => {
  const begin = apply(
    createGame(seed),
    { type: 'startRun', party: ['white', 'red'], seed },
    content,
  );
  const run = { ...begin.run!, map: [[{ kind: 'event' as const, next: [] }]], gold: 40 };
  return apply({ ...begin, run }, { type: 'chooseNode', column: 0 }, content);
};
const choose = (state: GameState, content: ContentSet) =>
  apply(state, { type: 'chooseEventOption', choice: 0 }, content);
const leave = (state: GameState) => apply(state, { type: 'finishNode' }, real);
const run = (state: GameState) => state.run!;

describe('events', () => {
  it('enters an event node with an unseen event and leaves it after a choice', () => {
    const content = withEvents(eventWith({ chance: 100, ops: [] }));
    const state = atEvent(content);
    expect(run(state)).toMatchObject({ inNode: true, event: 'e', seenEvents: ['e'] });
    const chosen = choose(state, content);
    expect(run(chosen)).toMatchObject({ inNode: true, eventResult: { choice: 0, outcome: 0 } });
    expect(choose(chosen, content)).toBe(chosen);
    expect(run(leave(chosen))).toMatchObject({ inNode: false, event: null, eventResult: null });
  });

  it('does nothing when every event was seen, and rejects invalid choices', () => {
    const content = withEvents(eventWith({ chance: 100, ops: [] }));
    const state = atEvent(content);
    expect(apply(state, { type: 'chooseEventOption', choice: 5 }, content)).toBe(state);
    const used = leave(choose(state, content));
    expect(apply(used, { type: 'chooseEventOption', choice: 0 }, content)).toBe(used);
    const again = { ...used, run: { ...run(used), position: null, visited: [] } };
    const second = apply(again, { type: 'chooseNode', column: 0 }, content);
    expect(run(second)).toMatchObject({ inNode: false, event: null });
  });

  const outcome = (op: EventOp) => {
    const content = withEvents(eventWith({ chance: 100, ops: [op] }));
    const before = atEvent(content);
    return { before: run(before), after: run(choose(before, content)) };
  };

  it('gold gains and loses, never below 0', () => {
    expect(outcome({ op: 'gold', amount: 15 }).after.gold).toBe(55);
    expect(outcome({ op: 'gold', amount: -15 }).after.gold).toBe(25);
    expect(outcome({ op: 'gold', amount: -99 }).after.gold).toBe(0);
  });

  it('damages and heals a cat by color, leaving at least 1 HP', () => {
    const hurt = outcome({ op: 'damage', cat: 'red', amount: 10 });
    expect(hurt.after.cats[1]!.hp).toBe(hurt.before.cats[1]!.hp - 10);
    expect(hurt.after.cats[0]!.hp).toBe(hurt.before.cats[0]!.hp);
    expect(outcome({ op: 'damage', cat: 'white', amount: 999 }).after.cats[0]!.hp).toBe(1);
    const hurtThenHeal = withEvents(
      eventWith({
        chance: 100,
        ops: [
          { op: 'damage', cat: 'white', amount: 20 },
          { op: 'heal', cat: 'white', amount: 5 },
        ],
      }),
    );
    const start = atEvent(hurtThenHeal);
    expect(run(choose(start, hurtThenHeal)).cats[0]!.hp).toBe(run(start).cats[0]!.hp - 15);
  });

  it('does not stand a fallen cat up', () => {
    const content = withEvents(
      eventWith({ chance: 100, ops: [{ op: 'heal', cat: 'white', amount: 5 }] }),
    );
    const start = atEvent(content);
    const cats = run(start).cats.map((cat, i) => (i === 0 ? { ...cat, hp: 0 } : cat));
    const fallen = { ...start, run: { ...run(start), cats } };
    expect(run(choose(fallen, content)).cats[0]!.hp).toBe(0);
  });

  it('damages one random cat', () => {
    const { before, after } = outcome({ op: 'damage', cat: 'random', amount: 4 });
    const lost = after.cats.map((cat, i) => before.cats[i]!.hp - cat.hp);
    expect(lost.sort()).toEqual([0, 4]);
  });

  it('adds, removes and upgrades cards', () => {
    expect(outcome({ op: 'addCard', cardId: 'white.purr' }).after.deck.at(-1)).toBe('white.purr');
    const removed = outcome({ op: 'removeCard' });
    expect(removed.after.deck).toHaveLength(removed.before.deck.length - 1);
    const upgraded = outcome({ op: 'upgradeRandom' });
    expect(upgraded.after.deck.filter((id) => id.endsWith('+'))).toHaveLength(1);
  });

  it('gains a relic, or nothing when all are owned', () => {
    const { after } = outcome({ op: 'gainRelic' });
    expect(after.relics).toEqual(['r']);
    const content = withEvents(eventWith({ chance: 100, ops: [{ op: 'gainRelic' }] }));
    const owned = atEvent(content);
    const full = { ...owned, run: { ...run(owned), relics: ['r'] } };
    expect(run(choose(full, content)).relics).toEqual(['r']);
  });

  it('starts a fight', () => {
    const content = withEvents(
      eventWith({ chance: 100, ops: [{ op: 'startFight', encounter: 'fight' }] }),
    );
    const fighting = choose(atEvent(content), content);
    expect(fighting.fight).not.toBeNull();
    expect(run(fighting).inNode).toBe(true);
  });

  it('rolls outcomes as often as the shown chances say', () => {
    const content = withEvents(
      eventWith(
        { chance: 60, ops: [{ op: 'gold', amount: 1 }] },
        { chance: 40, ops: [{ op: 'gold', amount: 2 }] },
      ),
    );
    const SEEDS = 5000;
    let first = 0;
    for (let i = 0; i < SEEDS; i++) {
      const state = atEvent(content, `seed-${i}`);
      if (run(choose(state, content)).gold === 41) first++;
    }
    expect(Math.abs((first / SEEDS) * 100 - 60)).toBeLessThan(2);
  });
});

describe('unlocked events', () => {
  const NEIGHBORS = real.unlocks[0]!.events;
  const only = (unlocks: string[]) => {
    const content = { ...real, events: real.events.filter((e) => NEIGHBORS.includes(e.id)) };
    const begin = apply(
      createGame('u'),
      { type: 'startRun', party: ['white'], seed: 'u', unlocks },
      content,
    );
    const run = { ...begin.run!, map: [[{ kind: 'event' as const, next: [] }]] };
    return apply({ ...begin, run }, { type: 'chooseNode', column: 0 }, content);
  };

  it('never meets the unlock events without it, and can with it', () => {
    expect(run(only([]))).toMatchObject({ inNode: false, event: null });
    expect(NEIGHBORS).toContain(run(only(['friendlyNeighbors'])).event);
  });

  it('keeps an event working once it is in the Run, and offers all of them by default', () => {
    const state = only(['friendlyNeighbors']);
    expect(run(apply(state, { type: 'chooseEventOption', choice: 2 }, real)).eventResult).toEqual({
      choice: 2,
      outcome: 0,
    });
    const all = apply(createGame('d'), { type: 'startRun', party: ['white'], seed: 'd' }, real);
    expect(run(all).unlocks).toEqual(real.unlocks.map((u) => u.id));
  });

  it('takes the gold of a paid choice, and refuses it without enough gold', () => {
    const content = {
      ...real,
      events: [{ id: 'e', choices: [{ cost: 30, outcomes: [{ chance: 100, ops: [] }] }] }],
    };
    const state = atEvent(content);
    expect(run(choose(state, content)).gold).toBe(10);
    const poor = { ...state, run: { ...run(state), gold: 29 } };
    expect(choose(poor, content)).toBe(poor);
  });

  it("the raven's gold offer takes 80 gold and gives a relic", () => {
    const raven = real.events.find((e) => e.id === 'ravensBargain')!;
    const content = { ...real, events: [raven] };
    const state = atEvent(content);
    const rich = { ...state, run: { ...run(state), gold: 100 } };
    const after = apply(rich, { type: 'chooseEventOption', choice: 1 }, content);
    expect(run(after).gold).toBe(20);
    expect(run(after).relics).toHaveLength(run(rich).relics.length + 1);
    expect(apply(state, { type: 'chooseEventOption', choice: 1 }, content)).toBe(state);
  });
});
