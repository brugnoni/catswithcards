import { describe, expect, it } from 'vitest';
import { apply } from '../engine/apply';
import { cardDef } from '../engine/run/upgrade';
import { rollCards } from '../engine/run/rewards';
import { createStreams } from '../engine/rng';
import { canPlay } from '../engine/combat/fall';
import type { CatState } from '../engine/state';
import { createGame } from '../engine/state';
import type { Color } from '../engine/types';
import { en } from '../i18n/en';
import { es } from '../i18n/es';
import { cats } from './cats';
import { content } from './index';
import { validate } from './validate';

describe('content', () => {
  it.each([
    ['en', en],
    ['es', es],
  ])('is valid and fully translated in %s', (_, catalog) => {
    expect(validate(content, catalog)).toEqual([]);
    for (const card of content.cards) expect(catalog).toHaveProperty([`card.${card.id}.desc`]);
    for (const cat of cats) expect(catalog).toHaveProperty([`cat.${cat.color}.name`]);
  });

  it('gives every non-curse card an upgrade that changes it', () => {
    for (const card of content.cards.filter((c) => c.type !== 'curse')) {
      const upgraded = cardDef(content, `${card.id}+`);
      expect({ ...upgraded, id: card.id }, card.id).not.toEqual(card);
    }
    expect(cardDef(content, 'white.paw+').effects).toEqual([{ op: 'damage', amount: 10 }]);
  });

  it('upgrades Fester by Poison only: Fester stays and a card with only Fester costs 1 less', () => {
    expect(cardDef(content, 'black.fester+').effects).toEqual([
      { op: 'applyStatus', status: 'poison', amount: 3 },
      { op: 'fester', amount: 1 },
    ]);
    const due = cardDef(content, 'black.reapersDue+');
    expect(due.effects).toEqual([{ op: 'fester', amount: 2 }]);
    expect(due.cost).toBe(1);
  });

  it('never raises Bark, which is always 1, but raises the block next to it', () => {
    expect(cardDef(content, 'green.ironbark+').effects).toEqual([
      { op: 'block', amount: 14 },
      { op: 'applyStatus', status: 'bark', amount: 1 },
    ]);
  });

  it('defines 5 cats with the spec HP and offers White, Blue, Black, Red and Green', () => {
    expect(Object.fromEntries(cats.map((cat) => [cat.color, cat.baseHp]))).toEqual({
      white: 34,
      blue: 38,
      black: 31,
      red: 41,
      green: 32,
    });
    expect(content.cats.map((cat) => cat.color)).toEqual([
      'white',
      'blue',
      'black',
      'red',
      'green',
    ]);
  });

  it('gives each color its offered cards (White and Blue have 3 uncommon and 2 rare more in their pack), with a heal and a draw card', () => {
    for (const color of ['white', 'blue', 'black', 'red', 'green']) {
      const cards = content.cards.filter(
        (card) => card.colors.length === 1 && card.colors[0] === color,
      );
      const count = (rarity: string) => cards.filter((card) => card.rarity === rarity).length;
      expect([count('basic'), count('common'), count('uncommon'), count('rare')], color).toEqual([
        ...(content.unlocks.some((u) => u.cards.some((id) => id.startsWith(`${color}.`)))
          ? [3, 12, 9, 4]
          : [3, 12, 6, 2]),
      ]);
      expect(cards.flatMap((card) => card.tags)).toEqual(expect.arrayContaining(['heal', 'draw']));
    }
  });

  it('puts the 4 Night Walk events in a 50 Fish unlock', () => {
    const walk = content.unlocks.find((u) => u.id === 'nightWalk');
    expect(walk).toMatchObject({
      price: 50,
      events: ['moonlitRoof', 'ravensBargain', 'stormDrain', 'nightMarket'],
    });
    for (const id of walk!.events) expect(content.events.some((e) => e.id === id)).toBe(true);
  });

  it('offers 12 colorless cards and none costs HP', () => {
    const offered = content.cards.filter(
      (card) => card.colors.length === 0 && card.type !== 'curse',
    );
    expect(offered).toHaveLength(12);
    for (const card of offered)
      expect(
        card.effects.some((e) => e.op === 'selfDamage' || e.op === 'sacrifice'),
        card.id,
      ).toBe(false);
  });

  it('offers Black cards only to parties with the Black cat', () => {
    const offered = (party: Color[]) => {
      let streams = createStreams('pool');
      const ids = new Set<string>();
      for (let i = 0; i < 200; i++) {
        const [cards, next] = rollCards(streams, party, 'fight', 3, content);
        streams = next;
        cards.forEach((id) => ids.add(id));
      }
      return [...ids];
    };
    expect(offered(['black', 'red']).some((id) => id.startsWith('black.'))).toBe(true);
    expect(offered(['white', 'red']).some((id) => id.startsWith('black.'))).toBe(false);
  });

  it('has two multicolor cards for each of the 10 color pairs, with different owners', () => {
    const pairs = new Map<string, string[]>();
    for (const card of content.cards.filter((c) => c.colors.length === 2)) {
      const key = [...card.colors].sort().join('+');
      pairs.set(key, [...(pairs.get(key) ?? []), card.colors[0]!]);
    }
    expect(pairs.size).toBe(10);
    for (const owners of pairs.values()) expect(new Set(owners).size).toBe(2);
  });

  it('makes the Black cat pay for Martyr and lets every cat gain its block', () => {
    const martyr = cardDef(content, 'multi.martyr');
    expect(martyr.target).toBe('allAllies');
    expect(martyr.effects).toEqual([
      { op: 'block', amount: 6 },
      { op: 'sacrifice', amount: 3 },
    ]);
    const cats = (black: number): CatState[] => [
      { color: 'black' as const, hp: black, maxHp: 9, block: 0, statuses: {} },
      { color: 'white' as const, hp: 1, maxHp: 9, block: 0, statuses: {} },
    ];
    expect(canPlay(cats(4), martyr)).toBe(true);
    expect(canPlay(cats(3), martyr)).toBe(false);
  });

  it('offers a multicolor card only to a party with both colors, and plays it only while both stand', () => {
    const offered = (party: Color[]) => {
      let streams = createStreams('multi');
      const ids = new Set<string>();
      for (let i = 0; i < 300; i++) {
        const [cards, next] = rollCards(streams, party, 'fight', 3, content);
        streams = next;
        cards.forEach((id) => ids.add(id));
      }
      return ids;
    };
    expect(offered(['white', 'red']).has('multi.crusade')).toBe(true);
    expect(offered(['white', 'green']).has('multi.crusade')).toBe(false);
    expect(offered(['white']).has('multi.crusade')).toBe(false);
    const crusade = cardDef(content, 'multi.crusade');
    const cats = (red: number): CatState[] => [
      { color: 'white' as const, hp: 9, maxHp: 9, block: 0, statuses: {} },
      { color: 'red' as const, hp: red, maxHp: 9, block: 0, statuses: {} },
    ];
    expect(canPlay(cats(5), crusade)).toBe(true);
    expect(canPlay(cats(0), crusade)).toBe(false);
  });

  it('starts a Run for every composition with Black', () => {
    const parties: Color[][] = [
      ['black'],
      ['black', 'white'],
      ['black', 'red'],
      ['black', 'green'],
      ['black', 'white', 'red'],
    ];
    for (const party of parties) {
      const state = apply(createGame('seed'), { type: 'startRun', party, seed: 'seed' }, content);
      expect(
        state.run?.cats.map((cat) => cat.color),
        party.join('+'),
      ).toEqual(party);
    }
  });

  it('starts every encounter with every color', () => {
    for (const { id } of content.encounters) {
      const state = apply(
        createGame('seed'),
        { type: 'startFight', party: ['white', 'red', 'green'], encounterId: id },
        content,
      );
      expect(state.fight).not.toBeNull();
    }
  });

  describe.each([1, 2, 3])('act %i', (act) => {
    const encounters = content.encounters.filter((e) => e.act === act);
    const enemiesOf = (kind: string) =>
      new Set(encounters.filter((e) => e.kind === kind).flatMap((e) => e.enemies));

    it('has 6 common enemies, 3 elites and 2 bosses', () => {
      expect([enemiesOf('fight').size, enemiesOf('elite').size, enemiesOf('boss').size]).toEqual([
        6, 3, 2,
      ]);
    });

    it('uses every intent type', () => {
      const ids = new Set(encounters.flatMap((e) => e.enemies));
      const types = JSON.stringify(content.enemies.filter((e) => ids.has(e.id)));
      for (const type of ['attack', 'attackAll', 'block', 'buffSelf', 'debuff', 'addCurse'])
        expect(types).toContain(`"type":"${type}"`);
    });
  });
});

describe('events', () => {
  it('has 8 events from the start and 4 more in each of Friendly Neighbors and Night Walk, each with a choice that cannot hurt', () => {
    expect(content.events).toHaveLength(8 + content.unlocks.flatMap((u) => u.events).length);
    expect(content.unlocks.flatMap((u) => u.events)).toHaveLength(8);
    const harmless = (op: { op: string; amount?: number }) =>
      op.op !== 'damage' && op.op !== 'startFight' && !(op.op === 'gold' && op.amount! < 0);
    for (const event of content.events)
      expect(
        event.choices.some((choice) => choice.outcomes.every(({ ops }) => ops.every(harmless))),
      ).toBe(true);
  });
});
