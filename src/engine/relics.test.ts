import { describe, expect, it } from 'vitest';
import { content as real } from '../content';
import { apply } from './apply';
import { costOf } from './combat/effects';
import { createStreams } from './rng';
import { rollReward } from './run/rewards';
import { offered } from './run/unlocked';
import { price, relicPrice, removalPrice, vendorDiscount } from './run/vendor';
import { createGame, type GameState } from './state';
import { cardDef } from './run/upgrade';
import type { Color, ContentSet, RelicDef } from './types';

const relic = (
  trigger: RelicDef['trigger'],
  effects: RelicDef['effects'],
  id = `test.${trigger}`,
): RelicDef => ({ id, rarity: 'common', source: 'elite', trigger, effects });

const withRelics = (relics: RelicDef[]): ContentSet => ({ ...real, relics });
const start = (content: ContentSet, owned: string[]): GameState => {
  const begin = apply(createGame('s'), { type: 'startRun', party: ['white'], seed: 's' }, content);
  return { ...begin, run: { ...begin.run!, relics: owned } };
};
/** The first floor is a fight, so choosing it starts the first turn. */
const fighting = (content: ContentSet, owned: string[]) =>
  apply(start(content, owned), { type: 'chooseNode', column: 0 }, content);

describe('relic triggers', () => {
  it('startOfFight and startOfTurn give block to every standing cat', () => {
    const content = withRelics([
      relic('startOfFight', [{ op: 'block', amount: 4 }]),
      relic('startOfTurn', [{ op: 'block', amount: 3 }]),
    ]);
    const first = fighting(content, ['test.startOfFight', 'test.startOfTurn']);
    expect(first.fight!.cats[0]!.block).toBe(7);
    const second = apply(first, { type: 'endTurn' }, content);
    expect(second.fight!.cats[0]!.block).toBe(3);
  });

  it('endOfTurn damages every enemy before the enemy turn', () => {
    const content = withRelics([relic('endOfTurn', [{ op: 'damage', amount: 3 }])]);
    const [plain, buffed] = [withRelics([]), content].map((c) =>
      apply(fighting(c, ['test.endOfTurn']), { type: 'endTurn' }, c),
    );
    expect(buffed!.fight!.enemies.map((e) => e.hp)).toEqual(
      plain!.fight!.enemies.map((e) => e.hp - 3),
    );
  });

  /** One standing enemy at 1 HP and the cats at 10 HP, then a Paw Tap that wins. */
  const win = (content: ContentSet, owned: string[]) => {
    const { fight, ...state } = fighting(content, owned);
    const ready = {
      ...state,
      fight: {
        ...fight!,
        hand: ['white.paw'],
        cats: fight!.cats.map((cat) => ({ ...cat, hp: 10 })),
        enemies: fight!.enemies.map((enemy, i) => ({ ...enemy, hp: i === 0 ? 1 : 0 })),
      },
    };
    return apply(ready, { type: 'playCard', handIndex: 0, target: 0 }, content);
  };

  it('afterFightWon heals the party when the last enemy falls', () => {
    const content = withRelics([relic('afterFightWon', [{ op: 'heal', amount: 6 }])]);
    const won = win(content, ['test.afterFightWon']);
    expect(won.fight!.outcome).toBe('won');
    expect(won.fight!.cats[0]!.hp).toBe(16);
  });

  it('passive modifiers add energy, draw and gold, and discount a removal', () => {
    const content = withRelics([
      relic('passive', [
        { op: 'extraEnergy', amount: 1 },
        { op: 'extraDraw', amount: 2 },
        { op: 'goldGain', amount: 7 },
        { op: 'removalDiscount', amount: 25 },
      ]),
    ]);
    const plain = fighting(withRelics([]), []).fight!;
    const { fight } = fighting(content, ['test.passive']);
    expect([fight!.energy, fight!.hand.length]).toEqual([plain.energy + 1, plain.hand.length + 2]);
    expect(win(content, ['test.passive']).run!.gold - win(withRelics([]), []).run!.gold).toBe(7);
    const run = start(content, ['test.passive']).run!;
    expect(removalPrice(run, content)).toBe(removalPrice(run, withRelics([])) - 25);
  });
});

