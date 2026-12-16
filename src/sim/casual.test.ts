import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from '../engine/apply';
import type { MapNode, NodeKind } from '../engine/map/generate';
import type { CardDef, Effect } from '../engine/types';
import { createGame, type Fight, type GameState, type Run } from '../engine/state';
import { casual, RULES } from './casual';

const base = apply(createGame('s'), { type: 'startRun', party: ['white'], seed: 's' }, content);
const withRun = (change: Partial<Run>): GameState => ({
  ...base,
  run: { ...base.run!, ...change },
});
const decide = (state: GameState) => casual.runAction(state, content);

/** A map of one floor per kind list; every node links to every node of the next floor. */
const mapOf = (...floors: NodeKind[][]) =>
  floors.map((kinds, f): MapNode[] =>
    kinds.map((kind) => ({ kind, next: (floors[f + 1] ?? []).map((_, i) => i) })),
  );
const inNode = (kind: NodeKind, change: Partial<Run> = {}) =>
  withRun({ map: mapOf([kind]), position: { floor: 1, column: 0 }, inNode: true, ...change });

describe('casual Run decisions', () => {
  it('takes the best-scoring reward card', () => {
    const state = inNode('fight', { reward: ['white.paw', 'white.condemn', 'white.rally'] });
    expect(decide(state)).toEqual({ type: 'takeReward', index: 2 });
  });

  it('skips a reward when every card scores low', () => {
    expect(decide(inNode('fight', { reward: ['colorless.yarnBall'] }))).toEqual({
      type: 'finishNode',
    });
  });

  it('prefers a campfire to a fight, and a fight to a vendor', () => {
    const map = mapOf(['fight'], ['vendor', 'fight', 'campfire']);
    const at = { map, position: { floor: 1, column: 0 } };
    expect(decide(withRun(at))).toEqual({ type: 'chooseNode', column: 2 });
    expect(decide(withRun({ ...at, map: mapOf(['fight'], ['vendor', 'fight']) }))).toEqual({
      type: 'chooseNode',
      column: 1,
    });
  });

  it('avoids an elite below half HP', () => {
    const map = mapOf(['fight'], ['elite', 'vendor']);
    const hurt = withRun({
      map,
      position: { floor: 1, column: 0 },
      cats: [{ color: 'white', hp: 5, maxHp: 85 }],
    });
    expect(decide(hurt)).toEqual({ type: 'chooseNode', column: 1 });
    expect(decide(withRun({ map, position: { floor: 1, column: 0 } }))).toEqual({
      type: 'chooseNode',
      column: 0,
    });
  });

  it('rests below half HP and otherwise upgrades the best card', () => {
    const upgradable = {
      ...content,
      cards: content.cards.map((c) =>
        c.id === 'white.rally' ? { ...c, upgrade: { cost: 1 } } : c,
      ),
    };
    const deck = ['white.paw', 'white.rally'];
    const healthy = inNode('campfire', { deck });
    expect(casual.runAction(healthy, upgradable)).toEqual({
      type: 'campfire',
      choice: 'upgrade',
      deckIndex: 1,
    });
    const hurt = inNode('campfire', { deck, cats: [{ color: 'white', hp: 5, maxHp: 85 }] });
    expect(casual.runAction(hurt, upgradable)).toEqual({ type: 'campfire', choice: 'rest' });
  });

  it('buys the best affordable card, then removes a basic card, then leaves', () => {
    const vendor = { cards: ['white.rally', 'white.condemn'], relics: [], removed: false };
    expect(decide(inNode('vendor', { vendor, gold: 40 }))).toEqual({ type: 'buyCard', index: 1 });
    const bought = { cards: [], relics: [], removed: false };
    expect(decide(inNode('vendor', { vendor: bought, gold: 80 }))).toEqual({
      type: 'buyRemoval',
      deckIndex: 0,
    });
    expect(decide(inNode('vendor', { vendor: bought, gold: 10 }))).toEqual({ type: 'finishNode' });
  });

  it('chooses the event option with the best average outcome', () => {
    const event = { ...inNode('event'), run: { ...inNode('event').run!, event: 'sunbeam' } };
    // Sunbeam: a sure heal of 10 beats 60 % of 30 gold and 40 % of 6 damage.
    expect(decide(event)).toEqual({ type: 'chooseEventOption', choice: 0 });
    const done = { ...event, run: { ...event.run!, eventResult: { choice: 0, outcome: 0 } } };
    expect(decide(done)).toEqual({ type: 'finishNode' });
  });

  it('never picks an event choice it cannot pay for', () => {
    const base = inNode('event');
    const at = (gold: number) => ({
      ...base,
      run: { ...base.run!, event: 'oldTomcat', gold },
    });
    expect(decide(at(0))).not.toEqual({ type: 'chooseEventOption', choice: 0 });
    expect(decide(at(100))).toEqual({ type: 'chooseEventOption', choice: 0 });
  });

  it('takes an offered relic', () => {
    expect(decide(inNode('elite', { relicReward: ['woolBlanket'] }))).toEqual({
      type: 'takeRelic',
      index: 0,
    });
  });
});

