import type { CardDef, Color, Effect } from '../../engine/types';
import { block, damage, delay, moonBurst, scry, status, withUpgrade } from './card';

/** A two-color card (docs/SPEC.md §3): the first color owns it. */
function multi(
  id: `multi.${string}`,
  colors: readonly [Color, Color],
  cost: number,
  target: CardDef['target'],
  effects: readonly Effect[],
  tags: CardDef['tags'],
  keywords: CardDef['keywords'] = [],
): CardDef {
  const type = effects.some((e) => e.op === 'damage' || e.op === 'moonBurst') ? 'attack' : 'skill';
  return withUpgrade({
    id,
    colors,
    rarity: 'uncommon',
    cost,
    type,
    target,
    effects,
    tags,
    keywords,
  });
}

export const multicolor = [
  multi('multi.crusade', ['white', 'red'], 2, 'enemy', [damage(12), block(6)], ['damage', 'block']),
  multi(
    'multi.sacredGrove',
    ['white', 'green'],
    2,
    'allAllies',
    [block(5), status('regen', 2)],
    ['block', 'heal'],
    ['rally', 'regen'],
  ),
  multi(
    'multi.firebloom',
    ['red', 'green'],
    1,
    'allEnemies',
    [damage(5), status('scorch', 3)],
    ['damage', 'debuff'],
  ),
  multi(
    'multi.moonlitWard',
    ['white', 'blue'],
    1,
    'allAllies',
    [block(4), scry(2)],
    ['block'],
    ['rally', 'scry'],
  ),
  multi(
    'multi.penance',
    ['white', 'black'],
    1,
    'enemy',
    [status('exposed', 2), status('poison', 4)],
    ['debuff'],
    ['poison'],
  ),
  multi(
    'multi.nightmare',
    ['blue', 'black'],
    1,
    'enemy',
    [delay(), status('poison', 4)],
    ['debuff'],
    ['delay', 'poison', 'exhaust'],
  ),
  multi('multi.stormSurge', ['blue', 'red'], 1, 'allEnemies', [moonBurst(2)], ['damage']),
  multi(
    'multi.tidepool',
    ['blue', 'green'],
    1,
    'ally',
    [status('regen', 5), scry(2)],
    ['heal'],
    ['regen', 'scry'],
  ),
  multi(
    'multi.hellfire',
    ['black', 'red'],
    2,
    'allEnemies',
    [damage(6), status('poison', 2)],
    ['damage', 'debuff'],
    ['poison'],
  ),
  multi(
    'multi.carrion',
    ['black', 'green'],
    1,
    'enemy',
    [damage(8), status('poison', 5)],
    ['damage', 'debuff'],
    ['poison'],
  ),
];
