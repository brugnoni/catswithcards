import { block, card, damage, status } from './card';

export const black = [
  card('black.stab', 'basic', 1, 'enemy', [damage(6)], ['damage']),
  card('black.cloak', 'basic', 1, 'ally', [block(5)], ['block']),
  card(
    'black.venomFang',
    'basic',
    1,
    'enemy',
    [damage(3), status('poison', 3)],
    ['damage', 'debuff'],
    ['poison'],
  ),
];
