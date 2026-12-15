import type { EncounterDef } from '../../engine/types';

export const act2Encounters: readonly EncounterDef[] = [
  { id: 'act2.gull', act: 2, kind: 'fight', enemies: ['gull'] },
  { id: 'act2.magpieAndCat', act: 2, kind: 'fight', enemies: ['magpie', 'alleyCat'] },
  { id: 'act2.catGang', act: 2, kind: 'fight', enemies: ['alleyCat', 'alleyCat', 'alleyCat'] },
  { id: 'act2.tomcat', act: 2, kind: 'fight', enemies: ['tomcat', 'alleyCat'] },
  { id: 'act2.squirrels', act: 2, kind: 'fight', enemies: ['squirrel', 'squirrel'] },
  { id: 'act2.flockAndGull', act: 2, kind: 'fight', enemies: ['pigeonFlock', 'gull'] },
  { id: 'act2.tabbyEnforcer', act: 2, kind: 'elite', enemies: ['tabbyEnforcer'] },
  { id: 'act2.weathervane', act: 2, kind: 'elite', enemies: ['weathervane'] },
  { id: 'act2.gutterCrow', act: 2, kind: 'elite', enemies: ['gutterCrow'] },
  { id: 'act2.crowKing', act: 2, kind: 'boss', enemies: ['crowKing'] },
  { id: 'act2.alleyKing', act: 2, kind: 'boss', enemies: ['alleyKing'] },
];
