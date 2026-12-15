// The whole game state as plain immutable data. Only apply() produces a new one.

import type { ActMap } from './map/generate';
import { createStreams, type Streams } from './rng';
import type { CardId, Color, EnemyId, IntentDef, Status } from './types';

export type Statuses = Partial<Record<Status, number>>;

export interface CatState {
  color: Color;
  hp: number;
  maxHp: number;
  block: number;
  statuses: Statuses;
}

/** What an enemy announced for its turn; `target` is a cat index, only for single-target intents. */
export interface Intent {
  def: IntentDef;
  target: number | null;
  /** The act 3 boss at Mischief 10 performs this intent twice; a Delay moves it whole. */
  twice?: boolean;
}

export interface EnemyState {
  id: EnemyId;
  hp: number;
  maxHp: number;
  block: number;
  statuses: Statuses;
  intent: Intent | null;
  /** The pattern branch in use and how many intents it has announced. */
  phase: string;
  step: number;
}

export interface Fight {
  cats: readonly CatState[];
  enemies: readonly EnemyState[];
  /** The top card is first. */
  drawPile: readonly CardId[];
  hand: readonly CardId[];
  discardPile: readonly CardId[];
  energy: number;
  turn: number;
  /** Counted against the per-turn caps. */
  actions: number;
  extraEnergy: number;
  extraDraws: number;
  /** How many top cards of the draw pile the player is choosing among (Scry), else null. */
  scry: number | null;
  /** Percent of extra damage the enemies deal in this fight (Mischief). */
  extraDamage: number;
  /** Whether a won fight stands the fallen cats up (Normal and Mischief 1 to 2). */
  revive: boolean;
  /** Whether any cat lost HP in this fight (block does not count), for Untouchable. */
  lostHp: boolean;
  /** Damage the card being played has dealt so far; the most any one card dealt is `bestHit`. */
  cardDamage: number;
  bestHit: number;
  outcome: 'won' | 'lost' | null;
}

export interface Run {
  /** 1 to 3; the act-3 boss wins the Run. */
  act: number;
  /** HP carries over between fights. */
  cats: readonly Pick<CatState, 'color' | 'hp' | 'maxHp'>[];
  deck: readonly CardId[];
  /** The event being shown at the current node, else null. */
  event: string | null;
  /** The choice made and the outcome rolled at the current event, until the node is left. */
  eventResult: { choice: number; outcome: number } | null;
  /** Events already met in this Run; each comes at most once. */
  seenEvents: readonly string[];
  /** Ids of the relics owned. */
  relics: readonly string[];
  gold: number;
  /** Cards offered by the last won fight, until one is taken or the node is left. */
  reward: readonly CardId[] | null;
  /** Relics offered by the last won elite or boss: one to take, or none. */
  relicReward: readonly string[] | null;
  /** What the treasure node gave, shown until the node is left. */
  treasure: { relic: string | null; gold: number } | null;
  map: ActMap;
  /** The stock of the vendor node the Run is in, else null. */
  vendor: { cards: readonly CardId[]; relics: readonly string[]; removed: boolean } | null;
  /** Cards removed at vendors so far; each one raises the price. */
  removals: number;
  /** The last node entered; `floor` counts from 1. Null before the first one. */
  position: { floor: number; column: number } | null;
  /** Elites and bosses beaten over all acts; the map only holds the current act. */
  elites: number;
  bosses: number;
  /** Ids of the unlocks owned when the Run started; a later purchase never reaches it. */
  unlocks: readonly string[];
  /** The Mischief level chosen at the start; 0 is Normal. */
  mischief: number;
  /** Cats that fell and stood again after a won fight, over the Run. */
  falls: number;
  /** Milliseconds of play with the page visible; measured outside the engine. */
  playMs: number;
  /** Ids of the achievements earned in this Run, for its end screen. */
  earned: readonly string[];
  inNode: boolean;
  /** The column entered on each floor so far, for the map. */
  visited: readonly number[];
  outcome: 'won' | 'lost' | null;
}

export interface GameState {
  streams: Streams;
  fight: Fight | null;
  run: Run | null;
}

export type FightingState = GameState & { fight: Fight };

export function createGame(seed: string): GameState {
  return { streams: createStreams(seed), fight: null, run: null };
}
