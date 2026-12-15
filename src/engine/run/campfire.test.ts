import { describe, expect, it } from 'vitest';
import { apply } from '../apply';
import { createGame, type GameState } from '../state';
import type { CardDef, ContentSet } from '../types';
import type { CampfireChoice } from './campfire';

const card: CardDef = {
  id: 'red.attack',
  colors: ['red'],
  cost: 1,
  rarity: 'basic',
  type: 'attack',
  target: 'enemy',
  effects: [],
  keywords: [],
  tags: [],
  upgrade: { cost: 0 },
};

const content: ContentSet = {
  cats: [
    {
      color: 'red',
      baseHp: 28,
      basicAttack: card.id,
      basicBlock: card.id,
      signature: card.id,
    },
  ],
  cards: [card],
  enemies: [],
  encounters: [],
  relics: [],
  events: [],
  completePools: [],
  unlocks: [],
};

/** A one-cat Run standing in the floor 7 campfire with the given HP. */
const atCampfire = (hp = 10): GameState => {
  const state = apply(createGame('seed'), { type: 'startRun', party: ['red'], seed: 's' }, content);
  const run = state.run!;
  const cats = run.cats.map((cat) => ({ ...cat, hp }));
  return { ...state, run: { ...run, cats, position: { floor: 7, column: 0 }, inNode: true } };
};
const choose = (state: GameState, choice: CampfireChoice) =>
  apply(state, { type: 'campfire', ...choice }, content);

describe('campfire', () => {
  it('rest heals 30 % of max HP, up to the maximum', () => {
    expect(choose(atCampfire(10), { choice: 'rest' }).run!.cats[0]!.hp).toBe(30);
    expect(choose(atCampfire(60), { choice: 'rest' }).run!.cats[0]!.hp).toBe(67);
  });

  it('rest heals 20 % from Mischief 5', () => {
    const state = atCampfire(10);
    const level5 = { ...state, run: { ...state.run!, mischief: 5 } };
    expect(choose(level5, { choice: 'rest' }).run!.cats[0]!.hp).toBe(23);
  });

  it('rest revives a fallen cat', () => {
    expect(choose(atCampfire(0), { choice: 'rest' }).run!.cats[0]!.hp).toBe(20);
  });

  it('upgrades a card', () => {
    const after = choose(atCampfire(), { choice: 'upgrade', deckIndex: 0 });
    expect(after.run!.deck[0]).toBe('red.attack+');
  });

  it('removes a card', () => {
    const before = atCampfire();
    const after = choose(before, { choice: 'remove', deckIndex: 0 });
    expect(after.run!.deck).toHaveLength(before.run!.deck.length - 1);
  });

  it('allows only one choice, and only at a campfire', () => {
    const after = choose(atCampfire(), { choice: 'rest' });
    expect(after.run!.inNode).toBe(false);
    expect(choose(after, { choice: 'rest' })).toBe(after);
    const fight = atCampfire();
    const elsewhere = { ...fight, run: { ...fight.run!, position: { floor: 1, column: 0 } } };
    expect(choose(elsewhere, { choice: 'rest' })).toBe(elsewhere);
  });

  it('refuses a bad card index', () => {
    const state = atCampfire();
    expect(choose(state, { choice: 'remove', deckIndex: 99 })).toBe(state);
    expect(choose(state, { choice: 'upgrade', deckIndex: 99 })).toBe(state);
  });
});
