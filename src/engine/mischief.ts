// Mischief levels: each adds one modifier and keeps the lower ones (`docs/SPEC.md` §7).
// Level 0 is Normal and changes nothing.

/** The highest level defined. */
export const MAX_MISCHIEF = 10;

/** Percent of extra damage common enemies deal, from level 2. */
export const extraDamage = (level: number) => (level >= 2 ? 15 : 0);

/** From level 3 a fallen cat stays down until a campfire Rest. */
export const revivesAfterFight = (level: number) => level < 3;

/** An elite or boss has 20 % more HP from level 4; the act 3 boss another 25 % from level 10. */
export function scaleHp(hp: number, level: number, kind: 'fight' | 'elite' | 'boss', act = 1) {
  const tough = level >= 4 && kind !== 'fight' ? Math.ceil((hp * 120) / 100) : hp;
  return level >= 10 && kind === 'boss' && act === 3 ? Math.ceil((tough * 125) / 100) : tough;
}

/** Percent of max HP a campfire Rest heals; 20 from level 5. */
export const restPercent = (level: number) => (level >= 5 ? 20 : 30);

/** From level 1 the map of each act gets one more elite. */
export const extraElite = (level: number) => level >= 1;

/** The curse card a Run starts with from level 6. */
export const startingCurse = (level: number) => (level >= 6 ? ['curse.hairball'] : []);

/** Gold paid by a fight, elite or boss, after relic bonuses: 25 % less from level 7, rounded down. */
export const scaleGold = (gold: number, level: number) =>
  level >= 7 ? Math.floor((gold * 75) / 100) : gold;

/** The turn from which enemies enrage: 9 from level 8, else 12. */
export const enrageTurn = (level: number) => (level >= 8 ? 9 : 12);

/** Level 9 halves the rare odds of fights and elites; the difference goes to common. */
export const halvesRare = (level: number) => level >= 9;

/** From level 10 the act 3 boss performs its intent twice on every third turn. */
export const actsTwice = (level: number, turn: number) => level >= 10 && turn % 3 === 0;
