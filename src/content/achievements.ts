// The achievements. Each is data plus a pure check over the state before and after an action.

import type { GameState } from '../engine/state';
import { COLORS, type Color } from '../engine/types';
import { events } from './events';

export interface AchievementContext {
  before: GameState;
  after: GameState;
  /** The colors any won Run had in its party, this win included. */
  wonWith: readonly Color[];
  /** The events any Run met, this step included. */
  seenEvents: readonly string[];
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

/** Minutes of play a Run may take for Zoomies. */
const ZOOMIES_MINUTES = 25;

const wonWhere =
  (test: (run: NonNullable<GameState['run']>) => boolean) => (context: AchievementContext) =>
    wonRun(context) && test(context.after.run!);
const anyCat = (context: AchievementContext, test: (cat: { block: number }) => boolean) =>
  !!context.after.fight?.cats.some(test);

/** Achievements 1 to 25 of `docs/SPEC.md` §8, in order. */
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
  { id: 'nineLives', check: wonWhere((run) => run.falls >= 3) },
  {
    id: 'untouchable',
    check: ({ before, after }) => {
      const { run, fight } = after;
      const node = run?.position && run.map[run.position.floor - 1]?.[run.position.column];
      return (
        fight?.outcome === 'won' &&
        before.fight?.outcome !== 'won' &&
        node?.kind === 'boss' &&
        !fight.lostHp
      );
    },
  },
  { id: 'fatPurse', check: ({ after }) => (after.run?.gold ?? 0) >= 500 },
  { id: 'minimalist', check: wonWhere((run) => run.deck.length <= 10) },
  { id: 'hoarder', check: wonWhere((run) => run.deck.length >= 40) },
  { id: 'overkill', check: ({ after }) => (after.fight?.bestHit ?? 0) >= 60 },
  {
    id: 'toxic',
    check: ({ after }) =>
      !!after.fight?.enemies.some((enemy) => (enemy.statuses.poison ?? 0) >= 50),
  },
  { id: 'fortress', check: (context) => anyCat(context, (cat) => cat.block >= 60) },
  { id: 'zoomies', check: wonWhere((run) => run.playMs < ZOOMIES_MINUTES * 60_000) },
  {
    id: 'explorer',
    check: ({ seenEvents }) => events.every((event) => seenEvents.includes(event.id)),
  },
  { id: 'relicHunter', check: ({ after }) => (after.run?.relics.length ?? 0) >= 10 },
  { id: 'troublemaker', check: wonWhere((run) => run.mischief >= 5) },
  { id: 'agentOfChaos', check: wonWhere((run) => run.mischief >= 10) },
];
