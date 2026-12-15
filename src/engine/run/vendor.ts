// The vendor: cards for sale and card removal.

import { passive } from '../relics';
import { pick, type Streams } from '../rng';
import type { GameState, Run } from '../state';
import type { CardDef, CardId, Color, ContentSet } from '../types';
import { rollCards } from './rewards';

const COLOR_CARDS = 5;
const COLORLESS_CARDS = 2;
/** Gold (tune). A basic card is never sold. */
const PRICES = { basic: 0, common: 30, uncommon: 50, rare: 100 };
const REMOVAL = { base: 75, step: 25 };

export const price = (card: CardDef) => PRICES[card.rarity];
export const removalPrice = (run: Run, content: ContentSet) =>
  Math.max(
    0,
    REMOVAL.base + REMOVAL.step * run.removals - passive(run.relics, content, 'removalDiscount'),
  );

export function rollStock(
  streams: Streams,
  party: readonly Color[],
  content: ContentSet,
): [NonNullable<Run['vendor']>, Streams] {
  let [cards, next] = rollCards(streams, party, 'fight', COLOR_CARDS, content);
  let colorless: CardId[] = content.cards
    .filter((c) => c.colors.length === 0 && c.type !== 'curse' && c.rarity !== 'basic')
    .map((c) => c.id);
  for (let i = 0; i < COLORLESS_CARDS && colorless.length > 0; i++) {
    let id: CardId;
    [id, next] = pick(next, 'loot', colorless);
    cards = [...cards, id];
    colorless = colorless.filter((other) => other !== id);
  }
  return [{ cards, removed: false }, next];
}

export function buyCard(run: Run, index: number, content: ContentSet): Run | null {
  const id = run.vendor?.cards[index];
  const card = content.cards.find((c) => c.id === id);
  if (!run.vendor || !card || price(card) > run.gold) return null;
  const cards = run.vendor.cards.filter((_, i) => i !== index);
  return {
    ...run,
    gold: run.gold - price(card),
    deck: [...run.deck, card.id],
    vendor: { ...run.vendor, cards },
  };
}

export function buyRemoval(run: Run, deckIndex: number, content: ContentSet): Run | null {
  const cost = removalPrice(run, content);
  if (!run.vendor || run.vendor.removed || cost > run.gold || run.deck[deckIndex] === undefined)
    return null;
  return {
    ...run,
    gold: run.gold - cost,
    deck: run.deck.filter((_, i) => i !== deckIndex),
    removals: run.removals + 1,
    vendor: { ...run.vendor, removed: true },
  };
}

export function shop(state: GameState, change: (run: Run) => Run | null): GameState {
  const run = state.run && !state.run.outcome ? state.run : null;
  const changed = run && change(run);
  return changed ? { ...state, run: changed } : state;
}
