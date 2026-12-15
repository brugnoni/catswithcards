import type { CatState, EnemyState, Statuses } from '../state';

/** Extra damage an enemy's attacks do: Strength from buffs and Enraged from the turn-12 rule. */
export const damageBonus = (statuses: Statuses) =>
  (statuses.strength ?? 0) + (statuses.enraged ?? 0);

/** What an attack deals before Weak and Exposed: its amount, the bonus, then Mischief's percentage, rounded up. */
export const attackAmount = (amount: number, statuses: Statuses, extraPercent: number) =>
  Math.ceil(((amount + damageBonus(statuses)) * (100 + extraPercent)) / 100);

/** What a hit of `amount` deals once Weak on the attacker and Exposed on the unit scale it. */
export const dealt = (unit: CatState | EnemyState, amount: number, attacker: Statuses) =>
  Math.floor(amount * (attacker.weak ? 0.75 : 1) * (unit.statuses.exposed ? 1.5 : 1));

/** Block absorbs the damage first. */
export function hit<T extends CatState | EnemyState>(
  unit: T,
  amount: number,
  attacker: Statuses,
): T {
  const damage = dealt(unit, amount, attacker);
  const absorbed = Math.min(unit.block, damage);
  return { ...unit, block: unit.block - absorbed, hp: Math.max(0, unit.hp - damage + absorbed) };
}
