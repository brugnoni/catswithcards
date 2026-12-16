import type { EnemyDef } from '../../engine/types';

export const act1Enemies: readonly EnemyDef[] = [
  {
    id: 'beetle',
    hp: { min: 23, max: 27 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 6 },
        { type: 'attack', amount: 8 },
      ],
    },
  },
  {
    id: 'crow',
    hp: { min: 19, max: 23 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 3, intent: { type: 'attack', amount: 7 } },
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
        { type: 'attack', amount: 5 },
        { type: 'attack', amount: 5 },
        { type: 'buffSelf', amount: 2 },
      ],
    },
  },
  {
    id: 'snail',
    hp: { min: 21, max: 25 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 8 },
        { type: 'debuff', status: 'weak', amount: 1 },
        { type: 'attack', amount: 7 },
      ],
    },
  },
  {
    id: 'wasp',
    hp: { min: 14, max: 19 },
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
    id: 'pigeon',
    hp: { min: 19, max: 23 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attack', amount: 8 } },
        { weight: 1, intent: { type: 'block', amount: 5 } },
        { weight: 1, intent: { type: 'attackAll', amount: 2 } },
      ],
    },
  },
  {
    id: 'raccoon',
    hp: { min: 54, max: 60 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 11 },
        { type: 'addCurse', cardId: 'curse.hairball' },
        { type: 'attackAll', amount: 5 },
        { type: 'block', amount: 10 },
      ],
    },
  },
  {
    id: 'hedgehog',
    hp: { min: 49, max: 56 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'block', amount: 12 },
        { type: 'attack', amount: 14 },
        { type: 'buffSelf', amount: 2 },
        { type: 'attack', amount: 10 },
      ],
    },
  },
  {
    id: 'gardenHose',
    hp: { min: 58, max: 64 },
    pattern: {
      kind: 'weighted',
      choices: [
        { weight: 2, intent: { type: 'attackAll', amount: 6 } },
        { weight: 1, intent: { type: 'debuff', status: 'weak', amount: 2 } },
        { weight: 1, intent: { type: 'attack', amount: 15 } },
      ],
    },
  },
  {
    id: 'lawnmower',
    hp: { min: 103, max: 113 },
    pattern: {
      kind: 'threshold',
      belowHpPercent: 50,
      above: {
        kind: 'sequence',
        intents: [
          { type: 'buffSelf', amount: 1 },
          { type: 'attack', amount: 20 },
          { type: 'attackAll', amount: 5 },
          { type: 'block', amount: 10 },
        ],
      },
      below: {
        kind: 'sequence',
        intents: [
          { type: 'attackAll', amount: 6 },
          { type: 'attack', amount: 23 },
          { type: 'buffSelf', amount: 2 },
        ],
      },
    },
  },
  {
    id: 'strayDog',
    hp: { min: 98, max: 108 },
    pattern: {
      kind: 'sequence',
      intents: [
        { type: 'attack', amount: 21 },
        { type: 'debuff', status: 'exposed', amount: 2 },
        { type: 'attackAll', amount: 5 },
        { type: 'block', amount: 12 },
        { type: 'buffSelf', amount: 3 },
      ],
    },
  },
];
