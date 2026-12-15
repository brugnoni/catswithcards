import type { EnemyDef } from '../../engine/types';

/** The Old House *(tune)*: tuned with the balance report (`docs/BALANCE_REPORT.md`). */
export const act3Enemies: readonly EnemyDef[] = [
  {
    id: 'mouse',
    hp: { min: 26, max: 31 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 7 },
        { type: 'attack', amount: 8 },
        { type: 'attackAll', amount: 4 },
      ],
    },
  },
  {
    id: 'spider',
    hp: { min: 23, max: 29 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 3, intent: { type: 'attack', amount: 7 } },
        { weight: 1, intent: { type: 'debuff', status: 'weak', amount: 2 } },
        { weight: 1, intent: { type: 'addCurse', cardId: 'curse.hairball' } },
      ],
    },
  },
  {
    id: 'cockroach',
    hp: { min: 16, max: 21 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 5 },
        { type: 'attack', amount: 5 },
        { type: 'buffSelf', amount: 2 },
      ],
    },
  },
  {
    id: 'moth',
    hp: { min: 23, max: 29 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attack', amount: 8 } },
        { weight: 1, intent: { type: 'block', amount: 6 } },
        { weight: 1, intent: { type: 'attackAll', amount: 4 } },
      ],
    },
  },
  {
    id: 'parrot',
    hp: { min: 26, max: 31 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 8 },
        { type: 'debuff', status: 'exposed', amount: 2 },
        { type: 'attack', amount: 7 },
      ],
    },
  },
  {
    id: 'silverfish',
    hp: { min: 18, max: 23 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 10 },
        { type: 'debuff', status: 'exposed', amount: 1 },
        { type: 'attack', amount: 6 },
      ],
    },
  },
  {
    id: 'mousetrap',
    hp: { min: 68, max: 75 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 12 },
        { type: 'addCurse', cardId: 'curse.hairball' },
        { type: 'attackAll', amount: 7 },
        { type: 'block', amount: 12 },
      ],
    },
  },
  {
    id: 'broom',
    hp: { min: 62, max: 70 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 14 },
        { type: 'attack', amount: 14 },
        { type: 'buffSelf', amount: 2 },
        { type: 'attack', amount: 11 },
      ],
    },
  },
  {
    id: 'toaster',
    hp: { min: 73, max: 81 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attackAll', amount: 8 } },
        { weight: 1, intent: { type: 'debuff', status: 'weak', amount: 3 } },
        { weight: 1, intent: { type: 'attack', amount: 16 } },
      ],
    },
  },
  {
    id: 'vacuumCleaner',
    hp: { min: 120, max: 132 },
    pattern: {
      kind: 'threshold',
      belowHpPercent: 50,
      above: {
        kind: 'sequence',
        intents: [
          { type: 'buffSelf', amount: 1 },
          { type: 'attack', amount: 14 },
          { type: 'attackAll', amount: 6 },
          { type: 'block', amount: 12 },
        ],
      },
      below: {
        kind: 'sequence',
        intents: [
          { type: 'attackAll', amount: 8 },
          { type: 'attack', amount: 16 },
          { type: 'buffSelf', amount: 2 },
        ],
      },
    },
  },
  {
    id: 'houseDog',
    hp: { min: 130, max: 143 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 17 },
        { type: 'debuff', status: 'exposed', amount: 2 },
        { type: 'attackAll', amount: 10 },
        { type: 'block', amount: 14 },
        { type: 'buffSelf', amount: 4 },
      ],
    },
  },
];
