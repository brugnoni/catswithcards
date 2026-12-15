// The full balance report: `pnpm balance`. Skipped in `pnpm check`.

import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { content } from '../content';
import type { Color } from '../engine/types';
import { casual } from './casual';
import { formatReport, type Sample } from './report';
import { runOnce } from './runner';
import { tryhard } from './tryhard';

// All 25 compositions: every set of 1 to 3 of the 5 colors.
const COLORS: Color[] = ['white', 'blue', 'black', 'red', 'green'];
const PARTIES: Color[][] = COLORS.flatMap((a, i) => [
  [a],
  ...COLORS.slice(i + 1).flatMap((b, j) => [
    [a, b],
    ...COLORS.slice(i + 2 + j).map((c) => [a, b, c]),
  ]),
]);
const BOTS = [
  { name: 'casual', bot: casual, runs: 200 },
  { name: 'tryhard', bot: tryhard, runs: 50 },
] as const;
const HOUR = 60 * 60 * 1000;

describe.skipIf(import.meta.env.MODE !== 'balance' && process.env.BALANCE !== 'full')(
  'balance report',
  () => {
    it('writes docs/BALANCE_REPORT.md', { timeout: 4 * HOUR }, () => {
      expect(PARTIES).toHaveLength(25);
      const started = performance.now();
      const samples: Sample[] = [];
      for (const { name, bot, runs } of BOTS) {
        for (const party of PARTIES) {
          for (let i = 0; i < runs; i++) {
            const seed = `balance-${name}-${party.join('-')}-${i}`;
            samples.push({
              bot: name,
              party,
              result: runOnce({ seed, party, bot }, content),
            });
          }
        }
      }
      const seconds = (performance.now() - started) / 1000;
      writeFileSync('docs/BALANCE_REPORT.md', formatReport(samples, seconds));
    });
  },
);
