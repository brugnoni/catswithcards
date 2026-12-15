import type { CatState, EnemyState, Statuses } from '../state';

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
