import type { EncounterDef } from '../../engine/types';

export const act1Encounters: readonly EncounterDef[] = [
  { id: 'act1.beetle', act: 1, kind: 'fight', enemies: ['beetle'] },
  { id: 'act1.crowAndRat', act: 1, kind: 'fight', enemies: ['crow', 'rat'] },
  { id: 'act1.ratPack', act: 1, kind: 'fight', enemies: ['rat', 'rat', 'rat'] },
];
