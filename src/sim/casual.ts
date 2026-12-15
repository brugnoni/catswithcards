// The casual bot: simple, readable play per docs/SPEC.md §11.

import { apply, type Action } from '../engine/apply';
import { turnEnergy } from '../engine/combat/turn';
import { cardDef } from '../engine/run/upgrade';
import type { Fight, FightingState, GameState } from '../engine/state';
import { price, removalPrice, vendorDiscount } from '../engine/run/vendor';
import type { CardDef, Color, ContentSet, EventDef, EventOp } from '../engine/types';
import type { Bot } from './runner';

const END_TURN: Action = { type: 'endTurn' };

/** `others` is how many other cards the hand holds, which Moon burst counts as damage. */
const sum = (card: CardDef, op: 'damage' | 'block', others = 0) =>
  card.effects.reduce((total, e) => {
    if (op === 'damage' && e.op === 'moonBurst') return total + e.amount * others;
    if (op === 'block' && e.op === 'moonVeil') return total + e.amount * others;
    return e.op === op ? total + e.amount : total;
  }, 0);
const standing = (units: readonly { hp: number }[]) =>
  units.flatMap((unit, i) => (unit.hp > 0 ? [i] : []));
const perEnergy = (card: CardDef, amount: number) => amount / Math.max(card.cost, 0.5);

/** Damage each cat is announced to take, ignoring Weak and Exposed. */
function incoming(fight: Fight): number[] {
  const damage = fight.cats.map(() => 0);
  for (const { intent, hp } of fight.enemies) {
    if (!intent || hp <= 0) continue;
    const { def, target } = intent;
    if (def.type === 'attackAll') damage.forEach((_, i) => (damage[i]! += def.amount));
    else if (def.type === 'attack' && target !== null) damage[target]! += def.amount;
  }
  return damage;
}

/** Scry: both bots discard curses, then cards that cost more than a turn's energy. */
export function scryAction(state: GameState, content: ContentSet): Action {
  const { drawPile, scry } = state.fight!;
  const energy = turnEnergy(state as FightingState, content);
  const discard = drawPile.slice(0, scry ?? 0).flatMap((id, i) => {
    const card = cardDef(content, id);
    return card.type === 'curse' || card.cost > energy ? [i] : [];
  });
  return { type: 'scry', discard };
}

function fightAction(state: GameState, content: ContentSet): Action {
  const fight = state.fight!;
  if (fight.scry) return scryAction(state, content);
  const cards = fight.hand.map((id, handIndex) => ({ handIndex, card: cardDef(content, id) }));
  const alive = standing(fight.enemies).length;
  const lives = (s: GameState) => standing(s.fight!.enemies).length;

  const lethal: Action[] = [];
  for (const { handIndex, card } of cards) {
    if (sum(card, 'damage', fight.hand.length - 1) === 0) continue;
    const targets = card.target === 'enemy' ? standing(fight.enemies) : [undefined];
    for (const target of targets) {
      const action: Action = { type: 'playCard', handIndex, target };
      const next = apply(state, action, content);
      if (next !== state && lives(next) < alive) lethal.push(action);
    }
  }
  if (lethal[0]) return lethal[0];

  const need = incoming(fight);
  const exposed = fight.cats.findIndex((cat, i) => cat.hp > 0 && need[i]! > cat.block);
  const others = fight.hand.length - 1;
  const ranked = (op: 'damage' | 'block') =>
    cards
      .filter(({ card }) => sum(card, op, others) > 0)
      .sort(
        (a, b) =>
          perEnergy(b.card, sum(b.card, op, others)) - perEnergy(a.card, sum(a.card, op, others)),
      );
  const blockers = exposed < 0 ? [] : ranked('block');
  const attackers = ranked('damage');
  // Recall is worth playing whenever the discard pile has something to bring back.
  const recallers =
    fight.discardPile.length === 0
      ? []
      : cards.filter(({ card }) => card.effects.some((e) => e.op === 'recall'));
  for (const { handIndex, card } of [...blockers, ...attackers, ...recallers]) {
    // An ally card is aimed at the cat in danger; the rest use the default target.
    const target =
      blockers.some((b) => b.handIndex === handIndex) && card.target === 'ally'
        ? exposed
        : undefined;
    const action: Action = { type: 'playCard', handIndex, target };
    if (apply(state, action, content) !== state) return action;
  }
  return END_TURN;
}

const RARITY_SCORE = { basic: 0, common: 1, uncommon: 2, rare: 3 };
/** Offered cards scoring below this are skipped or not bought. */
const MIN_SCORE = 2;
const REST_BELOW = 0.5;
const NODE_SCORE = { campfire: 3, treasure: 2, event: 1, fight: 2, elite: 1.5, vendor: 1, boss: 0 };