describe('treasure', () => {
  const atTreasure = (content: ContentSet, owned: string[]): GameState => {
    const state = start(content, owned);
    return { ...state, run: { ...state.run!, map: [[{ kind: 'treasure', next: [] }]] } };
  };
  const content = withRelics([relic('passive', [{ op: 'goldGain', amount: 1 }], 'only')]);

  it('gives a relic that is not owned yet', () => {
    const after = apply(atTreasure(content, []), { type: 'chooseNode', column: 0 }, content);
    expect(after.run).toMatchObject({
      relics: ['only'],
      gold: 0,
      treasure: { relic: 'only', gold: 0 },
    });
  });

  it('falls back to gold when every relic is owned', () => {
    const after = apply(atTreasure(content, ['only']), { type: 'chooseNode', column: 0 }, content);
    expect(after.run).toMatchObject({
      relics: ['only'],
      gold: 50,
      treasure: { relic: null, gold: 50 },
    });
  });
});

describe('Toy Box and Long Walk relics', () => {
  const fightWith = (relics: string[], party: Color[] = ['white']) => {
    const begin = apply(createGame('s'), { type: 'startRun', party, seed: 's' }, real);
    const state = { ...begin, run: { ...begin.run!, relics } };
    return apply(state, { type: 'chooseNode', column: 0 }, real);
  };
  const plain = fightWith([]).fight!;

  it('Wind-up Mouse damages and Squeaky Toy exposes every enemy at the start', () => {
    const { enemies } = fightWith(['windUpMouse', 'squeakyToy']).fight!;
    expect(enemies.map((e) => e.hp)).toEqual(plain.enemies.map((e) => e.hp - 6));
    expect(enemies.every((e) => e.statuses.exposed === 1)).toBe(true);
    expect(fightWith(['squeakyToy']).fight!.cats.every((c) => !c.statuses.exposed)).toBe(true);
  });

  it('Feather Wand, Spring Toy and Bottomless Bowl set up the first turn', () => {
    const { cats, energy, hand } = fightWith(['featherWand', 'springToy', 'bottomlessBowl']).fight!;
    expect(cats.every((c) => c.statuses.grow === 1)).toBe(true);
    expect(energy).toBe(plain.energy + 1);
    expect(hand.length).toBe(plain.hand.length + 3);
  });

  it('Laser Dot damages every enemy at the end of the turn', () => {
    const [a, b] = [[], ['laserDot']].map((owned) =>
      apply(fightWith(owned), { type: 'endTurn' }, real).fight!.enemies.map((e) => e.hp),
    );
    expect(b).toEqual(a!.map((hp) => hp - 5));
  });

  it('Starting Whistle takes 1 off the first card only, also with 3 cats', () => {
    const { fight } = fightWith(['startingWhistle'], ['white', 'red', 'green']);
    const card = { ...cardDef(real, 'white.paw'), cost: 2 };
    expect(costOf(fight!, card)).toBe(1);
    expect(costOf(plainFight(['white', 'red', 'green']), card)).toBe(2);
  });
  const plainFight = (party: Color[]) => fightWith([], party).fight!;

  it('Loose Change is a 5 gold passive, paid like Golden Fish', () => {
    const change = real.relics.find((r) => r.id === 'looseChange')!;
    expect(change.effects).toEqual([{ op: 'goldGain', amount: 5 }]);
  });

  it('Coupon Book takes 20 % off vendor cards and relics, rounded down, not card removal', () => {
    const run = start(real, ['couponBook']).run!;
    const off = vendorDiscount(run, real);
    expect(off).toBe(20);
    expect(price(cardDef(real, 'white.purr'), off)).toBe(24);
    expect(price(cardDef(real, 'white.rally'), off)).toBe(40);
    expect(
      relicPrice(
        real.relics.find((r) => r.id === 'catnipPouch')!,
        off,
      ),
    ).toBe(200);
    expect(removalPrice(run, real)).toBe(removalPrice(start(real, []).run!, real));
  });

  it('Window Perch adds 1 card to the rewards of fights, elites and bosses', () => {
    for (const kind of ['fight', 'elite', 'boss'] as const) {
      const cards = (extra: number) =>
        rollReward(createStreams('r'), ['white', 'red'], kind, real, 0, extra)[0].cards.length;
      expect(cards(1)).toBe(cards(0) + 1);
    }
  });

  it('keeps a relic of a locked group out of every source until the Run owns it', () => {
    const toyBox = real.unlocks.find((u) => u.id === 'toyBox')!.relics!;
    expect(offered(real, []).relics.some((r) => toyBox.includes(r.id))).toBe(false);
    expect(offered(real, ['toyBox']).relics.filter((r) => toyBox.includes(r.id))).toHaveLength(5);
    const begin = apply(createGame('s'), { type: 'startRun', party: ['white'], seed: 's' }, real);
    const locked = { ...begin, run: { ...begin.run!, unlocks: [], relics: [] } };
    for (let i = 0; i < 40; i++) {
      const treasure = {
        ...locked,
        streams: createStreams(`t${i}`),
        run: { ...locked.run!, map: [[{ kind: 'treasure' as const, next: [] }]] },
      };
      const after = apply(treasure, { type: 'chooseNode', column: 0 }, real);
      expect(after.run!.relics.some((id) => toyBox.includes(id))).toBe(false);
    }
  });
});

