// The CI balance sample: fixed seeds on every composition. Win-rate thresholds come with tuning.

import { describe, expect, it } from 'vitest';
import { content } from '../content';
import type { Color } from '../engine/types';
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
];
const SAMPLES = [
  { name: 'casual', bot: casual, runs: 20 },
  { name: 'tryhard', bot: tryhard, runs: 3 },
];
const FIGHT_TURN_CAP = 30;
const ACTION_CAP = 60;

describe.each(SAMPLES)('$name sample', ({ name, bot, runs }) => {
  it.each(PARTIES)('ends every fight and turn for %s', (...party) => {
    const started = performance.now();
    for (let i = 0; i < runs; i++) {
      const { fights } = runOnce({ seed: `${name}-${party.join('-')}-${i}`, party, bot }, content);
      for (const fight of fights) {
        expect(fight.turns, fight.encounterId).toBeLessThan(FIGHT_TURN_CAP);
        expect(fight.maxActionsInTurn, fight.encounterId).toBeLessThan(ACTION_CAP);
      }
    }
    console.log(
      `${name} ${party.join('+')}: ${runs} runs in ${Math.round(performance.now() - started)} ms`,
    );
  });
});
