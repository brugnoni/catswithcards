import type { EncounterDef } from '../../engine/types';

export const act3Encounters: readonly EncounterDef[] = [
  { id: 'act3.mouse', act: 3, kind: 'fight', enemies: ['mouse'] },
  { id: 'act3.spiderAndRoach', act: 3, kind: 'fight', enemies: ['spider', 'cockroach'] },
  { id: 'act3.roachNest', act: 3, kind: 'fight', enemies: ['cockroach', 'cockroach', 'cockroach'] },
  { id: 'act3.parrotAndRoach', act: 3, kind: 'fight', enemies: ['parrot', 'cockroach'] },
  { id: 'act3.silverfish', act: 3, kind: 'fight', enemies: ['silverfish', 'silverfish'] },
  { id: 'act3.mothAndMouse', act: 3, kind: 'fight', enemies: ['moth', 'mouse'] },
  { id: 'act3.mousetrap', act: 3, kind: 'elite', enemies: ['mousetrap'] },
  { id: 'act3.broom', act: 3, kind: 'elite', enemies: ['broom'] },
  { id: 'act3.toaster', act: 3, kind: 'elite', enemies: ['toaster'] },
  { id: 'act3.vacuumCleaner', act: 3, kind: 'boss', enemies: ['vacuumCleaner'] },
  { id: 'act3.houseDog', act: 3, kind: 'boss', enemies: ['houseDog'] },
];
