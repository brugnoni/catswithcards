// The Run: from party choice through the map's nodes to the boss.

import { beginFight, startingParty } from '../combat/setup';
import { MAX_MISCHIEF, scaleGold, startingCurse } from '../mischief';
import { generateMap, type NodeKind } from '../map/generate';
import { createStreams, pick } from '../rng';
import { enterEvent } from './events';
import { fireRelics, passive } from '../relics';
import { rollRelics, rollReward } from './rewards';
import { rollStock } from './vendor';
import { offered } from './unlocked';
import type { GameState, Run } from '../state';
import type { Color, ContentSet, EncounterDef } from '../types';

const FIGHT_NODES: Partial<Record<NodeKind, EncounterDef['kind']>> = {
  fight: 'fight',
  elite: 'elite',
  boss: 'boss',
};

/** Gold a treasure node gives when no relic is left to find (tune). */
const TREASURE_GOLD = 50;
const ACTS = 3;

const active = (run: Run | null) => (run && !run.outcome ? run : null);

export function startRun(
  state: GameState,
  party: readonly Color[],
  seed: string,
  content: ContentSet,
  unlocks: readonly string[] = content.unlocks.map((unlock) => unlock.id),
  mischief = 0,
): GameState {
  const start = startingParty(party, content);
  if (active(state.run) || !start) return state;
  if (!Number.isInteger(mischief) || mischief < 0 || mischief > MAX_MISCHIEF) return state;
  const [map, streams] = generateMap(createStreams(seed), mischief);
  const run: Run = {
    ...start,
    deck: [...start.deck, ...startingCurse(mischief)],
    act: 1,
    relics: [],
    event: null,
    eventResult: null,
    seenEvents: [],
    gold: 0,
    reward: null,
    relicReward: null,
    treasure: null,
    map,
    vendor: null,
    removals: 0,
    position: null,
    visited: [],
    elites: 0,
    bosses: 0,
    unlocks,
    mischief,
    falls: 0,
    playMs: 0,
    earned: [],
    inNode: false,
    outcome: null,
  };
  return { streams, fight: null, run };
}

/** Enters a node of the next floor; a fight, elite or boss node starts its fight. */
export function chooseNode(state: GameState, column: number, content: ContentSet): GameState {
  const run = active(state.run);
  if (!run || run.inNode) return state;
  const { map, position } = run;
  const floor = (position?.floor ?? 0) + 1;
  const node = map[floor - 1]?.[column];
  const linked = !position || map[position.floor - 1]?.[position.column]?.next.includes(column);
  if (!node || !linked) return state;

  const entered = {
    ...state,
    run: {
      ...run,
      position: { floor, column },
      visited: [...run.visited, column],
      inNode: true,
    },
  };
  if (node.kind === 'vendor') {
    const party = run.cats.map((cat) => cat.color);
    const [vendor, streams] = rollStock(
      state.streams,
      party,
      run.relics,
      offered(content, run.unlocks),
    );
    return { ...entered, streams, run: { ...entered.run, vendor } };
  }
  if (node.kind === 'treasure') {
    // Nothing to decide: the find is taken at once and shown until the player leaves.
    const { run: inside } = entered;
    const unowned = offered(content, run.unlocks).relics.filter(
      (relic) => !inside.relics.includes(relic.id),
    );
    if (unowned.length === 0) {
      const treasure = { relic: null, gold: TREASURE_GOLD };
      return { ...entered, run: { ...inside, gold: inside.gold + TREASURE_GOLD, treasure } };
    }
    const [relic, streams] = pick(state.streams, 'loot', unowned);
    const relics = [...inside.relics, relic.id];
    return {
      ...entered,
      streams,
      run: { ...inside, relics, treasure: { relic: relic.id, gold: 0 } },
    };
  }
  if (node.kind === 'event') return enterEvent(entered, content);
  const kind = FIGHT_NODES[node.kind];
  return kind ? enterFight(entered, kind, content) : entered;
}

