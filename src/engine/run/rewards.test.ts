import { describe, expect, it } from 'vitest';
import { apply, type Action } from '../apply';
import { createStreams } from '../rng';
import { createGame, type GameState, type Run } from '../state';
import { COLORS, type CardDef, type Color, type ContentSet, type Rarity } from '../types';
import { content as realContent } from '../../content';
import { rollReward } from './rewards';
import { rollStock } from './vendor';
import { settleRun } from './run';

const card = (id: string, color: Color, rarity: Rarity): CardDef => ({
  id,
  colors: [color],
  cost: 0,
  rarity,
  type: 'attack',
  target: 'allEnemies',
  effects: [{ op: 'damage', amount: 999 }],
  keywords: [],
  tags: [],
});

const content: ContentSet = {
  cats: COLORS.map((color) => ({
    color,
    baseHp: 30,
    basicAttack: `${color}.basic`,
    basicBlock: `${color}.basic`,
    signature: `${color}.basic`,
  })),
  cards: COLORS.flatMap((color) => [
    card(`${color}.basic`, color, 'basic'),
    ...(['common', 'uncommon', 'rare'] as const).flatMap((rarity) =>
      [1, 2, 3, 4].map((n) => card(`${color}.${rarity}${n}`, color, rarity)),
    ),
  ]),
  enemies: [{ id: 'rat', hp: { min: 1, max: 1 }, pattern: { kind: 'sequence', intents: [] } }],
  encounters: [{ id: 'rat', act: 1, kind: 'fight', enemies: ['rat'] }],
  relics: [],
  events: [],
  completePools: [],
  unlocks: [],
};

const PARTY: Color[] = ['white', 'red', 'green'];

function sample(kind: 'fight' | 'elite' | 'boss') {
  const rewards = Array.from(
    { length: 5000 },
    (_, i) => rollReward(createStreams(`s${i}`), PARTY, kind, content)[0],
  );
  const ids = rewards.flatMap((reward) => reward.cards);
  const share = (part: string) => (100 * ids.filter((id) => id.includes(part)).length) / ids.length;
  return { rewards, share };
}

describe('rollReward', () => {
  it.each([
    ['fight', { common: 60, uncommon: 33, rare: 7 }],
    ['elite', { common: 50, uncommon: 40, rare: 10 }],
    ['boss', { common: 0, uncommon: 0, rare: 100 }],
  ] as const)('draws the %s rarity odds and party colors equally', (kind, odds) => {
    const { rewards, share } = sample(kind);
    for (const [rarity, percent] of Object.entries(odds))
      expect(Math.abs(share(`.${rarity}`) - percent)).toBeLessThan(2);
    for (const color of PARTY) expect(Math.abs(share(`${color}.`) - 100 / 3)).toBeLessThan(2);
    expect(share('blue.') + share('black.') + share('basic')).toBe(0);
    for (const { cards } of rewards) expect(new Set(cards).size).toBe(3);
  });

  it('gives gold by node type', () => {
    const gold = (kind: 'fight' | 'elite' | 'boss') =>
      new Set(sample(kind).rewards.map((reward) => reward.gold));
    expect(gold('fight')).toEqual(new Set([15, 16, 17, 18, 19, 20]));
    expect(gold('elite')).toEqual(new Set([30]));
    expect(gold('boss')).toEqual(new Set([75]));
  });

  it('uses only the loot stream', () => {
    const streams = createStreams('seed');
    const [, after] = rollReward(streams, PARTY, 'fight', content);
    expect(after.loot).not.toEqual(streams.loot);
    expect({ ...after, loot: streams.loot }).toEqual(streams);
  });

  it('offers what exists when a pool is thin', () => {
    const thin = { ...content, cards: [card('white.common1', 'white', 'common')] };
    const [reward] = rollReward(createStreams('seed'), ['white', 'blue'], 'boss', thin);
    expect(reward.cards).toEqual(['white.common1']);
  });
});

