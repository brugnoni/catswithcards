// Card upgrades. An upgraded card is its id with a `+`, so decks and piles stay lists of ids.

import type { GameState } from '../state';
import type { CardDef, CardId, ContentSet } from '../types';

const MARK = '+';

export function baseId(id: CardId): CardId {
  return id.endsWith(MARK) ? id.slice(0, -MARK.length) : id;
}

/** The card as it plays, with the upgrade's overrides when the id is upgraded. */
export function cardDef(content: ContentSet, id: CardId): CardDef {
  const card = content.cards.find((c) => c.id === baseId(id));
  if (!card) throw new Error(`unknown card "${id}"`);
  return id.endsWith(MARK) ? { ...card, ...card.upgrade, id } : card;
}

/** Upgrades the card at `deckIndex` of the Run deck; the same state if it cannot be. */
export function upgradeCard(state: GameState, deckIndex: number, content: ContentSet): GameState {
  const { run } = state;
  const id = run?.deck[deckIndex];
  if (!run || run.outcome || state.fight || id === undefined || id.endsWith(MARK)) return state;
  if (!cardDef(content, id).upgrade) return state;
  return { ...state, run: { ...run, deck: run.deck.with(deckIndex, `${id}${MARK}`) } };
}
