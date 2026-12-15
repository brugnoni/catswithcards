// The casual bot: simple, readable play per docs/SPEC.md §11.

import { apply, type Action } from '../engine/apply';
import { cardDef } from '../engine/run/upgrade';
import type { Fight, GameState } from '../engine/state';
import type { CardDef, ContentSet } from '../engine/types';
import type { Bot } from './runner';

const END_TURN: Action = { type: 'endTurn' };

const sum = (card: CardDef, op: 'damage' | 'block') =>
  card.effects.reduce((total, e) => (e.op === op ? total + e.amount : total), 0);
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

function fightAction(state: GameState, content: ContentSet): Action {
  const fight = state.fight!;
  const cards = fight.hand.map((id, handIndex) => ({ handIndex, card: cardDef(content, id) }));
  const alive = standing(fight.enemies).length;
  const lives = (s: GameState) => standing(s.fight!.enemies).length;

  const lethal: Action[] = [];
  for (const { handIndex, card } of cards) {
    if (sum(card, 'damage') === 0) continue;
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
  const ranked = (op: 'damage' | 'block') =>
    cards
      .filter(({ card }) => sum(card, op) > 0)
      .sort((a, b) => perEnergy(b.card, sum(b.card, op)) - perEnergy(a.card, sum(a.card, op)));
  const blockers = exposed < 0 ? [] : ranked('block');
  const attackers = ranked('damage');
  for (const { handIndex, card } of [...blockers, ...attackers]) {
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

/** The simplest legal choice: first reachable node, first reward card, rest, leave vendors. */
function runAction(state: GameState): Action {
  const run = state.run!;
  const { position, map } = run;
  if (!run.inNode) {
    const column = position ? map[position.floor - 1]![position.column]!.next[0]! : 0;
    return { type: 'chooseNode', column };
  }
  if (run.reward) return { type: 'takeReward', index: 0 };
  const kind = map[position!.floor - 1]![position!.column]!.kind;
  return kind === 'campfire' ? { type: 'campfire', choice: 'rest' } : { type: 'finishNode' };
}

export const casual: Bot = { fightAction, runAction };
