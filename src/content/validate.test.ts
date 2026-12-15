import { describe, expect, it } from 'vitest';
import type { CardDef, ContentSet, EnemyDef, FunctionTag, Rarity, RelicDef } from '../engine/types';
import { validate } from './validate';

const card = (id: string, over: Partial<CardDef> = {}): CardDef => ({
  id,
  colors: ['red'],
  cost: 1,
  rarity: 'basic',
  type: 'attack',
  target: 'enemy',
  effects: [{ op: 'damage', amount: 6 }],
  keywords: [],
  tags: ['damage'],
  ...over,
});

const rat: EnemyDef = {
  id: 'rat',
  hp: { min: 10, max: 12 },
  pattern: { kind: 'sequence', intents: [{ type: 'attack', amount: 5 }] },
};

const content = (over: Partial<ContentSet> = {}): ContentSet => ({
  cats: [
    {
      color: 'red',
      baseHp: 28,
      basicAttack: 'red.scratch',
      basicBlock: 'red.scratch',
      signature: 'red.scratch',
    },
  ],
  cards: [card('red.scratch')],
  enemies: [rat],
  encounters: [{ id: 'oneRat', act: 1, kind: 'fight', enemies: ['rat'] }],
  relics: [],
  events: [],
  completePools: [],
  unlocks: [],
  ...over,
});

const catalogFor = (set: ContentSet) =>
  Object.fromEntries(
    [
      ...set.cats.map((c) => `cat.${c.color}.name`),
      ...set.cards.map((c) => `card.${c.id}.name`),
      ...set.enemies.map((e) => `enemy.${e.id}.name`),
      ...set.events.flatMap((e) => [
        `event.${e.id}.name`,
        `event.${e.id}.text`,
        ...e.choices.map((_, i) => `event.${e.id}.choice.${i}`),
      ]),
      ...set.relics.flatMap((r) => [`relic.${r.id}.name`, `relic.${r.id}.desc`]),
    ].map((key) => [key, 'x']),
  );

const errorsFor = (over: Partial<ContentSet>) => {
  const set = content(over);
  return validate(set, catalogFor(set));
};

const withCard = (over: Partial<CardDef>, id = 'red.other') => ({
  cards: [card('red.scratch'), card(id, over)],
});

const withPattern = (pattern: EnemyDef['pattern']) => ({ enemies: [{ ...rat, pattern }] });

