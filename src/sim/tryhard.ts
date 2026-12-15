// The tryhard bot's fight search: beam search over the plays of one turn (docs/SPEC.md §11).

import { apply, type Action } from '../engine/apply';
import { beginFight } from '../engine/combat/setup';
import { attackAmount, hit } from '../engine/combat/damage';
import { intentTarget, isSkipping } from '../engine/combat/enemy';
import { cardDef } from '../engine/run/upgrade';
import { createGame, type CatState, type GameState } from '../engine/state';
import type { ContentSet } from '../engine/types';
import { casual, scryAction } from './casual';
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
    // A Delayed enemy skips its intent this turn.
    const def = enemy.hp > 0 && !isSkipping(enemy) ? enemy.intent?.def : undefined;
    for (let times = enemy.intent?.twice ? 2 : 1; times > 0; times--) {
      if (def?.type === 'attackAll')
        cats = cats.map((cat) =>
          cat.hp > 0
            ? hit(cat, attackAmount(def.amount, enemy.statuses, fight.extraDamage), enemy.statuses)
            : cat,
        );
      else if (def?.type === 'attack') {
        const target = intentTarget(cats, enemy.intent!);
        cats = cats.map((cat, i) =>
          i === target
            ? hit(cat, attackAmount(def.amount, enemy.statuses, fight.extraDamage), enemy.statuses)
            : cat,
        );
      }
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
  if (fight!.scry) return [scryAction(state, content)];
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
export function fightAction(
  state: GameState,
  content: ContentSet,
  nodeBudget = NODE_BUDGET,
): Action {
  interface Node {
    state: GameState;
    first: Action | null;
    score: number;
  }
  if (state.fight!.scry) return scryAction(state, content);
  let beam: Node[] = [{ state, first: null, score: evaluate(state) }];
  let best = beam[0]!;
  let budget = nodeBudget;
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

/** Smaller search budget, used inside the lookahead fights. */
export const LOOKAHEAD_BUDGET = 40;
/** Simulated fights per option: the act's elites and boss, where a deck's worth shows. */
export const LOOKAHEAD_FIGHTS = 5;
const ACTION_CAP = 300;

/** 0 for a loss; for a win, 1 plus the share of HP the party keeps. */
function playOut(state: GameState, content: ContentSet): number {
  let current = state;
  for (let i = 0; i < ACTION_CAP && current.fight && !current.fight.outcome; i++) {
    const next = apply(current, fightAction(current, content, LOOKAHEAD_BUDGET), content);
    if (next === current) return 0;
    current = next;
  }
  const { cats } = current.fight!;
  if (current.fight!.outcome !== 'won') return 0;
  return 1 + sumHp(cats) / cats.reduce((sum, cat) => sum + cat.maxHp, 0);
}

/** Average playOut of the party and deck the state would have, over the same fixed fights. */
function lookahead(state: GameState, content: ContentSet): number {
  const { run, fight } = state;
  if (!run) return 0;
  const cats = run.cats.map((cat, i) => ({ ...cat, hp: fight?.cats[i]?.hp ?? cat.hp }));
  // The fights of the act the Run is in, which carry its boss.
  const encounters = content.encounters
    .filter((e) => e.act === run.act && e.kind !== 'fight')
    .slice(0, LOOKAHEAD_FIGHTS);
  const total = encounters.reduce((sum, encounter, i) => {
    const start = beginFight(
      createGame(`look:${i}`),
      { cats, deck: run.deck, mischief: run.mischief, act: run.act },
      encounter,
      content,
    );
    return sum + playOut(start, content);
  }, 0);
  return total / encounters.length;
}

/** Every deck-changing action open at this node; the first is the baseline of changing nothing. */
function deckOptions(state: GameState): Action[] {
  const run = state.run!;
  const kind = run.map[run.position!.floor - 1]![run.position!.column]!.kind;
  const distinct = (ids: readonly string[]) =>
    ids.flatMap((id, i) => (ids.indexOf(id) === i ? [i] : []));
  if (run.reward)
    return [
      { type: 'finishNode' },
      ...run.reward.map((_, index): Action => ({ type: 'takeReward', index })),
    ];
  if (kind === 'campfire')
    return [
      { type: 'campfire', choice: 'rest' },
      ...distinct(run.deck).flatMap((deckIndex): Action[] => [
        { type: 'campfire', choice: 'upgrade', deckIndex },
        { type: 'campfire', choice: 'remove', deckIndex },
      ]),
    ];
  if (kind === 'vendor' && run.vendor)
    return [
      { type: 'finishNode' },
      ...run.vendor.cards.map((_, index): Action => ({ type: 'buyCard', index })),
      ...(run.vendor.removed
        ? []
        : distinct(run.deck).map((deckIndex): Action => ({ type: 'buyRemoval', deckIndex }))),
    ];
  return [];
}

/** Picks the deck option whose simulated fights go best; a tie keeps the baseline. */
function runAction(state: GameState, content: ContentSet): Action {
  const run = state.run!;
  // Free relics are always taken.
  if (run.relicReward) return casual.runAction(state, content);
  const options = run.inNode ? deckOptions(state) : [];
  const valid = options.flatMap((action) => {
    const next = apply(state, action, content);
    return next === state ? [] : [{ action, value: lookahead(next, content) }];
  });
  if (valid.length === 0) return casual.runAction(state, content);
  return valid.reduce((top, option) => (option.value > top.value ? option : top)).action;
}

/** Fight search for fights; lookahead for the deck; the casual bot's path choice. */
export const tryhard: Bot = { fightAction, runAction };
