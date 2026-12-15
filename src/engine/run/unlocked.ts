// What a Run may meet: the cards of an unlock it does not own are never offered.

import type { ContentSet } from '../types';

/** The content with the locked cards removed, for everything that offers cards. */
export function offered(content: ContentSet, unlocks: readonly string[]): ContentSet {
  const locked = new Set(
    content.unlocks.filter((u) => !unlocks.includes(u.id)).flatMap((u) => u.cards),
  );
  return { ...content, cards: content.cards.filter((card) => !locked.has(card.id)) };
}