describe('validate', () => {
  it('accepts valid content, including colorless, curse and multicolor cards', () => {
    expect(
      errorsFor({
        cards: [
          card('red.scratch'),
          card('colorless.yarn', { colors: [] }),
          card('curse.hairball', { colors: [], type: 'curse', effects: [] }),
          card('multi.emberLeaf', { colors: ['red', 'green'] }),
        ],
        ...withPattern({
          kind: 'threshold',
          belowHpPercent: 50,
          above: {
            kind: 'weighted',
            choices: [{ weight: 1, intent: { type: 'addCurse', cardId: 'curse.hairball' } }],
          },
          below: {
            kind: 'sequence',
            intents: [{ type: 'debuff', status: 'weak', amount: 2 }],
          },
        }),
      }),
    ).toEqual([]);
  });

  it.each<[string, Partial<ContentSet>, string]>([
    [
      'cat card reference',
      { cats: [{ ...content().cats[0]!, signature: 'red.nope' }] },
      'cat red: unknown card "red.nope"',
    ],
    [
      'encounter enemy reference',
      { encounters: [{ id: 'e', act: 1, kind: 'fight', enemies: ['crow'] }] },
      'encounter e: unknown enemy "crow"',
    ],
    [
      'curse reference',
      withPattern({ kind: 'sequence', intents: [{ type: 'addCurse', cardId: 'red.scratch' }] }),
      'enemy rat: "red.scratch" is not a curse card',
    ],
    ['duplicate cat', { cats: [content().cats[0]!, content().cats[0]!] }, 'duplicate cat id "red"'],
    ['duplicate card', withCard({}, 'red.scratch'), 'duplicate card id "red.scratch"'],
    ['duplicate enemy', { enemies: [rat, rat] }, 'duplicate enemy id "rat"'],
    [
      'duplicate encounter',
      { encounters: [content().encounters[0]!, content().encounters[0]!] },
      'duplicate encounter id "oneRat"',
    ],
    ['card id prefix', withCard({}, 'blue.other'), 'card blue.other: id must be red.<camelName>'],
    ['card id name', withCard({}, 'red.Big_Hit'), 'card red.Big_Hit: id must be red.<camelName>'],
    [
      'colorless id',
      withCard({ colors: [] }, 'red.yarn'),
      'card red.yarn: id must be colorless.<camelName>',
    ],
    [
      'curse id',
      withCard({ type: 'curse', colors: [] }, 'colorless.hairball'),
      'card colorless.hairball: id must be curse.<camelName>',
    ],
    [
      'colored curse',
      withCard({ type: 'curse' }, 'curse.other'),
      'card curse.other: a curse has no color',
    ],
    ['cost', withCard({ cost: 6 }), 'card red.other: cost is 6, expected 0 to 5'],
    [
      'upgrade cost',
      withCard({ upgrade: { cost: -1 } }),
      'card red.other+: cost is -1, expected 0 to 5',
    ],
    [
      'three colors',
      withCard({ colors: ['red', 'green', 'blue'] }),
      'card red.other: colors must be at most 2 distinct colors',
    ],
    [
      'effect amount',
      withCard({ effects: [{ op: 'block', amount: 0 }] }),
      'card red.other: block amount is 0, expected 1 to 999',
    ],
    [
      'upgrade effect amount',
      withCard({ upgrade: { effects: [{ op: 'draw', amount: 1.5 }] } }),
      'card red.other+: draw amount is 1.5, expected 1 to 999',
    ],
    [
      'base HP',
      { cats: [{ ...content().cats[0]!, baseHp: 0 }] },
      'cat red: base HP is 0, expected 1 to 999',
    ],
    [
      'HP range',
      { enemies: [{ ...rat, hp: { min: 12, max: 10 } }] },
      'enemy rat: maximum HP is 10, expected 12 to 999',
    ],
    [
      'intent amount',
      withPattern({ kind: 'sequence', intents: [{ type: 'block', amount: -3 }] }),
      'enemy rat: block amount is -3, expected 1 to 999',
    ],
    [
      'weight',
      withPattern({
        kind: 'weighted',
        choices: [{ weight: 0, intent: { type: 'attack', amount: 1 } }],
      }),
      'enemy rat: weight is 0, expected 1 to 999',
    ],
    [
      'threshold',
      withPattern({
        kind: 'threshold',
        belowHpPercent: 100,
        above: rat.pattern,
        below: rat.pattern,
      }),
      'enemy rat: HP threshold percent is 100, expected 1 to 99',
    ],
    ['empty pattern', withPattern({ kind: 'sequence', intents: [] }), 'enemy rat: empty pattern'],
    [
      'encounter size',
      { encounters: [{ id: 'e', act: 1, kind: 'fight', enemies: [] }] },
      'encounter e: enemy count is 0, expected 1 to 3',
    ],
  ])('reports a bad %s', (_, over, error) => {
    expect(errorsFor(over)).toEqual([error]);
  });

  describe('unlocks', () => {
    const event = (id: string) => ({ id, choices: [{ outcomes: [{ chance: 100, ops: [] }] }] });
    const two = [event('a'), event('b'), event('c')].map((e) => ({
      ...e,
      choices: [...e.choices, ...e.choices],
    }));
    const unlock = (id: string, events: string[], price = 10, cards: string[] = []) => ({
      id,
      price,
      events,
      cards,
    });
    const check = (unlocks: ContentSet['unlocks']) => {
      const set = content({ events: two, unlocks });
      return validate(set, {
        ...catalogFor(set),
        ...Object.fromEntries(unlocks.map((u) => [`unlock.${u.id}.name`, 'x'])),
      });
    };

    it('accepts a valid unlock, and rejects an unknown event, a shared one and a bad price', () => {
      expect(check([unlock('u', ['a'])])).toEqual([]);
      expect(check([unlock('u', ['zzz'])])).toEqual(['unlock u: unknown event "zzz"']);
      expect(check([unlock('u', ['a']), unlock('v', ['a', 'b'])])).toEqual([
        'event a is in two unlocks: u, v',
      ]);
      expect(check([unlock('u', ['a'], 0)])).toEqual(['unlock u: price is 0, expected 1 to 999']);
    });

    it('rejects an unknown card and a card in two unlocks', () => {
      expect(check([unlock('u', ['a'], 10, ['red.zzz'])])).toEqual([
        'unlock u: unknown card "red.zzz"',
      ]);
      expect(
        check([unlock('u', [], 10, ['red.scratch']), unlock('v', [], 10, ['red.scratch'])]),
      ).toEqual(['card red.scratch is in two unlocks: u, v']);
    });

    it('rejects an event whose every choice costs gold', () => {
      const paid = {
        id: 'p',
        choices: [
          { cost: 5, outcomes: [{ chance: 100, ops: [] }] },
          { cost: 5, outcomes: [{ chance: 100, ops: [] }] },
        ],
      };
      const set = content({ events: [paid] });
      expect(validate(set, catalogFor(set))).toEqual([
        'event p: needs a choice that costs nothing',
      ]);
    });

    it('reports a missing name', () => {
      const set = content({ events: two, unlocks: [unlock('u', ['a'])] });
      expect(validate(set, catalogFor(set))).toEqual(['missing translation key "unlock.u.name"']);
    });
  });

  it('reports each missing translation key', () => {
    expect(validate(content(), {})).toEqual([
      'missing translation key "cat.red.name"',
      'missing translation key "card.red.scratch.name"',
      'missing translation key "enemy.rat.name"',
    ]);
  });
});

