import type { CatDef } from '../engine/types';

/** Black names cards that arrive with its pool; until then it cannot be picked. */
export const cats: readonly CatDef[] = [
  {
    color: 'white',
    baseHp: 34,
    basicAttack: 'white.paw',
    basicBlock: 'white.guard',
    signature: 'white.standGuard',
  },
  {
    color: 'blue',
    baseHp: 34,
    basicAttack: 'blue.swat',
    basicBlock: 'blue.veil',
    signature: 'blue.stargaze',
  },
  {
    color: 'black',
    baseHp: 34,
    basicAttack: 'black.stab',
    basicBlock: 'black.cloak',
    signature: 'black.venomFang',
  },
  {
    color: 'red',
    baseHp: 39,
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
