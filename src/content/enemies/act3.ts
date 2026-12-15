import type { EnemyDef } from '../../engine/types';

/** The Old House: about twice act 1's HP and damage *(tune)*. */
export const act3Enemies: readonly EnemyDef[] = [
  {
    id: 'mouse',
    hp: { min: 40, max: 48 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 12 },
        { type: 'attack', amount: 14 },
        { type: 'attackAll', amount: 7 },
      ],
    },
  },
  {
    id: 'spider',
    hp: { min: 36, max: 44 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 3, intent: { type: 'attack', amount: 12 } },
        { weight: 1, intent: { type: 'debuff', status: 'weak', amount: 2 } },
        { weight: 1, intent: { type: 'addCurse', cardId: 'curse.hairball' } },
      ],
    },
  },
  {
    id: 'cockroach',
    hp: { min: 24, max: 32 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 8 },
        { type: 'attack', amount: 8 },
        { type: 'buffSelf', amount: 4 },
      ],
    },
  },
  {
    id: 'moth',
    hp: { min: 36, max: 44 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attack', amount: 14 } },
        { weight: 1, intent: { type: 'block', amount: 10 } },
        { weight: 1, intent: { type: 'attackAll', amount: 6 } },
      ],
    },
  },
  {
    id: 'parrot',
    hp: { min: 40, max: 48 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 14 },
        { type: 'debuff', status: 'exposed', amount: 2 },
        { type: 'attack', amount: 12 },
      ],
    },
  },
  {
    id: 'silverfish',
    hp: { min: 28, max: 36 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 16 },
        { type: 'debuff', status: 'exposed', amount: 1 },
        { type: 'attack', amount: 10 },
      ],
    },
  },
  {
    id: 'mousetrap',
    hp: { min: 104, max: 116 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 20 },
        { type: 'addCurse', cardId: 'curse.hairball' },
        { type: 'attackAll', amount: 12 },
        { type: 'block', amount: 20 },
      ],
    },
  },
  {
    id: 'broom',
    hp: { min: 96, max: 108 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 24 },
        { type: 'attack', amount: 24 },
        { type: 'buffSelf', amount: 4 },
        { type: 'attack', amount: 18 },
      ],
    },
  },
  {
    id: 'toaster',
    hp: { min: 112, max: 124 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attackAll', amount: 14 } },
        { weight: 1, intent: { type: 'debuff', status: 'weak', amount: 3 } },
        { weight: 1, intent: { type: 'attack', amount: 26 } },
      ],
    },
  },
  {
    id: 'vacuumCleaner',
    hp: { min: 220, max: 240 },
    pattern: {
      kind: 'threshold',
      belowHpPercent: 50,
      above: {
        kind: 'sequence',
        intents: [
          { type: 'buffSelf', amount: 4 },
          { type: 'attack', amount: 24 },
          { type: 'attackAll', amount: 14 },
          { type: 'block', amount: 20 },
        ],
      },
      below: {
        kind: 'sequence',
        intents: [
          { type: 'attackAll', amount: 20 },
          { type: 'attack', amount: 32 },
          { type: 'buffSelf', amount: 6 },
        ],
      },
    },
  },
  {
    id: 'houseDog',
    hp: { min: 200, max: 220 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 28 },
        { type: 'debuff', status: 'exposed', amount: 2 },
        { type: 'attackAll', amount: 16 },
        { type: 'block', amount: 24 },
        { type: 'buffSelf', amount: 6 },
      ],
    },
  },
];
