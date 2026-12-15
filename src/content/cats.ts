import type { CatDef } from '../engine/types';

/** Blue and Black name cards that arrive with their pools; until then they cannot be picked. */
export const cats: readonly CatDef[] = [
  {
    color: 'white',
    baseHp: 36,
    basicAttack: 'white.paw',
    basicBlock: 'white.guard',
    signature: 'white.standGuard',
  },
  {
    color: 'blue',
    baseHp: 26,
    basicAttack: 'blue.paw',
    basicBlock: 'blue.ward',
    signature: 'blue.moonlight',
  },
  {
    color: 'black',
    baseHp: 28,
    basicAttack: 'black.stab',
    basicBlock: 'black.cloak',
    signature: 'black.venomFang',
  },
  {
    color: 'red',
    baseHp: 38,
    basicAttack: 'red.scratch',
    basicBlock: 'red.dodge',
    signature: 'red.emberSwipe',
  },
  {
    color: 'green',
    baseHp: 32,
    basicAttack: 'green.claw',
    basicBlock: 'green.bark',
    signature: 'green.sprout',
  },
];
