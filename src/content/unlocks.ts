import type { UnlockDef } from '../engine/types';

export const unlocks: readonly UnlockDef[] = [
  {
    id: 'friendlyNeighbors',
    price: 50,
    events: ['openWindow', 'grandmasKitchen', 'oldTomcat', 'closedPetShop'],
    cards: [],
  },
  {
    id: 'nightWalk',
    price: 50,
    events: ['moonlitRoof', 'ravensBargain', 'stormDrain', 'nightMarket'],
    cards: [],
  },
  {
    id: 'blackPack',
    price: 60,
    events: [],
    cards: [
      'black.shadowStep',
      'black.bloodWard',
      'black.fester',
      'black.nightFeast',
      'black.reapersDue',
    ],
  },
  {
    id: 'whitePack',
    price: 60,
    events: [],
    cards: [
      'white.rollCall',
      'white.regroup',
      'white.valiantCharge',
      'white.callToArms',
      'white.blessing',
    ],
  },
  {
    id: 'bluePack',
    price: 60,
    events: [],
    cards: [
      'blue.lunarTide',
      'blue.moonShell',
      'blue.comet',
      'blue.crescentBarrier',
      'blue.lucidDream',
    ],
  },
  {
    id: 'redPack',
    price: 60,
    events: [],
    cards: ['red.bristle', 'red.warmEmbers', 'red.hotStreak', 'red.burningFur', 'red.supernova'],
  },
  {
    id: 'greenPack',
    price: 60,
    events: [],
    cards: [
      'green.followTheTrail',
      'green.ironbark',
      'green.overgrowth',
      'green.elderBark',
      'green.springRain',
    ],
  },
  {
    id: 'multicolorPack',
    price: 80,
    events: [],
    cards: [
      'multi.rallyingRoar',
      'multi.hedgeWall',
      'multi.wildBlaze',
      'multi.nightWatch',
      'multi.martyr',
      'multi.darkOmen',
      'multi.steamBurst',
      'multi.deepSpring',
      'multi.venomousFlame',
      'multi.compost',
    ],
  },
];
