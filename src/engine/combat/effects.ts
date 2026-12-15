// What playing a card does: targets, effect ops and the per-turn caps.

import type { CatState, EnemyState, FightingState, Statuses } from '../state';
import type { CardDef, ContentSet, Effect } from '../types';
import { cardDef, drawCards } from './turn';

const ACTION_CAP = 60;
const EXTRA_ENERGY_CAP = 2;
const EXTRA_DRAW_CAP = 10;

/** Weak on the attacker and Exposed on the unit scale the damage; block absorbs it first. */
export function hit<T extends CatState | EnemyState>(
  unit: T,
  amount: number,
  attacker: Statuses,
): T {
  const damage = Math.floor(
    amount * (attacker.weak ? 0.75 : 1) * (unit.statuses.exposed ? 1.5 : 1),
  );
  const absorbed = Math.min(unit.block, damage);
  return { ...unit, block: unit.block - absorbed, hp: Math.max(0, unit.hp - damage + absorbed) };
}

/** Indexes of the standing units a card reaches, or null when the chosen target is not one. */
function pick(
  units: readonly { hp: number }[],
  all: boolean,
  target: number | undefined,
  fallback: number,
): number[] | null {
  const standing = units.flatMap((unit, i) => (unit.hp > 0 ? [i] : []));
  if (all) return standing;
  const chosen = target ?? (standing.includes(fallback) ? fallback : standing[0]);
  return chosen !== undefined && standing.includes(chosen) ? [chosen] : null;
}

/**
 * `target` is an index into the enemies or the cats, as the card's target says. Without it an
 * `ally` card goes to its owner and an `enemy` card to the first standing enemy.
 */
export function playCard(
  state: FightingState,
  handIndex: number,
  target: number | undefined,
  content: ContentSet,
): FightingState | null {
  const { fight } = state;
  const id = fight.hand[handIndex];
  if (id === undefined || fight.actions >= ACTION_CAP) return null;
  const card = cardDef(content, id);
  if (card.type === 'curse' || card.cost > fight.energy) return null;

  // shortcut: a multicolor card is owned by its first color, until HP costs let the player pick.
  // A colorless card goes to the first standing cat.
  const owner = fight.cats.findIndex((cat) =>
    card.colors.length > 0 ? cat.color === card.colors[0] : cat.hp > 0,
  );
  const onEnemies = card.target === 'enemy' || card.target === 'allEnemies';
  const targets = onEnemies
    ? pick(fight.enemies, card.target === 'allEnemies', target, 0)
    : card.target === 'none'
      ? []
      : pick(fight.cats, card.target === 'allAllies', target, owner);
  if (!targets) return null;

  let next: FightingState = {
    ...state,
    fight: {
      ...fight,
      actions: fight.actions + 1,
      energy: fight.energy - card.cost,
      hand: fight.hand.filter((_, i) => i !== handIndex),
    },
  };
  for (const effect of card.effects) next = resolve(next, effect, card, owner, targets);

  // The card joins the discard pile after its effects, so it cannot draw itself.
  if (card.keywords.includes('exhaust')) return next;
  return { ...next, fight: { ...next.fight, discardPile: [...next.fight.discardPile, id] } };
}

function resolve(
  state: FightingState,
  effect: Effect,
  card: CardDef,
  owner: number,
  targets: readonly number[],
): FightingState {
  const { fight } = state;
  if (effect.op === 'draw') {
    const count = Math.min(effect.amount, EXTRA_DRAW_CAP - fight.extraDraws);
    const drawn = drawCards(state, count);
    return { ...drawn, fight: { ...drawn.fight, extraDraws: fight.extraDraws + count } };
  }
  if (effect.op === 'gainEnergy') {
    const gain = Math.min(effect.amount, EXTRA_ENERGY_CAP - fight.extraEnergy);
    return {
      ...state,
      fight: { ...fight, energy: fight.energy + gain, extraEnergy: fight.extraEnergy + gain },
    };
  }

  const onEnemies = card.target === 'enemy' || card.target === 'allEnemies';
  const onTargets = <T>(units: readonly T[], change: (unit: T) => T) =>
    units.map((unit, i) => (targets.includes(i) ? change(unit) : unit));
  // Block and heal on an attack card, or a card without target, go to the owner.
  const onCats = (change: (cat: CatState) => CatState) =>
    onEnemies || card.target === 'none'
      ? fight.cats.map((cat, i) => (i === owner && cat.hp > 0 ? change(cat) : cat))
      : onTargets(fight.cats, change);
  const { amount } = effect;
  const addStatus = <T extends CatState | EnemyState>(unit: T, status: keyof Statuses): T => ({
    ...unit,
    statuses: { ...unit.statuses, [status]: (unit.statuses[status] ?? 0) + amount },
  });

  switch (effect.op) {
    case 'damage': {
      if (!onEnemies) return state;
      const attacker = fight.cats[owner]?.statuses ?? {};
      const enemies = onTargets(fight.enemies, (enemy) => hit(enemy, amount, attacker));
      return { ...state, fight: { ...fight, enemies } };
    }
    case 'block':
      return {
        ...state,
        fight: { ...fight, cats: onCats((cat) => ({ ...cat, block: cat.block + amount })) },
      };
    case 'heal':
      return {
        ...state,
        fight: {
          ...fight,
          cats: onCats((cat) => ({ ...cat, hp: Math.min(cat.maxHp, cat.hp + amount) })),
        },
      };
    case 'applyStatus': {
      const { status } = effect;
      return {
        ...state,
        fight: onEnemies
          ? { ...fight, enemies: onTargets(fight.enemies, (enemy) => addStatus(enemy, status)) }
          : { ...fight, cats: onTargets(fight.cats, (cat) => addStatus(cat, status)) },
      };
    }
  }
}
