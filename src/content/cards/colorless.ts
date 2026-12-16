import type { CardDef } from '../../engine/types';
import { block, damage, discard, draw, heal, recall, scry, status, withUpgrade } from './card';

/** A colorless card; the type follows the effects, like `card()` does for colored ones. */
const plain = (
  id: `colorless.${string}`,
  rarity: CardDef['rarity'],
  cost: number,
  target: CardDef['target'],
  effects: CardDef['effects'],
  tags: CardDef['tags'],
  keywords: CardDef['keywords'] = [],
): CardDef => ({
  id,
  colors: [],
  cost,
  rarity,
  type: effects.some((effect) => effect.op === 'damage') ? 'attack' : 'skill',
  target,
  effects,
  keywords,
  tags,
});

const base: readonly CardDef[] = [
  plain('colorless.yarnBall', 'common', 1, 'enemy', [damage(5)], ['damage']),
  plain('colorless.cardboardBox', 'common', 1, 'ally', [block(5)], ['block']),
  plain('colorless.catnip', 'common', 0, 'none', [draw(2)], ['draw'], ['exhaust']),
  plain(
    'colorless.laserPointer',
    'common',
    1,
    'enemy',
    [status('weak', 1), status('exposed', 1)],
    ['debuff'],
  ),
  plain('colorless.scratchingPost', 'common', 1, 'ally', [block(4)], ['block'], ['retain']),
  plain('colorless.featherToy', 'common', 0, 'enemy', [damage(4)], ['damage'], ['exhaust']),
  plain('colorless.warmBlanket', 'common', 1, 'ally', [heal(5)], ['heal'], ['exhaust']),
  plain(
    'colorless.treat',
    'uncommon',
    0,
    'none',
    [{ op: 'gainEnergy', amount: 1 }],
    ['energy'],
    ['exhaust'],
  ),
  plain('colorless.zoomies', 'common', 1, 'none', [draw(2), discard(1)], ['draw']),
  plain('colorless.hiss', 'uncommon', 1, 'allEnemies', [status('weak', 1)], ['debuff']),
  plain('colorless.bigStretch', 'uncommon', 2, 'allAllies', [block(6)], ['block'], ['exhaust']),
  plain('colorless.ninthLife', 'rare', 2, 'ally', [heal(12)], ['heal'], ['exhaust']),
  plain('colorless.hairball', 'common', 1, 'enemy', [status('poison', 4)], ['debuff'], ['poison']),
  plain('colorless.puffUp', 'common', 1, 'ally', [status('thorns', 3)], ['block']),
  plain('colorless.curiosity', 'common', 0, 'none', [scry(3), draw(1)], ['draw'], ['scry']),
  plain('colorless.swipe', 'common', 1, 'allEnemies', [damage(3)], ['damage']),
  plain(
    'colorless.catCall',
    'uncommon',
    1,
    'ally',
    [block(4), status('taunt', 1)],
    ['block'],
    ['taunt'],
  ),
  plain(
    'colorless.sunbeamNap',
    'uncommon',
    1,
    'allAllies',
    [status('regen', 2)],
    ['heal'],
    ['regen', 'exhaust'],
  ),
  plain('colorless.secondWind', 'uncommon', 1, 'none', [recall(1)], ['draw'], ['exhaust']),
  plain(
    'colorless.pounce',
    'rare',
    2,
    'enemy',
    [damage(14), status('exposed', 2)],
    ['damage', 'debuff'],
  ),
];

export const colorless = base.map(withUpgrade);
