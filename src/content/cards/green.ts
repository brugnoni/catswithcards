import { block, card, damage, draw, status } from './card';

export const green = [
  card('green.claw', 'basic', 1, 'enemy', [damage(5)], ['damage']),
  card('green.bark', 'basic', 1, 'ally', [block(5)], ['block']),
  card('green.sprout', 'basic', 1, 'none', [status('grow', 1), block(3)], ['block'], ['grow']),
  card('green.nap', 'common', 1, 'ally', [status('regen', 4)], ['heal'], ['regen']),
  card(
    'green.entangle',
    'common',
    1,
    'enemy',
    [damage(3), status('weak', 2)],
    ['damage', 'debuff'],
  ),
  card('green.forage', 'common', 1, 'none', [draw(2)], ['draw']),
  card('green.thicket', 'uncommon', 2, 'ally', [block(11)], ['block']),
  card(
    'green.pounce',
    'uncommon',
    2,
    'enemy',
    [damage(10), status('grow', 1)],
    ['damage'],
    ['grow'],
  ),
];
