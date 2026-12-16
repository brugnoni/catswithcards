// Relics: party-wide passives as data, fired from a closed set of hooks.

import { settle } from './combat/fall';
import { hit } from './combat/damage';
import { drawCards } from './combat/turn';
import type { FightingState } from './state';
import type { ContentSet, PassiveOp, RelicDef, RelicTrigger } from './types';

const ENEMY_STATUSES: readonly string[] = ['weak', 'exposed', 'poison', 'scorch'];

const owned = (relics: readonly string[], content: ContentSet, trigger: RelicTrigger) =>
  content.relics.filter((relic) => relic.trigger === trigger && relics.includes(relic.id));

/** The sum of one passive modifier over the owned relics. */
export function passive(relics: readonly string[], content: ContentSet, op: PassiveOp): number {
  return owned(relics, content, 'passive')
    .flatMap((relic) => relic.effects)
    .reduce((sum, effect) => (effect.op === op ? sum + effect.amount : sum), 0);
}

/** Applies the effects of every owned relic with this trigger to the party and the enemies. */
export function fireRelics(
  state: FightingState,
  trigger: Exclude<RelicTrigger, 'passive'>,
  content: ContentSet,
): FightingState {
  let current = state;
  for (const relic of owned(state.run?.relics ?? [], content, trigger))
    for (const effect of relic.effects) current = applyEffect(current, effect);
  return current === state ? state : settle(current, content);
}

function applyEffect(state: FightingState, effect: RelicDef['effects'][number]): FightingState {
  const { fight } = state;
  const cats = (change: (cat: (typeof fight.cats)[number]) => (typeof fight.cats)[number]) => ({
    ...state,
    fight: { ...fight, cats: fight.cats.map((cat) => (cat.hp > 0 ? change(cat) : cat)) },
  });
  switch (effect.op) {
    case 'block':
      return cats((cat) => ({ ...cat, block: cat.block + effect.amount }));
    case 'heal':
      return cats((cat) => ({ ...cat, hp: Math.min(cat.maxHp, cat.hp + effect.amount) }));
    case 'applyStatus': {
      const { status, amount } = effect;
      // A debuff goes on the enemies (Squeaky Toy); every other status on the cats.
      if (ENEMY_STATUSES.includes(status))
        return {
          ...state,
          fight: {
            ...fight,
            enemies: fight.enemies.map((enemy) =>
              enemy.hp > 0
                ? {
                    ...enemy,
                    statuses: {
                      ...enemy.statuses,
                      [status]: (enemy.statuses[status] ?? 0) + amount,
                    },
                  }
                : enemy,
            ),
          },
        };
      return cats((cat) => ({
        ...cat,
        statuses: { ...cat.statuses, [status]: (cat.statuses[status] ?? 0) + amount },
      }));
    }
    case 'focus': {
      // Focus adds up over the cats, so only the first standing cat gets it (Starting Whistle).
      const first = fight.cats.findIndex((cat) => cat.hp > 0);
      return {
        ...state,
        fight: {
          ...fight,
          cats: fight.cats.map((cat, i) =>
            i === first ? { ...cat, statuses: { ...cat.statuses, focus: 1 } } : cat,
          ),
        },
      };
    }
    case 'damage':
      return {
        ...state,
        fight: {
          ...fight,
          enemies: fight.enemies.map((enemy) =>
            enemy.hp > 0 ? hit(enemy, effect.amount, {}) : enemy,
          ),
        },
      };
    case 'draw':
      return drawCards(state, effect.amount);
    case 'gainEnergy':
      return { ...state, fight: { ...fight, energy: fight.energy + effect.amount } };
    default:
      // Passive modifiers are read where they apply; the other card ops have no party-wide meaning.
      return state;
  }
}
