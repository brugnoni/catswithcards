import type { EnemyDef } from '../../engine/types';

/** The Rooftops *(tune)*: tuned with the balance report (`docs/BALANCE_REPORT.md`). */
export const act2Enemies: readonly EnemyDef[] = [
  {
    id: 'gull',
    hp: { min: 22, max: 26 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 5 },
        { type: 'attack', amount: 9 },
        { type: 'attackAll', amount: 4 },
      ],
    },
  },
  {
    id: 'magpie',
    hp: { min: 19, max: 22 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 3, intent: { type: 'attack', amount: 6 } },
        { weight: 1, intent: { type: 'debuff', status: 'exposed', amount: 1 } },
        { weight: 1, intent: { type: 'addCurse', cardId: 'curse.hairball' } },
      ],
    },
  },
  {
    id: 'alleyCat',
    hp: { min: 14, max: 18 },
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
    id: 'pigeonFlock',
    hp: { min: 19, max: 22 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attack', amount: 8 } },
        { weight: 1, intent: { type: 'block', amount: 5 } },
        { weight: 1, intent: { type: 'attackAll', amount: 4 } },
      ],
    },
  },
  {
    id: 'tomcat',
    hp: { min: 21, max: 24 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 6 },
        { type: 'debuff', status: 'weak', amount: 2 },
        { type: 'attack', amount: 6 },
      ],
    },
  },
  {
    id: 'squirrel',
    hp: { min: 15, max: 19 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 9 },
        { type: 'debuff', status: 'exposed', amount: 1 },
        { type: 'attack', amount: 6 },
      ],
    },
  },
  {
    id: 'tabbyEnforcer',
    hp: { min: 54, max: 60 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 11 },
        { type: 'addCurse', cardId: 'curse.hairball' },
        { type: 'attackAll', amount: 6 },
        { type: 'block', amount: 9 },
      ],
    },
  },
  {
    id: 'weathervane',
    hp: { min: 50, max: 56 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 11 },
        { type: 'attack', amount: 14 },
        { type: 'buffSelf', amount: 2 },
        { type: 'attack', amount: 10 },
      ],
    },
  },
  {
    id: 'gutterCrow',
    hp: { min: 58, max: 63 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attackAll', amount: 8 } },
        { weight: 1, intent: { type: 'debuff', status: 'weak', amount: 2 } },
        { weight: 1, intent: { type: 'attack', amount: 15 } },
      ],
    },
  },
  {
    id: 'crowKing',
    hp: { min: 113, max: 123 },
    pattern: {
      kind: 'threshold',
      belowHpPercent: 50,
      above: {
        kind: 'sequence',
        intents: [
          { type: 'buffSelf', amount: 2 },
          { type: 'attack', amount: 14 },
          { type: 'attackAll', amount: 8 },
          { type: 'block', amount: 9 },
        ],
      },
      below: {
        kind: 'sequence',
        intents: [
          { type: 'attackAll', amount: 11 },
          { type: 'attack', amount: 18 },
          { type: 'buffSelf', amount: 2 },
        ],
      },
    },
  },
  {
    id: 'alleyKing',
    hp: { min: 103, max: 113 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 17 },
        { type: 'debuff', status: 'exposed', amount: 2 },
        { type: 'attackAll', amount: 9 },
        { type: 'block', amount: 11 },
        { type: 'buffSelf', amount: 2 },
      ],
    },
  },
];
