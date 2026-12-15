// The vendor: cards for sale and card removal.

import { passive } from '../relics';
import { pick, type Streams } from '../rng';
import type { GameState, Run } from '../state';
import type { CardDef, CardId, Color, ContentSet, RelicDef } from '../types';
import { rollCards, rollRelics } from './rewards';

const COLOR_CARDS = 5;
const COLORLESS_CARDS = 2;
/** Gold (tune). A basic card is never sold. */
const PRICES = { basic: 0, common: 30, uncommon: 50, rare: 100 };
const REMOVAL = { base: 75, step: 25 };
const RELICS_FOR_SALE = 3;
/** Gold (tune). */
const RELIC_PRICES = { common: 100, uncommon: 150, rare: 250 };

export const price = (card: CardDef) => PRICES[card.rarity];
export const relicPrice = (relic: RelicDef) => RELIC_PRICES[relic.rarity];
export const removalPrice = (run: Run, content: ContentSet) =>
  Math.max(
    0,
    REMOVAL.base + REMOVAL.step * run.removals - passive(run.relics, content, 'removalDiscount'),
  );

export function rollStock(
  streams: Streams,
  party: readonly Color[],
  owned: readonly string[],
  content: ContentSet,
): [NonNullable<Run['vendor']>, Streams] {
  let [cards, next] = rollCards(streams, party, 'fight', COLOR_CARDS, content, false);
  let colorless: CardId[] = content.cards
    .filter((c) => c.colors.length === 0 && c.type !== 'curse' && c.rarity !== 'basic')
    .map((c) => c.id);
  for (let i = 0; i < COLORLESS_CARDS && colorless.length > 0; i++) {
    let id: CardId;
    [id, next] = pick(next, 'loot', colorless);
    cards = [...cards, id];
    colorless = colorless.filter((other) => other !== id);
  }
  const [relics, afterRelics] = rollRelics(next, owned, 'vendor', RELICS_FOR_SALE, content);
  return [{ cards, relics, removed: false }, afterRelics];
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

export function buyRelic(run: Run, index: number, content: ContentSet): Run | null {
  const id = run.vendor?.relics[index];
  const relic = content.relics.find((r) => r.id === id);
  if (!run.vendor || !relic || relicPrice(relic) > run.gold) return null;
  return {
    ...run,
    gold: run.gold - relicPrice(relic),
    relics: [...run.relics, relic.id],
    vendor: { ...run.vendor, relics: run.vendor.relics.filter((_, i) => i !== index) },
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
