import type { CardDef } from '../../engine/types';
import { block, damage, withUpgrade } from './card';

const base: readonly CardDef[] = [
  {
    id: 'colorless.yarnBall',
    colors: [],
    cost: 1,
    rarity: 'common',
    type: 'attack',
    target: 'enemy',
    effects: [damage(5)],
    keywords: [],
    tags: ['damage'],
  },
  {
    id: 'colorless.cardboardBox',
    colors: [],
    cost: 1,
    rarity: 'common',
    type: 'skill',
    target: 'ally',
    effects: [block(5)],
    keywords: [],
    tags: ['block'],
  },
];

export const colorless = base.map(withUpgrade);
