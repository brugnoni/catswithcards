import type { UnlockDef } from '../engine/types';

export const unlocks: readonly UnlockDef[] = [
  {
    id: 'friendlyNeighbors',
    price: 50,
    events: ['openWindow', 'grandmasKitchen', 'oldTomcat', 'closedPetShop'],
  },
];
