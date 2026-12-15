import { block, card, damage, draw, heal, status } from './card';

export const white = [
  card('white.paw', 'basic', 1, 'enemy', [damage(5)], ['damage']),
  card('white.guard', 'basic', 1, 'ally', [block(5)], ['block']),
  card(
    'white.standGuard',
    'basic',
    1,
    'none',
    [block(6), status('taunt', 1)],
    ['block'],
    ['taunt'],
  ),
  card('white.purr', 'common', 1, 'ally', [heal(6)], ['heal']),
  card('white.condemn', 'common', 1, 'enemy', [status('exposed', 2)], ['debuff']),
  card('white.keepWatch', 'common', 1, 'ally', [block(3), draw(1)], ['block', 'draw']),
  card('white.rally', 'uncommon', 2, 'allAllies', [block(5)], ['block'], ['rally']),
  card('white.groom', 'uncommon', 2, 'allAllies', [heal(4)], ['heal'], ['exhaust']),
  card('white.tailSwat', 'common', 0, 'enemy', [damage(3)], ['damage']),
  card('white.shieldBash', 'common', 1, 'enemy', [block(4), damage(4)], ['block', 'damage']),
  card('white.vigil', 'uncommon', 1, 'ally', [heal(3), block(4)], ['heal', 'block']),
  card('white.bulwark', 'uncommon', 2, 'ally', [block(12)], ['block']),
  card('white.nineShields', 'rare', 2, 'allAllies', [block(9)], ['block'], ['rally']),
  card(
    'white.judgement',
    'rare',
    2,
    'enemy',
    [damage(10), status('exposed', 2)],
    ['damage', 'debuff'],
  ),
];
