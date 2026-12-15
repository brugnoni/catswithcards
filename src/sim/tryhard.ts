// The tryhard bot's fight search: beam search over the plays of one turn (docs/SPEC.md §11).

import { apply, type Action } from '../engine/apply';
import { damageBonus, hit } from '../engine/combat/damage';
import { intentTarget } from '../engine/combat/enemy';
import { cardDef } from '../engine/run/upgrade';
import type { CatState, GameState } from '../engine/state';
import type { ContentSet } from '../engine/types';
import { casual } from './casual';
import type { Bot } from './runner';

/** Most `apply` calls one search may spend; it bounds the time of a Run. */
export const NODE_BUDGET = 300;
/** States kept after each play. */
export const BEAM_WIDTH = 6;

const END_TURN: Action = { type: 'endTurn' };
const standing = (units: readonly { hp: number }[]) =>
  units.flatMap((unit, i) => (unit.hp > 0 ? [i] : []));

/** How good a state is for the party if the turn ended now: the announced intents are applied. */
function evaluate(state: GameState): number {
  const { fight } = state;
  if (!fight) return 0;
  if (fight.outcome) return (fight.outcome === 'won' ? 1e6 : -1e6) + sumHp(fight.cats);
  let cats: readonly CatState[] = fight.cats;
  for (const enemy of fight.enemies) {
    const def = enemy.hp > 0 ? enemy.intent?.def : undefined;
    if (def?.type === 'attackAll')
      cats = cats.map((cat) =>
        cat.hp > 0 ? hit(cat, def.amount + damageBonus(enemy.statuses), enemy.statuses) : cat,
      );
    else if (def?.type === 'attack') {
      const target = intentTarget(cats, enemy.intent!);
      cats = cats.map((cat, i) =>
        i === target ? hit(cat, def.amount + damageBonus(enemy.statuses), enemy.statuses) : cat,
      );
    }
  }
  const fallen = cats.filter((cat) => cat.hp <= 0).length;
  const alive = standing(fight.enemies);
  const enemyHp = alive.reduce((sum, i) => sum + fight.enemies[i]!.hp, 0);
  return sumHp(cats) - 60 * fallen - enemyHp - 10 * alive.length;
}

const sumHp = (cats: readonly { hp: number }[]) => cats.reduce((sum, cat) => sum + cat.hp, 0);

function plays(state: GameState, content: ContentSet): Action[] {
  const { fight } = state;
  const seen = new Set<string>();
  const actions: Action[] = [];
  fight!.hand.forEach((id, handIndex) => {
    if (seen.has(id)) return;
    seen.add(id);
    const { target } = cardDef(content, id);
    const targets =
      target === 'enemy'
        ? standing(fight!.enemies)
        : target === 'ally'
          ? standing(fight!.cats)
          : [undefined];
    for (const t of targets) actions.push({ type: 'playCard', handIndex, target: t });
  });
  return actions;
}

/** The first play of the best sequence found for this turn, or end the turn. */
export function fightAction(state: GameState, content: ContentSet): Action {
  interface Node {
    state: GameState;
    first: Action | null;
    score: number;
  }
  let beam: Node[] = [{ state, first: null, score: evaluate(state) }];
  let best = beam[0]!;
  let budget = NODE_BUDGET;
  while (beam.length > 0 && budget > 0) {
    const next: Node[] = [];
    for (const node of beam) {
      for (const action of plays(node.state, content)) {
        if (budget-- <= 0) break;
        const after = apply(node.state, action, content);
        if (after === node.state) continue;
        next.push({ state: after, first: node.first ?? action, score: evaluate(after) });
      }
    }
    beam = next.sort((a, b) => b.score - a.score).slice(0, BEAM_WIDTH);
    // A strictly better state wins, so ending the turn early beats a tie.
    if (beam[0] && beam[0].score > best.score) best = beam[0];
  }
  return best.first ?? END_TURN;
}

/** Fight search for fights; the casual bot's decisions between them. */
export const tryhard: Bot = { fightAction, runAction: casual.runAction };
