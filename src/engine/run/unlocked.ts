// What a Run may meet: the cards and relics of an unlock it does not own are never offered.

import type { ContentSet } from '../types';

/** The content with the locked cards and relics removed, for everything that offers them. */
export function offered(content: ContentSet, unlocks: readonly string[]): ContentSet {
  const closed = content.unlocks.filter((u) => !unlocks.includes(u.id));
  const cards = new Set(closed.flatMap((u) => u.cards));
  const relics = new Set(closed.flatMap((u) => u.relics ?? []));
  return {
    ...content,
    cards: content.cards.filter((card) => !cards.has(card.id)),
    relics: content.relics.filter((relic) => !relics.has(relic.id)),
  };
}
