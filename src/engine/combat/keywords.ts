// What keyword statuses do when a turn passes.

import type { CatState, EnemyState } from '../state';
import type { Status } from '../types';
import { hit } from './effects';

/** Removes the status, or keeps it with `turns` left when that is above 0. */
function setStatus<T extends CatState | EnemyState>(unit: T, status: Status, turns: number): T {
  const statuses = { ...unit.statuses };
  delete statuses[status];
  return { ...unit, statuses: turns > 0 ? { ...statuses, [status]: turns } : statuses };
}

/** Regen N: at the end of the turn the cat heals N, then Regen drops by 1. */
export function endCatTurn(cat: CatState): CatState {
  const regen = cat.statuses.regen;
  if (!regen || cat.hp === 0) return cat;
  return setStatus({ ...cat, hp: Math.min(cat.maxHp, cat.hp + regen) }, 'regen', regen - 1);
}

/** Taunt lasts until the cat's next turn. */
export function startCatTurn(cat: CatState): CatState {
  return cat.statuses.taunt ? setStatus(cat, 'taunt', 0) : cat;
}

/** Scorch N: N damage once, at the end of the enemy's next turn. */
export function endEnemyTurn(enemy: EnemyState): EnemyState {
  const scorch = enemy.statuses.scorch;
  return scorch ? setStatus(hit(enemy, scorch, {}), 'scorch', 0) : enemy;
}