describe('pool quotas', () => {
  const pool = (rarity: Rarity, tag: FunctionTag, count: number) =>
    Array.from({ length: count }, (_, i) =>
      card(`red.${rarity}${tag}${i}`, { rarity, tags: [tag] }),
    );
  const fullPool = [
    ...pool('common', 'damage', 12),
    ...pool('uncommon', 'block', 3),
    ...pool('uncommon', 'heal', 2),
    ...pool('uncommon', 'draw', 4),
    ...pool('rare', 'damage', 4),
  ];
  const quotaErrors = (cards: CardDef[], complete: boolean) =>
    errorsFor({
      cards: [card('red.scratch'), ...cards],
      completePools: complete ? ['red'] : [],
    });

  it('accepts a full pool', () => {
    expect(quotaErrors(fullPool, true)).toEqual([]);
  });

  it('ignores a pool that is not marked complete', () => {
    expect(quotaErrors([], false)).toEqual([]);
  });

  it('reports every missed quota of a complete pool, not counting multicolor cards', () => {
    const multicolor = card('multi.both', {
      colors: ['red', 'green'],
      rarity: 'common',
      tags: ['heal'],
    });
    expect(quotaErrors([multicolor], true)).toEqual([
      'red pool: 0 common cards, expected 12',
      'red pool: 0 uncommon cards, expected 9',
      'red pool: 0 rare cards, expected 4',
      'red pool: 0 damage cards, expected at least 4',
      'red pool: 0 block cards, expected at least 3',
      'red pool: 0 heal cards, expected at least 2',
      'red pool: 0 draw cards, expected at least 3',
    ]);
  });
});

describe('relic validation', () => {
  const relic = (over: Partial<RelicDef>): RelicDef => ({
    id: 'bell',
    rarity: 'common',
    source: 'elite',
    trigger: 'startOfFight',
    effects: [{ op: 'block', amount: 4 }],
    ...over,
  });

  it('accepts a relic and rejects one with the wrong ops, no effects or a duplicate id', () => {
    expect(errorsFor({ relics: [relic({})] })).toEqual([]);
    expect(
      errorsFor({ relics: [relic({ effects: [{ op: 'goldGain', amount: 5 }] })] }).join(),
    ).toContain('"goldGain" is not allowed with the startOfFight trigger');
    expect(errorsFor({ relics: [relic({ trigger: 'passive' })] }).join()).toContain(
      '"block" is not allowed with the passive trigger',
    );
    expect(errorsFor({ relics: [relic({ effects: [] })] })).toContain('relic bell: no effects');
    expect(errorsFor({ relics: [relic({}), relic({})] })).toContain('duplicate relic id "bell"');
  });
});
