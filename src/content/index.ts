// The real content of the game, as the engine receives it.

import type { ContentSet } from '../engine/types';
import { black } from './cards/black';
import { blue } from './cards/blue';
import { colorless } from './cards/colorless';
import { curses } from './cards/curses';
import { green } from './cards/green';
import { multicolor } from './cards/multicolor';
import { red } from './cards/red';
import { white } from './cards/white';
import { cats } from './cats';
import { events } from './events';
import { relics } from './relics';
import { unlocks } from './unlocks';
import { act1Encounters } from './encounters/act1';
import { act2Encounters } from './encounters/act2';
import { act3Encounters } from './encounters/act3';
import { act1Enemies } from './enemies/act1';
import { act2Enemies } from './enemies/act2';
import { act3Enemies } from './enemies/act3';

const cards = [
  ...white,
  ...blue,
  ...black,
  ...red,
  ...green,
  ...multicolor,
  ...colorless,
  ...curses,
];

export const content: ContentSet = {
  // Only cats whose starting cards exist can be picked.
  cats: cats.filter((cat) => cards.some((card) => card.id === cat.basicAttack)),
  cards,
  enemies: [...act1Enemies, ...act2Enemies, ...act3Enemies],
  encounters: [...act1Encounters, ...act2Encounters, ...act3Encounters],
  relics,
  events,
  unlocks,
  completePools: ['white', 'blue', 'black', 'red', 'green'],
};
