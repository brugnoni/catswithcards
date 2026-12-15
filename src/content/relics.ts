import type { RelicDef } from '../engine/types';

export const relics: readonly RelicDef[] = [
  {
    id: 'woolBlanket',
    rarity: 'common',
    source: 'elite',
    trigger: 'startOfFight',
    effects: [{ op: 'block', amount: 6 }],
  },
  {
    id: 'fishBowl',
    rarity: 'uncommon',
    source: 'vendor',
    trigger: 'afterFightWon',
    effects: [{ op: 'heal', amount: 6 }],
  },
  {
    id: 'silverBell',
    rarity: 'common',
    source: 'vendor',
    trigger: 'passive',
    effects: [{ op: 'removalDiscount', amount: 25 }],
  },
];