/** Rough worth of what an event outcome does, in HP-like points. */
function worth(op: EventOp): number {
  switch (op.op) {
    case 'gold':
      return op.amount / 5;
    case 'heal':
      return op.amount;
    case 'damage':
      return -op.amount;
    case 'addCard':
    case 'removeCard':
      return 4;
    case 'upgradeRandom':
      return 5;
    case 'gainRelic':
      return 12;
    case 'startFight':
      return op.encounter === 'elite' ? -4 : -2;
  }
}

/** The event choice with the best average worth by its shown chances. */
function eventChoice(event: EventDef, gold: number): number {
  const average = (choice: EventDef['choices'][number]) =>
    choice.outcomes.reduce(
      (sum, { chance, ops }) => sum + (chance / 100) * ops.reduce((n, op) => n + worth(op), 0),
      0,
    );
  // A choice it cannot pay for is not offered.
  const open = indexes(event.choices).filter((i) => (event.choices[i]!.cost ?? 0) <= gold);
  return best(open, (i) => average(event.choices[i]!)) ?? 0;
}

/** Rarity, plus one for a card that belongs to the party's colors. */
function score(id: string, party: readonly Color[], content: ContentSet): number {
  const card = cardDef(content, id);
  const fits = card.colors.length > 0 && card.colors.every((c) => party.includes(c));
  return RARITY_SCORE[card.rarity] + (fits ? 1 : 0);
}

const indexes = (items: readonly unknown[]) => items.map((_, i) => i);
const best = <T>(items: readonly T[], value: (item: T) => number): T | undefined =>
  items.reduce<T | undefined>(
    (top, item) => (top === undefined || value(item) > value(top) ? item : top),
    undefined,
  );

/** Fights and campfires first; elites only while the party is healthy. */
function runAction(state: GameState, content: ContentSet): Action {
  const run = state.run!;
  const { position, map } = run;
  const party = run.cats.map((cat) => cat.color);
  const health =
    run.cats.reduce((sum, cat) => sum + cat.hp, 0) /
    run.cats.reduce((sum, cat) => sum + cat.maxHp, 0);

  if (!run.inNode) {
    const floor = position ? map[position.floor]! : map[0]!;
    const columns = position
      ? map[position.floor - 1]![position.column]!.next
      : floor.map((_, i) => i);
    const column = best(columns, (c) => {
      const { kind } = floor[c]!;
      return kind === 'elite' && health < REST_BELOW ? -1 : NODE_SCORE[kind];
    });
    return { type: 'chooseNode', column: column! };
  }

  const event = content.events.find((e) => e.id === run.event);
  if (event && !run.eventResult)
    return { type: 'chooseEventOption', choice: eventChoice(event, run.gold) };

  if (run.relicReward) return { type: 'takeRelic', index: 0 };

  if (run.reward) {
    const index = best(indexes(run.reward), (i) => score(run.reward![i]!, party, content));
    return index !== undefined && score(run.reward[index]!, party, content) >= MIN_SCORE
      ? { type: 'takeReward', index }
      : { type: 'finishNode' };
  }

  const kind = map[position!.floor - 1]![position!.column]!.kind;
  if (kind === 'campfire') {
    const upgradable = indexes(run.deck).filter(
      (i) => cardDef(content, run.deck[i]!).upgrade && !run.deck[i]!.endsWith('+'),
    );
    const deckIndex = best(upgradable, (i) => score(run.deck[i]!, party, content));
    return health >= REST_BELOW && deckIndex !== undefined
      ? { type: 'campfire', choice: 'upgrade', deckIndex }
      : { type: 'campfire', choice: 'rest' };
  }

  if (kind === 'vendor' && run.vendor) {
    const affordable = indexes(run.vendor.cards).filter(
      (i) =>
        price(cardDef(content, run.vendor!.cards[i]!), vendorDiscount(run, content)) <= run.gold,
    );
    const buy = best(affordable, (i) => score(run.vendor!.cards[i]!, party, content));
    if (buy !== undefined && score(run.vendor.cards[buy]!, party, content) >= MIN_SCORE)
      return { type: 'buyCard', index: buy };
    const basic = run.deck.findIndex((id) => cardDef(content, id).rarity === 'basic');
    if (!run.vendor.removed && basic >= 0 && removalPrice(run, content) <= run.gold)
      return { type: 'buyRemoval', deckIndex: basic };
  }
  return { type: 'finishNode' };
}

export const casual: Bot = { fightAction, runAction };
