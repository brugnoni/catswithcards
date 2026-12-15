// The whole game state as plain immutable data. Only apply() produces a new one.

import { createStreams, type Streams } from './rng';
import type { CardId, Color, EnemyId } from './types';

export interface CatState {
  color: Color;
  hp: number;
  maxHp: number;
  block: number;
}

export interface EnemyState {
  id: EnemyId;
  hp: number;
  maxHp: number;
  block: number;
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
  outcome: 'won' | 'lost' | null;
}

export interface GameState {
  streams: Streams;
  fight: Fight | null;
}

export type FightingState = GameState & { fight: Fight };

export function createGame(seed: string): GameState {
  return { streams: createStreams(seed), fight: null };
}
