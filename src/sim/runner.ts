// Drives whole Runs through apply() alone, with a bot choosing every action (Node only).

import { apply, type Action } from '../engine/apply';
import { createGame, type GameState } from '../engine/state';
import type { Color, ContentSet } from '../engine/types';

export interface Bot {
  /** Called while a fight is under way. */
  fightAction(state: GameState, content: ContentSet): Action;
  /** Called between fights: map, rewards, campfires and vendors. */
  runAction(state: GameState, content: ContentSet): Action;
}

export interface FightRecord {
  encounterId: string;
  turns: number;
  maxActionsInTurn: number;
}

export interface RunResult {
  won: boolean;
  floorReached: number;
  hpLeft: number;
  /** The deck at the end of the Run, for balance reports. */
  deck: readonly string[];
  fights: FightRecord[];
}

const ACTION_LIMIT = 20_000;

export function runOnce(
  /** `lastAct` ends the Run as won when its boss is beaten, to measure one act at a time. */
  options: { seed: string; party: readonly Color[]; bot: Bot; lastAct?: number },
  content: ContentSet,
): RunResult {
  const { seed, party, bot, lastAct = 3 } = options;
  const over = (s: GameState) => !!s.run?.outcome || s.run!.act > lastAct;
  let state = apply(createGame(seed), { type: 'startRun', party, seed }, content);
  const fights: FightRecord[] = [];
  let current: FightRecord | null = null;

  for (let count = 0; !over(state); count++) {
    if (count >= ACTION_LIMIT) throw new Error(`Run "${seed}" passed ${ACTION_LIMIT} actions`);
    const { fight } = state;
    const action =
      fight && !fight.outcome ? bot.fightAction(state, content) : bot.runAction(state, content);
    const next = apply(state, action, content);
    if (next === state) {
      throw new Error(`Run "${seed}": the bot played an invalid action ${JSON.stringify(action)}`);
    }
    state = next;

    if (state.fight) {
      const ids = state.fight.enemies.map((enemy) => enemy.id).join();
      current ??= {
        encounterId: content.encounters.find((e) => e.enemies.join() === ids)?.id ?? ids,
        turns: 0,
        maxActionsInTurn: 0,
      };
      current.turns = state.fight.turn;
      current.maxActionsInTurn = Math.max(current.maxActionsInTurn, state.fight.actions);
    } else if (current) {
      fights.push(current);
      current = null;
    }
  }
  if (current) fights.push(current);

  const run = state.run!;
  return {
    won: run.outcome === 'won' || run.act > lastAct,
    floorReached: run.position?.floor ?? 0,
    deck: run.deck,
    hpLeft: run.cats.reduce((sum, cat) => sum + cat.hp, 0),
    fights,
  };
}
