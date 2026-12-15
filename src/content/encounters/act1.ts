import type { EncounterDef } from '../../engine/types';

export const act1Encounters: readonly EncounterDef[] = [
  { id: 'act1.beetle', act: 1, kind: 'fight', enemies: ['beetle'] },
  { id: 'act1.crowAndRat', act: 1, kind: 'fight', enemies: ['crow', 'rat'] },
  { id: 'act1.ratPack', act: 1, kind: 'fight', enemies: ['rat', 'rat', 'rat'] },
  { id: 'act1.snail', act: 1, kind: 'fight', enemies: ['snail', 'rat'] },
  { id: 'act1.wasps', act: 1, kind: 'fight', enemies: ['wasp', 'wasp'] },
  { id: 'act1.pigeonAndBeetle', act: 1, kind: 'fight', enemies: ['pigeon', 'beetle'] },
  { id: 'act1.raccoon', act: 1, kind: 'elite', enemies: ['raccoon'] },
  { id: 'act1.hedgehog', act: 1, kind: 'elite', enemies: ['hedgehog'] },
  { id: 'act1.gardenHose', act: 1, kind: 'elite', enemies: ['gardenHose'] },
  { id: 'act1.lawnmower', act: 1, kind: 'boss', enemies: ['lawnmower'] },
  { id: 'act1.strayDog', act: 1, kind: 'boss', enemies: ['strayDog'] },
];
