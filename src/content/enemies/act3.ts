import type { EnemyDef } from '../../engine/types';

/** The Old House *(tune)*: tuned with the balance report (`docs/BALANCE_REPORT.md`). */
export const act3Enemies: readonly EnemyDef[] = [
  {
    id: 'mouse',
    hp: { min: 25, max: 30 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 7 },
        { type: 'attack', amount: 10 },
        { type: 'attackAll', amount: 5 },
      ],
    },
  },
  {
    id: 'spider',
    hp: { min: 23, max: 28 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 3, intent: { type: 'attack', amount: 9 } },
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
        { type: 'attack', amount: 6 },
        { type: 'attack', amount: 6 },
        { type: 'buffSelf', amount: 2 },
      ],
    },
  },
  {
    id: 'moth',
    hp: { min: 23, max: 28 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attack', amount: 10 } },
        { weight: 1, intent: { type: 'block', amount: 6 } },
        { weight: 1, intent: { type: 'attackAll', amount: 5 } },
      ],
    },
  },
  {
    id: 'parrot',
    hp: { min: 25, max: 30 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 8 },
        { type: 'debuff', status: 'exposed', amount: 2 },
        { type: 'attack', amount: 9 },
      ],
    },
  },
  {
    id: 'silverfish',
    hp: { min: 18, max: 23 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 12 },
        { type: 'debuff', status: 'exposed', amount: 1 },
        { type: 'attack', amount: 7 },
      ],
    },
  },
  {
    id: 'mousetrap',
    hp: { min: 67, max: 74 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 15 },
        { type: 'addCurse', cardId: 'curse.hairball' },
        { type: 'attackAll', amount: 9 },
        { type: 'block', amount: 12 },
      ],
    },
  },
  {
    id: 'broom',
    hp: { min: 61, max: 69 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 14 },
        { type: 'attack', amount: 17 },
        { type: 'buffSelf', amount: 2 },
        { type: 'attack', amount: 13 },
      ],
    },
  },
  {
    id: 'toaster',
    hp: { min: 72, max: 79 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attackAll', amount: 10 } },
        { weight: 1, intent: { type: 'debuff', status: 'weak', amount: 3 } },
        { weight: 1, intent: { type: 'attack', amount: 20 } },
      ],
    },
  },
  {
    id: 'vacuumCleaner',
    hp: { min: 118, max: 129 },
    pattern: {
      kind: 'threshold',
      belowHpPercent: 50,
      above: {
        kind: 'sequence',
        intents: [
          { type: 'buffSelf', amount: 1 },
          { type: 'attack', amount: 17 },
          { type: 'attackAll', amount: 7 },
          { type: 'block', amount: 12 },
        ],
      },
      below: {
        kind: 'sequence',
        intents: [
          { type: 'attackAll', amount: 10 },
          { type: 'attack', amount: 20 },
          { type: 'buffSelf', amount: 2 },
        ],
      },
    },
  },
  {
    id: 'houseDog',
    hp: { min: 127, max: 140 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 21 },
        { type: 'debuff', status: 'exposed', amount: 2 },
        { type: 'attackAll', amount: 12 },
        { type: 'block', amount: 14 },
        { type: 'buffSelf', amount: 4 },
      ],
    },
  },
];
