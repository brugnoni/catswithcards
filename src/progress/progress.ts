// Meta progression: pure functions from a profile and a game state to a new profile.

import { ACHIEVEMENTS } from '../content/achievements';
import { COSMETICS, type CosmeticDef } from '../content/cosmetics';
import { MAX_MISCHIEF } from '../engine/mischief';
import type { GameState } from '../engine/state';
import type { UnlockDef } from '../engine/types';
import type { Profile } from '../save/save';

/** Fish per source, `docs/SPEC.md` §6. */
const FISH = { floors: 1, elites: 5, bosses: 10 } as const;
/** Fish per new achievement, paid when it is earned. */
export const ACHIEVEMENT_FISH = 20;

export interface Payout {
  lines: PayoutLine[];
  total: number;
}

export interface PayoutLine {
  source: keyof typeof FISH;
  count: number;
  fish: number;
}

/** What the Run in `state` is worth, line by line. Won, lost and abandoned Runs pay alike. */
export function payout(state: GameState): Payout {
  const { run } = state;
  if (!run) return { lines: [], total: 0 };
  const counts = {
    floors: (run.act - 1) * run.map.length + (run.position?.floor ?? 0),
    elites: run.elites,
    bosses: run.bosses,
  };
  const lines = (Object.keys(FISH) as PayoutLine['source'][]).map((source) => ({
    source,
    count: counts[source],
    fish: counts[source] * FISH[source],
  }));
  return { lines, total: lines.reduce((sum, line) => sum + line.fish, 0) };
}

/** The level a won Run opens: the next one, when it was played at the highest open level. Else null. */
export function openedLevel(profile: Profile, state: GameState): number | null {
  const { run } = state;
  return run?.outcome === 'won' && run.mischief === profile.openLevel && run.mischief < MAX_MISCHIEF
    ? run.mischief + 1
    : null;
}

/** The profile after the Run in `state` ends. The caller pays each Run once. */
export const payRun = (profile: Profile, state: GameState): Profile => ({
  ...profile,
  fish: profile.fish + payout(state).total,
  // An abandoned Run does not count as a finished one: the first-Run suggestion stays.
  finishedRun: profile.finishedRun || !!state.run?.outcome,
  openLevel: openedLevel(profile, state) ?? profile.openLevel,
});

/** Buys `unlock`: takes its price once. A bought one, or one the Fish cannot cover, changes nothing. */
export const buyUnlock = (profile: Profile, unlock: UnlockDef): Profile =>
  profile.unlocks.includes(unlock.id) || profile.fish < unlock.price
    ? profile
    : { ...profile, fish: profile.fish - unlock.price, unlocks: [...profile.unlocks, unlock.id] };

export const unlockedCosmetic = (profile: Profile, cosmetic: CosmeticDef) =>
  profile.achievements.includes(cosmetic.achievement);

/** Turns a cosmetic on or off. A locked one changes nothing; a card back replaces the one in use. */
export function toggleCosmetic(profile: Profile, id: string): Profile {
  const cosmetic = COSMETICS.find((c) => c.id === id);
  if (!cosmetic || !unlockedCosmetic(profile, cosmetic)) return profile;
  const on = profile.cosmetics.includes(id);
  const kept = profile.cosmetics.filter(
    (other) =>
      other !== id &&
      (cosmetic.slot !== 'back' || COSMETICS.find((c) => c.id === other)?.slot !== 'back'),
  );
  return { ...profile, cosmetics: on ? kept : [...kept, id] };
}

/** The colors won with so far: the profile's, plus the party if `after` is the moment its Run was won. */
const colorsWonWith = (profile: Profile, before: GameState, after: GameState) => {
  if (after.run?.outcome !== 'won' || before.run?.outcome === 'won') return profile.wonWith;
  const merged = [...new Set([...profile.wonWith, ...after.run.cats.map((cat) => cat.color)])];
  return merged.length === profile.wonWith.length ? profile.wonWith : merged;
};

/** The events met so far: the profile's, plus the ones of the Run in `after`. */
const eventsSeen = (profile: Profile, after: GameState) => {
  const merged = [...new Set([...profile.seenEvents, ...(after.run?.seenEvents ?? [])])];
  return merged.length === profile.seenEvents.length ? profile.seenEvents : merged;
};

/** The achievements the step from `before` to `after` earns for the first time. */
export function newAchievements(profile: Profile, before: GameState, after: GameState): string[] {
  const wonWith = colorsWonWith(profile, before, after);
  const seenEvents = eventsSeen(profile, after);
  return ACHIEVEMENTS.filter(
    (a) => !profile.achievements.includes(a.id) && a.check({ before, after, wonWith, seenEvents }),
  ).map((a) => a.id);
}

/** Records the colors of a won Run and the events met, and pays each new achievement once. The same profile when nothing is new. */
export function earn(profile: Profile, before: GameState, after: GameState): Profile {
  const ids = newAchievements(profile, before, after);
  const wonWith = colorsWonWith(profile, before, after);
  const seenEvents = eventsSeen(profile, after);
  return ids.length === 0 && wonWith === profile.wonWith && seenEvents === profile.seenEvents
    ? profile
    : {
        ...profile,
        wonWith,
        seenEvents,
        achievements: [...profile.achievements, ...ids],
        fish: profile.fish + ids.length * ACHIEVEMENT_FISH,
      };
}
