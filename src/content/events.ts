import type { EventDef } from '../engine/types';

export const events: readonly EventDef[] = [
  {
    id: 'sunbeam',
    choices: [
      { outcomes: [{ chance: 100, ops: [{ op: 'heal', cat: 'random', amount: 10 }] }] },
      {
        outcomes: [
          { chance: 60, ops: [{ op: 'gold', amount: 30 }] },
          { chance: 40, ops: [{ op: 'damage', cat: 'random', amount: 6 }] },
        ],
      },
    ],
  },
  {
    id: 'cardboardBox',
    choices: [
      {
        outcomes: [
          { chance: 50, ops: [{ op: 'gainRelic' }] },
          { chance: 50, ops: [{ op: 'damage', cat: 'random', amount: 8 }] },
        ],
      },
      { outcomes: [{ chance: 100, ops: [{ op: 'gold', amount: 15 }] }] },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
  {
    id: 'koiPond',
    choices: [
      {
        outcomes: [
          { chance: 70, ops: [{ op: 'addCard', cardId: 'colorless.yarnBall' }] },
          { chance: 30, ops: [{ op: 'damage', cat: 'random', amount: 5 }] },
        ],
      },
      { outcomes: [{ chance: 100, ops: [{ op: 'heal', cat: 'random', amount: 8 }] }] },
    ],
  },
  {
    id: 'yarnHeap',
    choices: [
      { outcomes: [{ chance: 100, ops: [{ op: 'addCard', cardId: 'colorless.yarnBall' }] }] },
      { outcomes: [{ chance: 100, ops: [{ op: 'heal', cat: 'random', amount: 5 }] }] },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
  {
    id: 'shinyCoin',
    choices: [
      {
        outcomes: [
          { chance: 40, ops: [{ op: 'gold', amount: 60 }] },
          { chance: 60, ops: [] },
        ],
      },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
  {
    id: 'hissingShadow',
    choices: [
      { outcomes: [{ chance: 100, ops: [{ op: 'startFight', encounter: 'fight' }] }] },
      {
        outcomes: [
          { chance: 70, ops: [] },
          { chance: 30, ops: [{ op: 'damage', cat: 'random', amount: 6 }] },
        ],
      },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
  {
    id: 'groomingBrush',
    choices: [
      {
        outcomes: [
          {
            chance: 100,
            ops: [{ op: 'upgradeRandom' }, { op: 'damage', cat: 'random', amount: 4 }],
          },
        ],
      },
      { outcomes: [{ chance: 100, ops: [{ op: 'heal', cat: 'random', amount: 8 }] }] },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
  {
    id: 'tradingMouse',
    choices: [
      { outcomes: [{ chance: 100, ops: [{ op: 'removeCard' }, { op: 'gold', amount: 25 }] }] },
      {
        outcomes: [
          { chance: 50, ops: [{ op: 'gold', amount: 40 }] },
          { chance: 50, ops: [{ op: 'gold', amount: -20 }] },
        ],
      },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
  {
    id: 'openWindow',
    choices: [
      {
        outcomes: [
          { chance: 60, ops: [{ op: 'gainRelic' }] },
          { chance: 40, ops: [{ op: 'startFight', encounter: 'fight' }] },
        ],
      },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
  {
    id: 'grandmasKitchen',
    choices: [
      { outcomes: [{ chance: 100, ops: [{ op: 'heal', cat: 'random', amount: 14 }] }] },
      {
        outcomes: [
          { chance: 65, ops: [{ op: 'gold', amount: 45 }] },
          { chance: 35, ops: [{ op: 'damage', cat: 'random', amount: 8 }] },
        ],
      },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
  {
    id: 'oldTomcat',
    choices: [
      { cost: 30, outcomes: [{ chance: 100, ops: [{ op: 'upgradeRandom' }] }] },
      { outcomes: [{ chance: 100, ops: [{ op: 'startFight', encounter: 'fight' }] }] },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
  {
    id: 'closedPetShop',
    choices: [
      {
        outcomes: [
          {
            chance: 100,
            ops: [
              { op: 'addCard', cardId: 'colorless.treat' },
              { op: 'addCard', cardId: 'curse.hairball' },
            ],
          },
        ],
      },
      {
        outcomes: [
          { chance: 50, ops: [{ op: 'gainRelic' }] },
          { chance: 50, ops: [{ op: 'addCard', cardId: 'curse.hairball' }] },
        ],
      },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
  // Night Walk (an unlock).
  {
    id: 'moonlitRoof',
    choices: [
      {
        outcomes: [
          { chance: 70, ops: [{ op: 'upgradeRandom' }] },
          { chance: 30, ops: [{ op: 'damage', cat: 'random', amount: 6 }] },
        ],
      },
      { outcomes: [{ chance: 100, ops: [{ op: 'heal', cat: 'random', amount: 10 }] }] },
    ],
  },
  {
    id: 'ravensBargain',
    choices: [
      {
        outcomes: [
          {
            chance: 100,
            ops: [{ op: 'damage', cat: 'random', amount: 12 }, { op: 'gainRelic' }],
          },
        ],
      },
      { cost: 80, outcomes: [{ chance: 100, ops: [{ op: 'gainRelic' }] }] },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
  {
    id: 'stormDrain',
    choices: [
      {
        outcomes: [
          { chance: 55, ops: [{ op: 'addCard', cardId: 'colorless.ninthLife' }] },
          { chance: 45, ops: [{ op: 'addCard', cardId: 'curse.hairball' }] },
        ],
      },
      {
        outcomes: [
          { chance: 100, ops: [{ op: 'removeCard' }, { op: 'damage', cat: 'random', amount: 5 }] },
        ],
      },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
  {
    id: 'nightMarket',
    choices: [
      {
        cost: 40,
        outcomes: [{ chance: 100, ops: [{ op: 'addCard', cardId: 'colorless.bigStretch' }] }],
      },
      {
        // The 30 gold bet is paid first, so a win returns it with the 70 gold prize.
        cost: 30,
        outcomes: [
          { chance: 45, ops: [{ op: 'gold', amount: 100 }] },
          { chance: 55, ops: [] },
        ],
      },
      { outcomes: [{ chance: 100, ops: [] }] },
    ],
  },
];
