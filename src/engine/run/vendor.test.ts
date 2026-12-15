import { describe, expect, it } from 'vitest';
import { content as real } from '../../content';
import { apply, type Action } from '../apply';
import { createGame, type GameState, type Run } from '../state';
import { createStreams } from '../rng';
import { price, relicPrice, removalPrice, rollStock } from './vendor';

const act = (state: GameState, action: Action) => apply(state, action, real);
const run = (state: GameState): Run => {
  if (!state.run) throw new Error('no run');
  return state.run;
};
const withRun = (state: GameState, over: Partial<Run>): GameState => ({
  ...state,
  run: { ...run(state), ...over },
});
const def = (id: string) => real.cards.find((card) => card.id === id)!;

/** A Run standing before a vendor node on floor 2 of its map. */
function atVendor(gold = 1000): GameState {
  for (let seed = 0; ; seed++) {
    const state = act(createGame('x'), {
      type: 'startRun',
      party: ['white', 'red'],
      seed: `v${seed}`,
    });
    const floor = run(state).map[1]!;
    const column = floor.findIndex((node) => node.kind === 'vendor');
    if (column < 0) continue;
    const previous = run(state).map[0]!.findIndex((node) => node.next.includes(column));
    const ready = withRun(state, { gold, position: { floor: 1, column: previous } });
    return act(ready, { type: 'chooseNode', column });
  }
}

describe('vendor', () => {
  it('stocks 5 party cards and 2 colorless cards using only the loot stream', () => {
    const state = atVendor();
    const stock = run(state).vendor!.cards.map(def);
    expect(new Set(stock.map((card) => card.id)).size).toBe(7);
    expect(stock.slice(0, 5).every((c) => ['white', 'red'].includes(c.colors[0]!))).toBe(true);
    expect(stock.slice(5).map((card) => card.colors)).toEqual([[], []]);
    expect(stock.every((card) => card.rarity !== 'basic')).toBe(true);
    expect(state.fight).toBeNull();
    expect(atVendor().streams.loot).toEqual(state.streams.loot);
  });

  it('sells a card once for its price', () => {
    const state = atVendor();
    const [first, ...rest] = run(state).vendor!.cards;
    const after = act(state, { type: 'buyCard', index: 0 });
    expect(run(after).gold).toBe(1000 - price(def(first!)));
    expect(run(after).deck).toEqual([...run(state).deck, first]);
    expect(run(after).vendor?.cards).toEqual(rest);
  });

  it('rejects a purchase without enough gold, a bad index or no vendor', () => {
    const poor = atVendor(10);
    expect(act(poor, { type: 'buyCard', index: 0 })).toBe(poor);
    expect(act(poor, { type: 'buyRemoval', deckIndex: 0 })).toBe(poor);
    const state = atVendor();
    expect(act(state, { type: 'buyCard', index: 7 })).toBe(state);
    expect(act(state, { type: 'buyRemoval', deckIndex: 99 })).toBe(state);
    const gone = act(state, { type: 'finishNode' });
    expect(run(gone).vendor).toBeNull();
    expect(act(gone, { type: 'buyCard', index: 0 })).toBe(gone);
  });

  it('removes one card per visit, at a price that grows by 25', () => {
    const state = atVendor();
    expect(removalPrice(run(state), real)).toBe(75);
    const after = act(state, { type: 'buyRemoval', deckIndex: 0 });
    expect(run(after).gold).toBe(925);
    expect(run(after).deck).toEqual(run(state).deck.slice(1));
    expect(removalPrice(run(after), real)).toBe(100);
    expect(act(after, { type: 'buyRemoval', deckIndex: 0 })).toBe(after);
  });

  it('stocks 3 relics that are not owned, and sells one once for its price', () => {
    const state = atVendor();
    const { relics } = run(state).vendor!;
    expect(relics).toHaveLength(3);
    const owned = withRun(state, { relics: [relics[0]!], gold: 1000 });
    const restocked = rollStock(createStreams('s'), ['white'], [relics[0]!], real)[0];
    expect(restocked.relics).toHaveLength(3);
    expect(restocked.relics).not.toContain(relics[0]);

    const bought = act(state, { type: 'buyRelic', index: 0 });
    const def = real.relics.find((r) => r.id === relics[0])!;
    expect(run(bought).relics).toEqual([relics[0]]);
    expect(run(bought).gold).toBe(1000 - relicPrice(def));
    expect(run(bought).vendor!.relics).toEqual(relics.slice(1));
    expect(act(withRun(state, { gold: 0 }), { type: 'buyRelic', index: 0 })).toEqual(
      withRun(state, { gold: 0 }),
    );
    expect(act(owned, { type: 'buyRelic', index: 7 })).toBe(owned);
  });
});