describe('Cozy Corner relics', () => {
  const run = (mischief: number, relics: string[]) => {
    const begin = apply(
      createGame('s'),
      { type: 'startRun', party: ['white', 'red'], seed: 's', mischief },
      real,
    );
    return { ...begin, run: { ...begin.run!, relics } };
  };

  it.each([
    [0, [], 30],
    [0, ['milkSaucer'], 45],
    [5, [], 20],
    [5, ['milkSaucer'], 35],
  ])('Rest on level %i with %j heals %i%%', (mischief, relics, percent) => {
    const begin = run(mischief, relics);
    const state: GameState = {
      ...begin,
      run: {
        ...begin.run!,
        inNode: true,
        position: { floor: 1, column: 0 },
        map: [[{ kind: 'campfire', next: [] }]],
        cats: begin.run!.cats.map((cat) => ({ ...cat, hp: 1 })),
      },
    };
    const rested = apply(state, { type: 'campfire', choice: 'rest' }, real);
    const max = state.run!.cats[0]!.maxHp;
    expect(rested.run!.cats[0]!.hp).toBe(1 + Math.floor((max * percent) / 100));
  });

  it.each([0, 3])('Spare Life stands a fallen cat up with 30%% HP on level %i', (mischief) => {
    const begun = apply(run(mischief, ['spareLife']), { type: 'chooseNode', column: 0 }, real);
    const ready = {
      ...begun,
      fight: {
        ...begun.fight!,
        hand: ['white.paw'],
        cats: begun.fight!.cats.map((cat, i) => (i === 1 ? { ...cat, hp: 0 } : cat)),
        enemies: begun.fight!.enemies.map((enemy, i) => ({ ...enemy, hp: i === 0 ? 1 : 0 })),
      },
    };
    const won = apply(ready, { type: 'playCard', handIndex: 0, target: 0 }, real);
    const fallen = won.fight!.cats[1]!;
    expect(fallen.hp).toBe(Math.floor((fallen.maxHp * 30) / 100));
  });

  it('Cactus Pot keeps Thorns at 2 from turn to turn', () => {
    let state = apply(run(0, ['cactusPot']), { type: 'chooseNode', column: 0 }, real);
    state = apply(state, { type: 'endTurn' }, real);
    expect(state.fight!.cats.map((cat) => cat.statuses.thorns)).toEqual([2, 2]);
  });
});

describe('v0.7 relics', () => {
  const fightWith = (relics: string[]) => {
    const begin = apply(createGame('s'), { type: 'startRun', party: ['white'], seed: 's' }, real);
    const state = { ...begin, run: { ...begin.run!, relics } };
    return apply(state, { type: 'chooseNode', column: 0 }, real).fight!;
  };

  it('Fluffy Tail gives every cat Thorns 3 and no enemy any', () => {
    const { cats, enemies } = fightWith(['fluffyTail']);
    expect(cats.every((cat) => cat.statuses.thorns === 3)).toBe(true);
    expect(enemies.every((enemy) => !enemy.statuses.thorns)).toBe(true);
  });

  it('Sleepy Dog weakens every enemy and no cat', () => {
    const { cats, enemies } = fightWith(['sleepyDog']);
    expect(enemies.every((enemy) => enemy.statuses.weak === 1)).toBe(true);
    expect(cats.every((cat) => !cat.statuses.weak)).toBe(true);
  });

  it('Spoiled Milk poisons every enemy and no cat', () => {
    const { cats, enemies } = fightWith(['spoiledMilk']);
    expect(enemies.every((enemy) => enemy.statuses.poison === 3)).toBe(true);
    expect(cats.every((cat) => !cat.statuses.poison)).toBe(true);
  });

  it('offers all three from the start, without an unlock', () => {
    const owned = real.unlocks.flatMap((unlock) => unlock.relics ?? []);
    for (const id of ['fluffyTail', 'sleepyDog', 'spoiledMilk']) expect(owned).not.toContain(id);
  });
});
