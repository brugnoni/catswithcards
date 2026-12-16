// The cosmetics of `docs/SPEC.md` §8. They change looks only, never a rule.

import { COLORS, type Color } from '../engine/types';

export type CosmeticSlot = 'hat' | 'collar' | 'back';

export interface CosmeticDef {
  id: string;
  slot: CosmeticSlot;
  /** The achievement that unlocks it. */
  achievement: string;
  /** Hats only: the one cat it fits. */
  color?: Color;
}

export const COSMETICS: readonly CosmeticDef[] = [
  ...COLORS.map((color): CosmeticDef => ({
    id: `${color}Hat`,
    slot: 'hat',
    achievement: `${color}Champion`,
    color,
  })),
  { id: 'litterBack', slot: 'back', achievement: 'fullLitter' },
  { id: 'rainbowBack', slot: 'back', achievement: 'rainbow' },
  { id: 'mischiefBack', slot: 'back', achievement: 'troublemaker' },
  { id: 'goldenCollar', slot: 'collar', achievement: 'agentOfChaos' },
];
