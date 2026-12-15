import type { EnemyDef } from '../../engine/types';

export const act1Enemies: readonly EnemyDef[] = [
  {
    id: 'beetle',
    hp: { min: 22, max: 26 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 6 },
        { type: 'attack', amount: 7 },
      ],
    },
  },
  {
    id: 'crow',
    hp: { min: 18, max: 22 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 3, intent: { type: 'attack', amount: 6 } },
        { weight: 1, intent: { type: 'debuff', status: 'weak', amount: 1 } },
        { weight: 1, intent: { type: 'addCurse', cardId: 'curse.hairball' } },
      ],
    },
  },
  {
    id: 'rat',
    hp: { min: 12, max: 16 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 4 },
        { type: 'attack', amount: 4 },
        { type: 'buffSelf', amount: 2 },
      ],
    },
  },
];
