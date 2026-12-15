// Mischief levels: each adds one modifier and keeps the lower ones (`docs/SPEC.md` §7).
// Level 0 is Normal and changes nothing.

/** The highest level defined. */
export const MAX_MISCHIEF = 5;

/** Percent of extra damage common enemies deal, from level 2. */
export const extraDamage = (level: number) => (level >= 2 ? 10 : 0);

/** From level 3 a fallen cat stays down until a campfire Rest. */
export const revivesAfterFight = (level: number) => level < 3;

/** An elite or boss has 15 % more HP from level 4. */
export const scaleHp = (hp: number, level: number, kind: 'fight' | 'elite' | 'boss') =>
  level >= 4 && kind !== 'fight' ? Math.ceil((hp * 115) / 100) : hp;

/** Percent of max HP a campfire Rest heals; 20 from level 5. */
export const restPercent = (level: number) => (level >= 5 ? 20 : 30);

/** From level 1 the map of each act gets one more elite. */
export const extraElite = (level: number) => level >= 1;
