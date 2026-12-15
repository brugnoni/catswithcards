// Enemy patterns, announced intents and the enemy turn.

import { actsTwice } from '../mischief';
import { nextInt, pick, type Streams } from '../rng';
import type { CatState, EnemyState, FightingState, Intent, Run, Statuses } from '../state';
import type { ContentSet, IntentDef, Pattern } from '../types';
import { attackAmount, hit } from './damage';
import { endEnemyTurn } from './keywords';

/** The cat a single-target intent hits now, or undefined when its announced target fell. */
export function intentTarget(cats: readonly CatState[], intent: Intent): number | undefined {
  const taunting = cats.findIndex((cat) => cat.hp > 0 && cat.statuses.taunt);
  if (taunting >= 0) return taunting;
  return intent.target !== null && (cats[intent.target]?.hp ?? 0) > 0 ? intent.target : undefined;
}

/** Delay 1: the enemy skips its intent this enemy turn. Delay 2: it skipped last turn and must act. */
export const isSkipping = (enemy: EnemyState): boolean => enemy.statuses.delay === 1;
const isRecovering = (enemy: EnemyState): boolean => enemy.statuses.delay === 2;

/** An enemy can be Delayed when it has an intent to move and is not already Delayed or recovering. */
export const canDelay = (enemy: EnemyState): boolean =>
  enemy.hp > 0 && enemy.intent !== null && !enemy.statuses.delay;

/** Whether the Run stands in the act 3 boss fight. */
const atFinalBoss = (run: Run | null) =>
  !!run?.position &&
  run.act === 3 &&
  run.map[run.position.floor - 1]?.[run.position.column]?.kind === 'boss';

export function announceIntents(state: FightingState, content: ContentSet): FightingState {
  let { streams } = state;
  const { cats } = state.fight;
  const standing = cats.flatMap((cat, i) => (cat.hp > 0 ? [i] : []));
  const twice = atFinalBoss(state.run) && actsTwice(state.run!.mischief, state.fight.turn);

  const enemies = state.fight.enemies.map((enemy): EnemyState => {
    const def = content.enemies.find((e) => e.id === enemy.id);
    if (!def) throw new Error(`unknown enemy "${enemy.id}"`);
    if (enemy.hp <= 0) return { ...enemy, intent: null };
    // An enemy that skipped its turn keeps its intent for the next one.
    if (isRecovering(enemy)) return enemy;

    let pattern: Pattern = def.pattern;
    let phase = '';
    while (pattern.kind === 'threshold') {
      const below = enemy.hp * 100 < enemy.maxHp * pattern.belowHpPercent;
      phase += below ? 'b' : 'a';
      pattern = below ? pattern.below : pattern.above;
    }
    // A new phase starts its sequence from the first intent.
    const step = phase === enemy.phase ? enemy.step : 0;
    let next: IntentDef | undefined;
    if (pattern.kind === 'sequence') next = pattern.intents[step % pattern.intents.length];
    else [next, streams] = choose(streams, pattern.choices);
    if (!next) return { ...enemy, intent: null };

    let target: number | null = null;
    if ((next.type === 'attack' || next.type === 'debuff') && standing.length > 0)
      [target, streams] = pick(streams, 'ai', standing);
    return {
      ...enemy,
      phase,
      step: step + 1,
      intent: { def: next, target, ...(twice && { twice }) },
    };
  });

  return { ...state, streams, fight: { ...state.fight, enemies } };
}

function choose(
  streams: Streams,
  choices: readonly { weight: number; intent: IntentDef }[],
): [IntentDef | undefined, Streams] {
  const total = choices.reduce((sum, choice) => sum + choice.weight, 0);
  const [rolled, next] = nextInt(streams, 'ai', 1, total);
  let roll = rolled;
  return [choices.find((choice) => (roll -= choice.weight) <= 0)?.intent, next];
}

/** Each enemy in order resets its block, ticks Poison and performs its intent. */
export function resolveEnemyTurn(state: FightingState): FightingState {
  let next = state;
  for (let i = 0; i < state.fight.enemies.length; i++) next = act(next, i);
  const { fight } = next;
  return {
    ...next,
    fight: {
      ...fight,
      lostHp: fight.lostHp || fight.cats.some((cat, i) => cat.hp < state.fight.cats[i]!.hp),
      cats: countDown(state.fight.cats, fight.cats),
      enemies: countDown(state.fight.enemies, fight.enemies),
    },
  };
}

