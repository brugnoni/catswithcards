import type { EnemyDef } from '../../engine/types';

/** The Rooftops *(tune)*: tuned with the balance report (`docs/BALANCE_REPORT.md`). */
export const act2Enemies: readonly EnemyDef[] = [
  {
    id: 'gull',
    hp: { min: 21, max: 25 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 5 },
        { type: 'attack', amount: 7 },
        { type: 'attackAll', amount: 3 },
      ],
    },
  },
  {
    id: 'magpie',
    hp: { min: 18, max: 21 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 3, intent: { type: 'attack', amount: 5 } },
        { weight: 1, intent: { type: 'debuff', status: 'exposed', amount: 1 } },
        { weight: 1, intent: { type: 'addCurse', cardId: 'curse.hairball' } },
      ],
    },
  },
  {
    id: 'alleyCat',
    hp: { min: 13, max: 17 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 4 },
        { type: 'attack', amount: 4 },
        { type: 'buffSelf', amount: 2 },
      ],
    },
  },
  {
    id: 'pigeonFlock',
    hp: { min: 18, max: 21 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attack', amount: 6 } },
        { weight: 1, intent: { type: 'block', amount: 5 } },
        { weight: 1, intent: { type: 'attackAll', amount: 3 } },
      ],
    },
  },
  {
    id: 'tomcat',
    hp: { min: 20, max: 23 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 6 },
        { type: 'debuff', status: 'weak', amount: 2 },
        { type: 'attack', amount: 5 },
      ],
    },
  },
  {
    id: 'squirrel',
    hp: { min: 14, max: 18 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 7 },
        { type: 'debuff', status: 'exposed', amount: 1 },
        { type: 'attack', amount: 5 },
      ],
    },
  },
  {
    id: 'tabbyEnforcer',
    hp: { min: 51, max: 57 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 9 },
        { type: 'addCurse', cardId: 'curse.hairball' },
        { type: 'attackAll', amount: 5 },
        { type: 'block', amount: 9 },
      ],
    },
  },
  {
    id: 'weathervane',
    hp: { min: 47, max: 53 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 11 },
        { type: 'attack', amount: 11 },
        { type: 'buffSelf', amount: 2 },
        { type: 'attack', amount: 8 },
      ],
    },
  },
  {
    id: 'gutterCrow',
    hp: { min: 55, max: 60 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attackAll', amount: 6 } },
        { weight: 1, intent: { type: 'debuff', status: 'weak', amount: 2 } },
        { weight: 1, intent: { type: 'attack', amount: 12 } },
      ],
    },
  },
  {
    id: 'crowKing',
    hp: { min: 107, max: 117 },
    pattern: {
      kind: 'threshold',
      belowHpPercent: 50,
      above: {
        kind: 'sequence',
        intents: [
          { type: 'buffSelf', amount: 2 },
          { type: 'attack', amount: 11 },
          { type: 'attackAll', amount: 6 },
          { type: 'block', amount: 9 },
        ],
      },
      below: {
        kind: 'sequence',
        intents: [
          { type: 'attackAll', amount: 9 },
          { type: 'attack', amount: 14 },
          { type: 'buffSelf', amount: 2 },
        ],
      },
    },
  },
  {
    id: 'alleyKing',
    hp: { min: 98, max: 107 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 13 },
        { type: 'debuff', status: 'exposed', amount: 2 },
        { type: 'attackAll', amount: 7 },
        { type: 'block', amount: 11 },
        { type: 'buffSelf', amount: 2 },
      ],
    },
  },
];
