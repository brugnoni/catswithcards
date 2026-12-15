import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from '../engine/apply';
import type { MapNode, NodeKind } from '../engine/map/generate';
import { createGame, type GameState, type Run } from '../engine/state';
import { casual } from './casual';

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