/** Starts a fight against a random encounter of this kind in the current act. */
export function enterFight(
  state: GameState,
  kind: EncounterDef['kind'],
  content: ContentSet,
): GameState {
  const run = state.run!;
  const ofKind = content.encounters.filter((e) => e.kind === kind);
  // shortcut: an act without encounters of its own reuses act 1's, until its content exists.
  const inAct = ofKind.filter((e) => e.act === run.act);
  const encounters = inAct.length > 0 ? inAct : ofKind.filter((e) => e.act === 1);
  const [encounter, streams] = pick(state.streams, 'map', encounters);
  return beginFight({ ...state, streams }, run, encounter, content);
}

/** Leaves the current node. Its fight, if any, must be won; leaving the boss wins the Run. */
export function finishNode(state: GameState): GameState {
  const run = active(state.run);
  const { fight } = state;
  if (!run?.inNode || !run.position || (fight && fight.outcome !== 'won')) return state;
  const cats = fight
    ? run.cats.map((cat, i) => ({ ...cat, hp: fight.cats[i]?.hp ?? cat.hp }))
    : run.cats;
  const boss = run.map[run.position.floor - 1]?.[run.position.column]?.kind === 'boss';
  const left = {
    ...run,
    cats,
    reward: null,
    relicReward: null,
    treasure: null,
    vendor: null,
    event: null,
    eventResult: null,
    inNode: false,
  };
  if (!boss) return { ...state, fight: null, run: left };
  if (run.act >= ACTS) return { ...state, fight: null, run: { ...left, outcome: 'won' } };
  // The next act starts: HP, deck and gold carry over.
  const [map, streams] = generateMap(state.streams, run.mischief);
  const next = { ...left, act: run.act + 1, map, position: null, visited: [] };
  return { ...state, streams, fight: null, run: next };
}

/** Adds one of the offered cards to the deck. Leaving the node without it skips the reward. */
export function takeReward(state: GameState, index: number): GameState {
  const run = active(state.run);
  const card = run?.reward?.[index];
  if (!run || card === undefined) return state;
  return { ...state, run: { ...run, deck: [...run.deck, card], reward: null } };
}

/** Adds one of the offered relics; leaving the node without it skips them. */
export function takeRelic(state: GameState, index: number): GameState {
  const run = active(state.run);
  const relic = run?.relicReward?.[index];
  if (!run || relic === undefined) return state;
  return { ...state, run: { ...run, relics: [...run.relics, relic], relicReward: null } };
}

/** A lost fight loses the Run; a won one pays its reward. */
export function settleRun(settled: GameState, content: ContentSet): GameState {
  const run = active(settled.run);
  const outcome = settled.fight?.outcome;
  if (!run?.position || !outcome) return settled;
  if (outcome === 'lost') return { ...settled, run: { ...run, outcome: 'lost' } };
  const state = fireRelics({ ...settled, fight: settled.fight! }, 'afterFightWon', content);

  const node = run.map[run.position.floor - 1]?.[run.position.column];
  // An event that started a fight pays like a normal fight.
  const kind = node && (node.kind === 'event' ? 'fight' : FIGHT_NODES[node.kind]);
  if (!kind) return state;
  const party = run.cats.map((cat) => cat.color);
  const bonus = passive(run.relics, content, 'goldGain');
  const pool = offered(content, run.unlocks);
  const [{ gold, cards }, streams] = rollReward(
    state.streams,
    party,
    kind,
    pool,
    run.mischief,
    passive(run.relics, content, 'extraChoice'),
  );
  const source = kind === 'elite' || kind === 'boss' ? kind : null;
  const [relicReward, afterRelics] = source
    ? rollRelics(streams, run.relics, source, source === 'boss' ? 3 : 1, pool)
    : [[], streams];
  return {
    ...state,
    streams: afterRelics,
    run: {
      ...run,
      gold: run.gold + scaleGold(gold + bonus, run.mischief),
      elites: run.elites + (node?.kind === 'elite' ? 1 : 0),
      bosses: run.bosses + (node?.kind === 'boss' ? 1 : 0),
      reward: cards,
      relicReward: relicReward.length > 0 ? relicReward : null,
    },
  };
}
