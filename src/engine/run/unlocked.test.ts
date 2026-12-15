import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { createStreams } from '../rng';
import type { Color } from '../types';
import { rollCards } from './rewards';
import { rollStock } from './vendor';
import { offered } from './unlocked';

const PACKS = content.unlocks.filter((u) => u.cards.length > 0);

describe.each(PACKS)('offered cards of $id', ({ id: unlock, cards }) => {
  // A multicolor pack is rolled by a party holding both colors of its first card.
  const prefix = cards[0]!.split('.')[0]!;
  const party: Color[] =
    prefix === 'multi'
      ? [...content.cards.find((c) => c.id === cards[0])!.colors]
      : [prefix as Color];

  it('keeps the cards out until the Run owns the unlock', () => {
    const ids = (unlocks: string[]) => offered(content, unlocks).cards.map((c) => c.id);
    for (const id of cards) {
      expect(ids([])).not.toContain(id);
      expect(ids([unlock])).toContain(id);
    }
  });

  it('never rolls a locked card in rewards or at the vendor, and can with the unlock', () => {
    const seen = (unlocks: string[]) => {
      const pool = offered(content, unlocks);
      const ids = new Set<string>();
      for (let i = 0; i < 300; i++) {
        const streams = createStreams(`seed${i}`);
        rollCards(streams, party, 'elite', 3, pool)[0].forEach((id) => ids.add(id));
        rollStock(streams, party, [], pool)[0].cards.forEach((id) => ids.add(id));
      }
      return ids;
    };
    for (const id of cards) expect(seen([])).not.toContain(id);
    expect(cards.some((id) => seen([unlock]).has(id))).toBe(true);
  });
});
