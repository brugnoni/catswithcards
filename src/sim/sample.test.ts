// The CI balance sample: fixed seeds on every composition. Win-rate thresholds come with tuning.

import { describe, expect, it } from 'vitest';
import { content } from '../content';
import type { Color } from '../engine/types';
import { price } from '../engine/run/vendor';
import { casual } from './casual';
import { runOnce } from './runner';
import { tryhard } from './tryhard';

const PARTIES: Color[][] = [
  ['white'],
  ['red'],
  ['green'],
  ['white', 'red'],
  ['white', 'green'],
  ['red', 'green'],
  ['white', 'red', 'green'],
  ['blue'],
  ['black'],
  ['blue', 'black', 'red'],
];
const SAMPLES = [
  { name: 'casual', bot: casual, runs: 60 },
  { name: 'tryhard', bot: tryhard, runs: 3 },
] as const;
const EVERYTHING = content.unlocks.map((unlock) => unlock.id);
/** Wide, to absorb the small sample (docs/SPEC.md §11). */
const MIN_CASUAL_WIN_PERCENT = 60;
const MEDIAN_TURNS = [2, 7] as const;
const FIGHT_TURN_CAP = 30;
const ACTION_CAP = 60;

describe.each(SAMPLES)('$name sample', ({ name, bot, runs }) => {
  it.each(PARTIES)('ends every fight and turn for %s', { timeout: 120_000 }, (...party) => {
    const started = performance.now();
    const results = Array.from({ length: runs }, (_, i) =>
      runOnce(
        { seed: `${name}-${party.join('-')}-${i}`, party, bot, unlocks: EVERYTHING },
        content,
      ),
    );
    for (const { fights } of results) {
      for (const fight of fights) {
        expect(fight.turns, fight.encounterId).toBeLessThan(FIGHT_TURN_CAP);
        expect(fight.maxActionsInTurn, fight.encounterId).toBeLessThan(ACTION_CAP);
      }
    }
    if (name === 'casual') {
      const winPercent = (100 * results.filter((r) => r.won).length) / runs;
      expect(winPercent).toBeGreaterThanOrEqual(MIN_CASUAL_WIN_PERCENT);
      const turns = results.flatMap((r) => r.fights.map((f) => f.turns)).toSorted((a, b) => a - b);
      const median = turns[Math.floor(turns.length / 2)]!;
      expect(median).toBeGreaterThanOrEqual(MEDIAN_TURNS[0]);
      expect(median).toBeLessThanOrEqual(MEDIAN_TURNS[1]);
    }
    console.log(
      `${name} ${party.join('+')}: ${runs} runs in ${Math.round(performance.now() - started)} ms`,
    );
  });
});

describe('first vendor', () => {
  it('can sell a common card for the gold of two fights', () => {
    const cheapest = Math.min(
      ...content.cards.filter((c) => c.rarity === 'common' && c.colors.length > 0).map(price),
    );
    expect(cheapest).toBeLessThanOrEqual(2 * 15);
  });
});
