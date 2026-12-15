import type { CardDef, Color, Effect } from '../../engine/types';
import { block, damage, status, withUpgrade } from './card';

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
  const type = effects.some((effect) => effect.op === 'damage') ? 'attack' : 'skill';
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
];
