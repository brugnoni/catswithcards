// Upgrades old saves one version at a time.

/** The version every new save carries. Raise it with a migration whenever the saved shape changes. */
export const SAVE_VERSION = 12;

export interface Envelope {
  version: number;
  [key: string]: unknown;
}

/** `MIGRATIONS[n]` turns a version-n save into version n + 1. */
type Steps = Readonly<Record<number, (save: Envelope) => Envelope>>;
const MIGRATIONS: Steps = {
  // 2: the Run gained `eventResult`.
  1: (save) => {
    const { state } = save as { state?: { run?: object | null } };
    if (!state?.run) return save;
    return { ...save, state: { ...state, run: { ...state.run, eventResult: null } } };
  },
  // 3: the Run gained `relicReward` and the vendor stock gained `relics`.
  2: (save) => {
    const { state } = save as { state?: { run?: { vendor?: object | null } | null } };
    const run = state?.run;
    if (!state || !run) return save;
    const vendor = run.vendor ? { ...run.vendor, relics: [] } : run.vendor;
    return { ...save, state: { ...state, run: { ...run, relicReward: null, vendor } } };
  },
  // 4: the Run gained `treasure`.
  3: (save) => {
    const { state } = save as { state?: { run?: object | null } };
    if (!state?.run) return save;
    return { ...save, state: { ...state, run: { ...state.run, treasure: null } } };
  },
  // 5: the fight gained `scry`.
  4: (save) => {
    const { state } = save as { state?: { fight?: object | null } };
    if (!state?.fight) return save;
    return { ...save, state: { ...state, fight: { ...state.fight, scry: null } } };
  },
  // 6: the Run gained `elites` and `bosses`; the profile gained `fish`.
  5: (save) => {
    const { state } = save as { state?: { run?: object | null } };
    if (state?.run)
      return { ...save, state: { ...state, run: { ...state.run, elites: 0, bosses: 0 } } };
    const { profile } = save as { profile?: object };
    return profile ? { ...save, profile: { ...profile, fish: 0 } } : save;
  },
  // 7: the Run gained `unlocks`; the profile gained `unlocks`.
  6: (save) => {
    const { state } = save as { state?: { run?: object | null } };
    if (state?.run) return { ...save, state: { ...state, run: { ...state.run, unlocks: [] } } };
    const { profile } = save as { profile?: object };
    return profile ? { ...save, profile: { ...profile, unlocks: [] } } : save;
  },
  // 8: the Run gained `mischief` and its fight `extraDamage` and `revive`; the profile gained `openLevel` and `lastLevel`.
  7: (save) => {
    // An exported file holds the profile and the Run together, so both parts are upgraded.
    const { state, profile } = save as {
      state?: { run?: object | null; fight?: object | null };
      profile?: object;
    };
    let next = save;
    if (state?.run) {
      const fight = state.fight ? { ...state.fight, extraDamage: 0, revive: true } : state.fight;
      next = { ...next, state: { ...state, fight, run: { ...state.run, mischief: 0 } } };
    }
    return profile ? { ...next, profile: { ...profile, openLevel: 0, lastLevel: 0 } } : next;
  },
  // 9: the profile gained `achievements` and `wonWith`; Runs before v0.6 never count.
  8: (save) => {
    const { profile } = save as { profile?: object };
    return profile ? { ...save, profile: { ...profile, achievements: [], wonWith: [] } } : save;
  },
  // 10: the Run gained `falls`, `playMs` and `earned`, its fight `lostHp`, `cardDamage` and `bestHit`; the profile gained `seenEvents`.
  9: (save) => {
    const { state, profile } = save as {
      state?: { run?: object | null; fight?: object | null };
      profile?: object;
    };
    let next = save;
    if (state?.run) {
      const fight = state.fight
        ? { ...state.fight, lostHp: false, cardDamage: 0, bestHit: 0 }
        : state.fight;
      const run = { ...state.run, falls: 0, playMs: 0, earned: [] };
      next = { ...next, state: { ...state, fight, run } };
    }
    return profile ? { ...next, profile: { ...profile, seenEvents: [] } } : next;
  },
  // 11: the profile gained `cosmetics`.
  10: (save) => {
    const { profile } = save as { profile?: object };
    return profile ? { ...save, profile: { ...profile, cosmetics: [] } } : save;
  },
  // 12: the profile gained `volume` and `muted`.
  11: (save) => {
    const { profile } = save as { profile?: object };
    const volume = { master: 0.8, music: 0.5, effects: 0.8 };
    return profile ? { ...save, profile: { ...profile, volume, muted: false } } : save;
  },
};

/** The save at the current version, or null when it is newer than this game or a step is missing. */
/** `current` and `steps` are parameters so the stepping can be tested before a real migration exists. */
export function migrate(
  data: unknown,
  current = SAVE_VERSION,
  steps: Steps = MIGRATIONS,
): Envelope | null {
  if (typeof data !== 'object' || data === null) return null;
  let save = data as Envelope;
  if (!Number.isInteger(save.version) || save.version < 1 || save.version > current) return null;
  while (save.version < current) {
    const step = steps[save.version];
    if (!step) return null;
    save = { ...step(save), version: save.version + 1 };
  }
  return save;
}
