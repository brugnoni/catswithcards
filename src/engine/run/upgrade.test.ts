import { describe, expect, it } from 'vitest';
import { apply } from '../apply';
import { createGame, type GameState } from '../state';
import type { CardDef, ContentSet } from '../types';
import { cardDef, upgradeCard } from './upgrade';

const card = (id: string, over: Partial<CardDef> = {}): CardDef => ({
  id,
  colors: ['red'],
  cost: 1,
  rarity: 'basic',
  type: 'attack',
  target: 'enemy',
  effects: [{ op: 'damage', amount: 6 }],
  keywords: [],
  tags: [],
  ...over,
});

const content: ContentSet = {
  cats: [
    {
      color: 'red',
      baseHp: 28,
      basicAttack: 'red.attack',
      basicBlock: 'red.block',
      signature: 'red.signature',
    },
  ],
  cards: [
    card('red.attack', { upgrade: { cost: 0, effects: [{ op: 'damage', amount: 9 }] } }),
    card('red.block'),
    card('red.signature'),
  ],
  enemies: [{ id: 'rat', hp: { min: 40, max: 40 }, pattern: { kind: 'sequence', intents: [] } }],
  encounters: [{ id: 'rat', act: 1, kind: 'fight', enemies: ['rat'] }],
  relics: [],
  events: [],
  completePools: [],
  unlocks: [],
};

const inRun = (): GameState =>
  apply(createGame('seed'), { type: 'startRun', party: ['red'], seed: 'seed' }, content);

describe('upgradeCard', () => {
  it('upgrades a deck card once', () => {
    const state = inRun();
    const index = state.run!.deck.indexOf('red.attack');
    const upgraded = upgradeCard(state, index, content);
    expect(upgraded.run!.deck[index]).toBe('red.attack+');
    expect(upgradeCard(upgraded, index, content)).toBe(upgraded);
  });

  it('refuses a card without an upgrade, a bad index or no Run', () => {
    const state = inRun();
    expect(upgradeCard(state, state.run!.deck.indexOf('red.block'), content)).toBe(state);
    expect(upgradeCard(state, 99, content)).toBe(state);
    const idle = createGame('seed');
    expect(upgradeCard(idle, 0, content)).toBe(idle);
  });

  it('plays with the upgraded values', () => {
    expect(cardDef(content, 'red.attack+')).toMatchObject({ cost: 0, target: 'enemy' });
    const started = apply(
      createGame('seed'),
      { type: 'startFight', party: ['red'], encounterId: 'rat' },
      content,
    );
    const state = { ...started, fight: { ...started.fight!, hand: ['red.attack+'] } };
    const after = apply(state, { type: 'playCard', handIndex: 0 }, content);
    expect(after.fight!.enemies[0]!.hp).toBe(31);
    expect(after.fight!.energy).toBe(3);
  });
});
