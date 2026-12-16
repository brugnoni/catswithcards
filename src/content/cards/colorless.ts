import type { CardDef } from '../../engine/types';
import { block, damage, discard, draw, heal, status, withUpgrade } from './card';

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
  plain('colorless.tailWhip', 'common', 1, 'allEnemies', [damage(4)], ['damage']),
  plain('colorless.pounce', 'common', 2, 'enemy', [damage(11)], ['damage']),
  plain('colorless.warmLap', 'common', 1, 'ally', [status('regen', 3)], ['heal'], ['regen']),
  plain('colorless.oldTuna', 'uncommon', 1, 'enemy', [status('poison', 5)], ['debuff'], ['poison']),
  plain(
    'colorless.spikedCollar',
    'uncommon',
    1,
    'ally',
    [block(3), status('thorns', 2)],
    ['block'],
  ),
  plain('colorless.huddle', 'uncommon', 2, 'allAllies', [block(3), heal(3)], ['block', 'heal']),
  plain(
    'colorless.stalk',
    'uncommon',
    0,
    'enemy',
    [damage(2), status('exposed', 1)],
    ['damage', 'debuff'],
  ),
  plain(
    'colorless.knockItOff',
    'rare',
    2,
    'allEnemies',
    [damage(9), status('exposed', 1)],
    ['damage', 'debuff'],
    ['exhaust'],
  ),
];

export const colorless = base.map(withUpgrade);
