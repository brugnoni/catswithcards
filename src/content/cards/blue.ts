import { block, card, damage, delay, draw, scry, status } from './card';

export const blue = [
  card('blue.swat', 'basic', 1, 'enemy', [damage(5)], ['damage']),
  card('blue.veil', 'basic', 1, 'ally', [block(6)], ['block']),
  card('blue.stargaze', 'basic', 1, 'none', [draw(1), scry(2)], ['draw'], ['scry']),
  card('blue.hush', 'common', 1, 'enemy', [delay()], ['debuff'], ['delay', 'exhaust']),
  card('blue.eclipse', 'uncommon', 2, 'enemy', [delay(), status('weak', 2)], ['debuff'], ['delay']),
  card('blue.timeStop', 'rare', 2, 'allEnemies', [delay()], ['debuff'], ['delay', 'exhaust']),
];