/** One effect card in a test copy of the content, so each kind is tested alone. */
const testCard = (effect: Effect, target: CardDef['target'] = 'none', cost = 1): CardDef => ({
  ...content.cards.find((c) => c.id === 'white.paw')!,
  id: 'test.card',
  cost,
  target,
  keywords: [],
  effects: [effect],
});

/** The bot's move with `cards` in hand, after `change` on the fight. */
function move(cards: CardDef[], change: (fight: Fight) => Partial<Fight> = () => ({})) {
  const set = { ...content, cards: [...content.cards, ...cards] };
  const begun = apply(createGame('s'), { type: 'startRun', party: ['white'], seed: 's' }, content);
  const inFight = apply(begun, { type: 'chooseNode', column: 0 }, content);
  const fight = {
    ...inFight.fight!,
    hand: cards.map((c) => c.id),
    // No attack is announced unless the test asks for one.
    enemies: inFight.fight!.enemies.map((e) => ({ ...e, intent: null })),
  };
  return casual.fightAction({ ...inFight, fight: { ...fight, ...change(fight) } }, set);
}
const hurt = (fight: Fight) => ({ cats: fight.cats.map((cat) => ({ ...cat, hp: 10 })) });
const played = { type: 'playCard', handIndex: 0 };

describe('casual fight: every kind of card', () => {
  it.each<[string, Effect, CardDef['target'], ((fight: Fight) => Partial<Fight>)?]>([
    ['a draw', { op: 'draw', amount: 2 }, 'none'],
    ['a heal on a hurt cat', { op: 'heal', amount: 5 }, 'ally', hurt],
    ['Scry', { op: 'scry', amount: 2 }, 'none'],
    ['Poison', { op: 'applyStatus', status: 'poison', amount: 3 }, 'enemy'],
    ['Weak', { op: 'applyStatus', status: 'weak', amount: 1 }, 'enemy'],
    ['Exposed', { op: 'applyStatus', status: 'exposed', amount: 1 }, 'enemy'],
    ['Scorch', { op: 'applyStatus', status: 'scorch', amount: 1 }, 'enemy'],
    ['Grow', { op: 'applyStatus', status: 'grow', amount: 1 }, 'none'],
    ['Regen on a hurt cat', { op: 'applyStatus', status: 'regen', amount: 2 }, 'ally', hurt],
  ])('plays %s', (_, effect, target, change) => {
    expect(move([testCard(effect, target)], change)).toMatchObject(played);
  });

  it('plays free energy when another card needs it, and Delay when allowed', () => {
    const big = { ...testCard({ op: 'draw', amount: 1 }, 'none', 4), id: 'test.big' };
    expect(move([testCard({ op: 'gainEnergy', amount: 1 }, 'none', 0), big])).toMatchObject(played);
    const delay = testCard({ op: 'delay', amount: 1 }, 'enemy');
    const intent = { def: { type: 'attack' as const, amount: 3 }, target: 0 };
    expect(
      move([delay], (f) => ({ enemies: f.enemies.map((e) => ({ ...e, intent })) })),
    ).toMatchObject(played);
  });

  it('plays Focus when another card can use it', () => {
    const focus = testCard({ op: 'focus', amount: 1 });
    const other = { ...testCard({ op: 'damage', amount: 1 }, 'enemy'), id: 'test.other' };
    expect(move([other, focus])).toMatchObject({ type: 'playCard', handIndex: 1 });
  });

  it.each<[string, Effect, CardDef['target'], ((fight: Fight) => Partial<Fight>)?]>([
    ['a heal at full HP', { op: 'heal', amount: 5 }, 'ally'],
    ['energy with nothing to spend it on', { op: 'gainEnergy', amount: 1 }, 'none'],
    ['a draw at the cap', { op: 'draw', amount: 2 }, 'none', () => ({ extraDraws: 10 })],
    ['a Delay on an enemy with no intent', { op: 'delay', amount: 1 }, 'enemy'],
    ['an Overheat that would make the cat fall', { op: 'selfDamage', amount: 50 }, 'none', hurt],
    ['block with no attack coming', { op: 'block', amount: 5 }, 'none'],
  ])('skips %s', (_, effect, target, change) => {
    expect(move([testCard(effect, target)], change)).toEqual({ type: 'endTurn' });
  });

  it('has a rule for every effect and status on a card', () => {
    const ops = content.cards.flatMap((c) =>
      c.effects.map((e) => (e.op === 'applyStatus' ? e.status : e.op)),
    );
    expect(ops.filter((op) => !(op in RULES))).toEqual([]);
  });
});
