import { describe, expect, it } from 'vitest';
import { content as real } from '../content';
import { apply } from './apply';
import { removalPrice } from './run/vendor';
import { createGame, type GameState } from './state';
import type { ContentSet, RelicDef } from './types';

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
