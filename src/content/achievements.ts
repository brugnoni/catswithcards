// The achievements. Each is data plus a pure check over the state before and after an action.

import type { GameState } from '../engine/state';
import { COLORS, type Color } from '../engine/types';

export interface AchievementContext {
  before: GameState;
  after: GameState;
  /** The colors any won Run had in its party, this win included. */
  wonWith: readonly Color[];
}

export interface AchievementDef {
  id: string;
  check: (context: AchievementContext) => boolean;
}

const wonRun = ({ before, after }: AchievementContext) =>
  after.run?.outcome === 'won' && before.run?.outcome !== 'won';
const party = ({ after }: AchievementContext) => after.run?.cats.map((cat) => cat.color) ?? [];
const winWithColors = (count: number) => (context: AchievementContext) =>
  wonRun(context) && party(context).length === count;
const champion = (color: Color): AchievementDef => ({
  id: `${color}Champion`,
  check: (context) => wonRun(context) && party(context).includes(color),
});

/** Achievements 1 to 12 of `docs/SPEC.md` §8, in order. */
export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'firstPounce',
    check: ({ before, after }) => after.fight?.outcome === 'won' && before.fight?.outcome !== 'won',
  },
  {
    id: 'backyardCleared',
    check: ({ before, after }) =>
      before.run?.act === 1 && (after.run?.bosses ?? 0) > (before.run?.bosses ?? 0),
  },
  { id: 'topCat', check: wonRun },
  { id: 'lonePaw', check: winWithColors(1) },
  { id: 'bestFriends', check: winWithColors(2) },
  { id: 'fullLitter', check: winWithColors(3) },
  ...COLORS.map(champion),
  {
    id: 'rainbow',
    check: (context) => wonRun(context) && COLORS.every((color) => context.wonWith.includes(color)),
  },
];
