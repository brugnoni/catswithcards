import type { EnemyDef } from '../../engine/types';

/** The Rooftops: about 1.5 times act 1's HP and damage *(tune)*. */
export const act2Enemies: readonly EnemyDef[] = [
  {
    id: 'gull',
    hp: { min: 32, max: 38 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 9 },
        { type: 'attack', amount: 11 },
        { type: 'attackAll', amount: 5 },
      ],
    },
  },
  {
    id: 'magpie',
    hp: { min: 27, max: 33 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 3, intent: { type: 'attack', amount: 9 } },
        { weight: 1, intent: { type: 'debuff', status: 'exposed', amount: 1 } },
        { weight: 1, intent: { type: 'addCurse', cardId: 'curse.hairball' } },
      ],
    },
  },
  {
    id: 'alleyCat',
    hp: { min: 20, max: 26 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 6 },
        { type: 'attack', amount: 6 },
        { type: 'buffSelf', amount: 3 },
      ],
    },
  },
  {
    id: 'pigeonFlock',
    hp: { min: 27, max: 33 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attack', amount: 10 } },
        { weight: 1, intent: { type: 'block', amount: 8 } },
        { weight: 1, intent: { type: 'attackAll', amount: 5 } },
      ],
    },
  },
  {
    id: 'tomcat',
    hp: { min: 30, max: 36 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 10 },
        { type: 'debuff', status: 'weak', amount: 2 },
        { type: 'attack', amount: 9 },
      ],
    },
  },
  {
    id: 'squirrel',
    hp: { min: 21, max: 27 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 12 },
        { type: 'debuff', status: 'exposed', amount: 1 },
        { type: 'attack', amount: 8 },
      ],
    },
  },
  {
    id: 'tabbyEnforcer',
    hp: { min: 78, max: 87 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 15 },
        { type: 'addCurse', cardId: 'curse.hairball' },
        { type: 'attackAll', amount: 9 },
        { type: 'block', amount: 15 },
      ],
    },
  },
  {
    id: 'weathervane',
    hp: { min: 72, max: 81 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 18 },
        { type: 'attack', amount: 18 },
        { type: 'buffSelf', amount: 3 },
        { type: 'attack', amount: 14 },
      ],
    },
  },
  {
    id: 'gutterCrow',
    hp: { min: 84, max: 93 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attackAll', amount: 10 } },
        { weight: 1, intent: { type: 'debuff', status: 'weak', amount: 2 } },
        { weight: 1, intent: { type: 'attack', amount: 20 } },
      ],
    },
  },
  {
    id: 'crowKing',
    hp: { min: 165, max: 180 },
    pattern: {
      kind: 'threshold',
      belowHpPercent: 50,
      above: {
        kind: 'sequence',
        intents: [
          { type: 'buffSelf', amount: 3 },
          { type: 'attack', amount: 18 },
          { type: 'attackAll', amount: 10 },
          { type: 'block', amount: 15 },
        ],
      },
      below: {
        kind: 'sequence',
        intents: [
          { type: 'attackAll', amount: 15 },
          { type: 'attack', amount: 24 },
          { type: 'buffSelf', amount: 4 },
        ],
      },
    },
  },
  {
    id: 'alleyKing',
    hp: { min: 150, max: 165 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 21 },
        { type: 'debuff', status: 'exposed', amount: 2 },
        { type: 'attackAll', amount: 12 },
        { type: 'block', amount: 18 },
        { type: 'buffSelf', amount: 4 },
      ],
    },
  },
];
