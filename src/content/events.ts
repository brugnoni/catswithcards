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
];
