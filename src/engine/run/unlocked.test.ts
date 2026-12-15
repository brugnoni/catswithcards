import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { createStreams } from '../rng';
import { rollCards } from './rewards';
import { rollStock } from './vendor';
import { offered } from './unlocked';

const PACK = content.unlocks.find((u) => u.id === 'whitePack')!.cards;

describe('offered cards', () => {
  it('keeps the cards of an unlock out until the Run owns it', () => {
    const ids = (unlocks: string[]) => offered(content, unlocks).cards.map((c) => c.id);
    for (const id of PACK) {
      expect(ids([])).not.toContain(id);
      expect(ids(['whitePack'])).toContain(id);
    }
  });

  it('never rolls a locked card in rewards or at the vendor, and can with the unlock', () => {
    const seen = (unlocks: string[]) => {
      const pool = offered(content, unlocks);
      const ids = new Set<string>();
      for (let i = 0; i < 300; i++) {
        const streams = createStreams(`seed${i}`);
        rollCards(streams, ['white'], 'elite', 3, pool)[0].forEach((id) => ids.add(id));
        rollStock(streams, ['white'], [], pool)[0].cards.forEach((id) => ids.add(id));
      }
      return ids;
    };
    for (const id of PACK) expect(seen([])).not.toContain(id);
    expect(PACK.some((id) => seen(['whitePack']).has(id))).toBe(true);
  });
});
