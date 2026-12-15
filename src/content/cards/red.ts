import { block, card, damage, discard, draw, heal, selfDamage, status } from './card';

export const red = [
  card('red.scratch', 'basic', 1, 'enemy', [damage(6)], ['damage']),
  card('red.dodge', 'basic', 1, 'ally', [block(5)], ['block']),
  card('red.emberSwipe', 'basic', 1, 'enemy', [damage(9), selfDamage(2)], ['damage'], ['overheat']),
  card('red.wildfire', 'common', 1, 'allEnemies', [damage(5)], ['damage']),
  card('red.scorch', 'common', 1, 'enemy', [damage(3), status('scorch', 5)], ['damage', 'debuff']),
  card('red.thornCoat', 'common', 1, 'enemy', [block(5), damage(3)], ['block', 'damage']),
  card('red.restless', 'common', 0, 'none', [discard(1), draw(2)], ['draw']),
  card('red.cauterize', 'uncommon', 1, 'ally', [heal(8), discard(1)], ['heal'], ['overheat']),
];
