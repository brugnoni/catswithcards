// Event nodes: a short scene with choices whose outcomes are rolled with the `loot` stream.

import { nextInt, pick } from '../rng';
import type { GameState, Run } from '../state';
import type { ContentSet, EventOp } from '../types';
import { enterFight } from './run';
import { offered } from './unlocked';
import { upgradeCard } from './upgrade';

/** Enters an event node: picks an event not yet seen in this Run, or nothing happens. */
export function enterEvent(state: GameState, content: ContentSet): GameState {
  const run = state.run!;
  const unseen = content.events.filter(
    (event) =>
      !run.seenEvents.includes(event.id) &&
      // An event of an unlock the Run does not own stays out of the pool.
      !content.unlocks.some((u) => u.events.includes(event.id) && !run.unlocks.includes(u.id)),
  );
  if (unseen.length === 0) return { ...state, run: { ...run, inNode: false } };
  const [event, streams] = pick(state.streams, 'loot', unseen);
  return {
    ...state,
    streams,
    run: { ...run, event: event.id, eventResult: null, seenEvents: [...run.seenEvents, event.id] },
  };
}

/** Rolls the outcome of a choice by its shown chances and applies its ops; `finishNode` then leaves. */
export function chooseEventOption(
  state: GameState,
  choice: number,
  content: ContentSet,
): GameState {
  const { run } = state;
  const option = content.events.find((event) => event.id === run?.event)?.choices[choice];
  const cost = option?.cost ?? 0;
  if (!run || run.outcome || state.fight || run.eventResult || !option || cost > run.gold)
    return state;

  const [rolled, streams] = nextInt(state.streams, 'loot', 1, 100);
  let roll = rolled;
  const index = option.outcomes.findIndex(({ chance }) => (roll -= chance) <= 0);
  const eventResult = { choice, outcome: index };
  let next: GameState = { ...state, streams, run: { ...run, gold: run.gold - cost, eventResult } };
  for (const op of option.outcomes[index]?.ops ?? []) next = applyOp(next, op, content);
  // A fight leaves the event behind; otherwise the result stays up until the player leaves.
  return next.fight ? { ...next, run: { ...next.run!, event: null, eventResult: null } } : next;
}

function applyOp(state: GameState, op: EventOp, content: ContentSet): GameState {
  const run = state.run!;
  const set = (change: Partial<Run>, streams = state.streams): GameState => ({
    ...state,
    streams,
    run: { ...run, ...change },
  });
  switch (op.op) {
    case 'gold':
      return set({ gold: Math.max(0, run.gold + op.amount) });
    case 'damage':
    case 'heal': {
      let { streams } = state;
      let index = run.cats.findIndex((cat) => cat.color === op.cat);
      if (op.cat === 'random') [index, streams] = nextInt(streams, 'loot', 0, run.cats.length - 1);
      const sign = op.op === 'heal' ? 1 : -1;
      const cats = run.cats.map((cat, i) =>
        // A fallen cat stands again only at a campfire (Mischief 3).
        i !== index || cat.hp <= 0
          ? cat
          : { ...cat, hp: Math.min(cat.maxHp, Math.max(1, cat.hp + sign * op.amount)) },
      );
      return set({ cats }, streams);
    }
    case 'addCard':
      return set({ deck: [...run.deck, op.cardId] });
    case 'removeCard': {
      if (run.deck.length === 0) return state;
      const [index, streams] = nextInt(state.streams, 'loot', 0, run.deck.length - 1);
      return set({ deck: run.deck.filter((_, i) => i !== index) }, streams);
    }
    case 'upgradeRandom': {
      const open = run.deck.flatMap((id, i) =>
        upgradeCard(state, i, content) !== state ? [i] : [],
      );
      if (open.length === 0) return state;
      const [index, streams] = pick(state.streams, 'loot', open);
      return { ...upgradeCard(state, index, content), streams };
    }
    case 'gainRelic': {
      const unowned = offered(content, run.unlocks).relics.filter(
        (relic) => !run.relics.includes(relic.id),
      );
      if (unowned.length === 0) return state;
      const [relic, streams] = pick(state.streams, 'loot', unowned);
      return set({ relics: [...run.relics, relic.id] }, streams);
    }
    case 'startFight':
      return enterFight(state, op.encounter, content);
  }
}