/**
 * Ends Taunt and Thorns and takes one turn off the Weak and Exposed that units had before the
 * enemy turn, so a debuff applied during it still lasts through the player's next turn.
 */
function countDown<T extends { statuses: Statuses }>(
  before: readonly T[],
  after: readonly T[],
): T[] {
  return after.map((unit, i) => {
    const statuses = { ...unit.statuses };
    delete statuses.taunt;
    delete statuses.thorns;
    for (const status of ['weak', 'exposed'] as const) {
      if (!before[i]?.statuses[status]) continue;
      const left = (statuses[status] ?? 0) - 1;
      if (left > 0) statuses[status] = left;
      else delete statuses[status];
    }
    return { ...unit, statuses };
  });
}

/** An attacker takes the Thorns of each cat it attacked, unless that cat fell from the attack. */
function thornsHit(enemy: EnemyState, cats: readonly CatState[], attacked: readonly boolean[]) {
  return cats.reduce(
    (current, cat, i) =>
      attacked[i] && cat.hp > 0 && cat.statuses.thorns
        ? hit(current, cat.statuses.thorns, {})
        : current,
    enemy,
  );
}

function act(state: FightingState, index: number): FightingState {
  let { streams } = state;
  const { fight } = state;
  const current = fight.enemies[index];
  if (!current || current.hp <= 0) return state;

  const poison = current.statuses.poison ?? 0;
  let enemy: EnemyState = {
    ...current,
    block: 0,
    hp: Math.max(0, current.hp - poison),
    statuses: poison ? { ...current.statuses, poison: poison - 1 } : current.statuses,
  };
  // Delay 1 skips this turn and turns into 2 (recovering); Delay 2 ends as the enemy acts.
  const skipped = enemy.hp > 0 && isSkipping(enemy);
  if (enemy.statuses.delay) {
    const statuses = { ...enemy.statuses };
    delete statuses.delay;
    enemy = { ...enemy, statuses: skipped ? { ...statuses, delay: 2 } : statuses };
  }
  let { cats, drawPile } = fight;
  const intent = enemy.hp > 0 && !skipped ? enemy.intent : null;
  if (!intent) enemy = skipped ? enemy : { ...enemy, intent: null };
  else {
    const { def } = intent;
    const strike = (amount: number) => attackAmount(amount, enemy.statuses, fight.extraDamage);
    for (let times = intent.twice ? 2 : 1; times > 0; times--)
      switch (def.type) {
        case 'block':
          enemy = { ...enemy, block: def.amount };
          break;
        case 'buffSelf':
          enemy = {
            ...enemy,
            statuses: { ...enemy.statuses, strength: (enemy.statuses.strength ?? 0) + def.amount },
          };
          break;
        case 'attackAll': {
          const attacked = cats.map((cat) => cat.hp > 0);
          cats = cats.map((cat) =>
            cat.hp > 0 ? hit(cat, strike(def.amount), enemy.statuses) : cat,
          );
          enemy = thornsHit(enemy, cats, attacked);
          break;
        }
        case 'attack':
        case 'debuff': {
          let target = intentTarget(cats, intent);
          const standing = cats.flatMap((cat, i) => (cat.hp > 0 ? [i] : []));
          if (target === undefined && standing.length > 0)
            [target, streams] = pick(streams, 'ai', standing);
          const attacked = cats.map((cat, i) => i === target && cat.hp > 0);
          cats = cats.map((cat, i) => {
            if (i !== target) return cat;
            if (def.type !== 'debuff') return hit(cat, strike(def.amount), enemy.statuses);
            const { status, amount } = def;
            const turns = (cat.statuses[status] ?? 0) + amount;
            return { ...cat, statuses: { ...cat.statuses, [status]: turns } };
          });
          if (def.type === 'attack') enemy = thornsHit(enemy, cats, attacked);
          break;
        }
        case 'addCurse': {
          let at: number;
          [at, streams] = nextInt(streams, 'shuffle', 0, drawPile.length);
          drawPile = drawPile.toSpliced(at, 0, def.cardId);
        }
      }
  }

  const enemies = fight.enemies.map((other, i) => (i === index ? endEnemyTurn(enemy) : other));
  return { ...state, streams, fight: { ...fight, cats, enemies, drawPile } };
}