describe('rewards in a Run', () => {
  const act = (state: GameState, action: Action) => apply(state, action, content);
  const run = (state: GameState): Run => {
    if (!state.run) throw new Error('no run');
    return state.run;
  };
  const won = () => {
    let state = act(createGame('x'), { type: 'startRun', party: ['white'], seed: 's' });
    state = act(state, { type: 'chooseNode', column: 0 });
    state = { ...state, fight: { ...state.fight!, hand: ['white.rare1'] } };
    return act(state, { type: 'playCard', handIndex: 0 });
  };

  it('pays gold and offers cards when a fight is won', () => {
    const state = won();
    expect(run(state).gold).toBeGreaterThanOrEqual(15);
    expect(run(state).reward).toHaveLength(3);
  });

  it('adds the chosen card once, or none when skipped', () => {
    const state = won();
    const taken = act(state, { type: 'takeReward', index: 1 });
    expect(run(taken).deck).toEqual([...run(state).deck, run(state).reward?.[1]]);
    expect(run(taken).reward).toBeNull();
    expect(act(taken, { type: 'takeReward', index: 0 })).toBe(taken);
    expect(act(state, { type: 'takeReward', index: 3 })).toBe(state);
    const skipped = act(state, { type: 'finishNode' });
    expect(run(skipped)).toMatchObject({ reward: null, deck: run(state).deck });
  });
});

describe('relic rewards', () => {
  const start = apply(
    createGame('s'),
    { type: 'startRun', party: ['white'], seed: 's' },
    realContent,
  );
  /** A won fight at a node of this kind, settled. */
  const won = (kind: 'elite' | 'boss', owned: string[] = []) => {
    const run = {
      ...start.run!,
      relics: owned,
      map: [[{ kind, next: [] }]],
    };
    const entered = apply({ ...start, run }, { type: 'chooseNode', column: 0 }, realContent);
    const fight = { ...entered.fight!, outcome: 'won' as const };
    return settleRun({ ...entered, fight }, realContent).run!;
  };

  it('offers an elite one unowned relic that drops from elites', () => {
    const { relicReward } = won('elite');
    expect(relicReward).toHaveLength(1);
    expect(realContent.relics.find((r) => r.id === relicReward![0])!.source).toBe('elite');
    expect(won('elite', ['woolBlanket']).relicReward).not.toContain('woolBlanket');
  });

  it('offers a boss 3 distinct boss relics, of which the player takes one', () => {
    const { relicReward } = won('boss');
    expect(new Set(relicReward).size).toBe(3);
    const state = { ...start, run: { ...start.run!, relicReward } };
    const taken = apply(state, { type: 'takeRelic', index: 1 }, realContent).run!;
    expect(taken).toMatchObject({ relics: [relicReward![1]], relicReward: null });
    expect(apply(state, { type: 'takeRelic', index: 9 }, realContent)).toBe(state);
  });
});

describe('colorless and multicolor reward odds', () => {
  const slots = (party: Color[]) => {
    const ids = Array.from(
      { length: 3000 },
      (_, i) => rollReward(createStreams(`odds${i}`), party, 'fight', realContent)[0].cards,
    ).flat();
    const share = (test: (colors: number) => boolean) =>
      (100 *
        ids.filter((id) => test(realContent.cards.find((c) => c.id === id)!.colors.length))
          .length) /
      ids.length;
    return { colorless: share((n) => n === 0), multicolor: share((n) => n === 2) };
  };

  it.each([
    [['white'], 15, 0],
    [['white', 'red'], 8, 8],
    [['white', 'red', 'green'], 8, 8],
  ] as const)('party %j: ~%i %% colorless, ~%i %% multicolor', (party, colorless, multicolor) => {
    const result = slots([...party]);
    expect(Math.abs(result.colorless - colorless)).toBeLessThan(2.5);
    expect(Math.abs(result.multicolor - multicolor)).toBeLessThan(2.5);
  });

  it('never stretches a boss reward to a non-rare colorless or multicolor card', () => {
    for (let i = 0; i < 300; i++) {
      const [{ cards }] = rollReward(createStreams(`b${i}`), ['white', 'red'], 'boss', realContent);
      for (const id of cards) {
        const def = realContent.cards.find((c) => c.id === id)!;
        if (def.colors.length !== 1) expect(def.rarity, id).toBe('rare');
      }
    }
  });

  it('keeps the vendor at 5 cards of the party colors and 2 colorless', () => {
    for (let i = 0; i < 100; i++) {
      const [stock] = rollStock(createStreams(`v${i}`), ['white', 'red'], [], realContent);
      const colors = stock.cards.map((id) => realContent.cards.find((c) => c.id === id)!.colors);
      expect(colors.filter((c) => c.length === 0)).toHaveLength(2);
      expect(colors.filter((c) => c.length > 0)).toHaveLength(5);
    }
  });
});
