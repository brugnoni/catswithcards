import type { CatState, EnemyState, Statuses } from '../state';

/** Extra damage an enemy's attacks do: Strength from buffs and Enraged from the turn-12 rule. */
export const damageBonus = (statuses: Statuses) =>
  (statuses.strength ?? 0) + (statuses.enraged ?? 0);

/** What an attack deals before Weak and Exposed: its amount, the bonus, then Mischief's percentage, rounded up. */
export const attackAmount = (amount: number, statuses: Statuses, extraPercent: number) =>
  Math.ceil(((amount + damageBonus(statuses)) * (100 + extraPercent)) / 100);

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
