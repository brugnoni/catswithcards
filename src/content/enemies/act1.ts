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
  {
    id: 'snail',
    hp: { min: 20, max: 24 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 8 },
        { type: 'debuff', status: 'weak', amount: 1 },
        { type: 'attack', amount: 6 },
      ],
    },
  },
  {
    id: 'wasp',
    hp: { min: 14, max: 18 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 8 },
        { type: 'debuff', status: 'exposed', amount: 1 },
        { type: 'attack', amount: 5 },
      ],
    },
  },
  {
    id: 'pigeon',
    hp: { min: 18, max: 22 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attack', amount: 7 } },
        { weight: 1, intent: { type: 'block', amount: 5 } },
        { weight: 1, intent: { type: 'attackAll', amount: 3 } },
      ],
    },
  },
  {
    id: 'raccoon',
    hp: { min: 52, max: 58 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 10 },
        { type: 'addCurse', cardId: 'curse.hairball' },
        { type: 'attackAll', amount: 6 },
        { type: 'block', amount: 10 },
      ],
    },
  },
  {
    id: 'hedgehog',
    hp: { min: 48, max: 54 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 12 },
        { type: 'attack', amount: 12 },
        { type: 'buffSelf', amount: 2 },
        { type: 'attack', amount: 9 },
      ],
    },
  },
  {
    id: 'gardenHose',
    hp: { min: 56, max: 62 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attackAll', amount: 7 } },
        { weight: 1, intent: { type: 'debuff', status: 'weak', amount: 2 } },
        { weight: 1, intent: { type: 'attack', amount: 13 } },
      ],
    },
  },
  {
    id: 'lawnmower',
    hp: { min: 110, max: 120 },
    pattern: {
      kind: 'threshold',
      belowHpPercent: 50,
      above: {
        kind: 'sequence',
        intents: [
          { type: 'buffSelf', amount: 2 },
          { type: 'attack', amount: 12 },
          { type: 'attackAll', amount: 7 },
          { type: 'block', amount: 10 },
        ],
      },
      below: {
        kind: 'sequence',
        intents: [
          { type: 'attackAll', amount: 10 },
          { type: 'attack', amount: 16 },
          { type: 'buffSelf', amount: 3 },
        ],
      },
    },
  },
  {
    id: 'strayDog',
    hp: { min: 100, max: 110 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 14 },
        { type: 'debuff', status: 'exposed', amount: 2 },
        { type: 'attackAll', amount: 8 },
        { type: 'block', amount: 12 },
        { type: 'buffSelf', amount: 3 },
      ],
    },
  },
];
