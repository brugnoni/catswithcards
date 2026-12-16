import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from '../engine/apply';
import { createGame, type GameState } from '../engine/state';
import { migrate, SAVE_VERSION, type Envelope } from './migrations';
import {
  applySave,
  DEFAULT_AUDIO,
  exportSave,
  loadProfile,
  loadRun,
  parseSave,
  PROFILE_KEY,
  RUN_KEY,
  saveProfile,
  saveRun,
  type Profile,
  type SaveStorage,
} from './save';

const memory = (items: Record<string, string> = {}): SaveStorage & { items: typeof items } => ({
  items,
  getItem: (key) => items[key] ?? null,
  setItem: (key, value) => void (items[key] = value),
  removeItem: (key) => void delete items[key],
});

const inFight = (): GameState => {
  const run = apply(
    createGame('s'),
    { type: 'startRun', party: ['white', 'green'], seed: 's' },
    content,
  );
  return apply(run, { type: 'chooseNode', column: 0 }, content);
};

describe('run save', () => {
  it('round-trips the state, streams included, so play resumes the same', () => {
    const state = inFight();
    const storage = memory();
    saveRun(storage, state);
    const loaded = loadRun(storage)!;
    expect(loaded).toEqual(state);
    const action = { type: 'endTurn' } as const;
    expect(apply(loaded, action, content)).toEqual(apply(state, action, content));
  });

  it('clears the save when the Run is over or absent', () => {
    const storage = memory();
    const state = inFight();
    saveRun(storage, state);
    saveRun(storage, { ...state, run: { ...state.run!, outcome: 'lost' } });
    expect(storage.items[RUN_KEY]).toBeUndefined();
    saveRun(storage, state);
    saveRun(storage, createGame('x'));
    expect(loadRun(storage)).toBeNull();
  });

  it('returns null for missing data, corrupt JSON and wrong shapes', () => {
    const good = JSON.parse(JSON.stringify({ version: SAVE_VERSION, state: inFight() }));
    const cases: unknown[] = [
      { ...good, state: { ...good.state, streams: {} } },
      { ...good, state: { ...good.state, run: { ...good.state.run, deck: 'no' } } },
      { ...good, state: { ...good.state, run: null } },
      { ...good, version: SAVE_VERSION + 1 },
      { ...good, version: 0 },
      { state: good.state },
      [],
      null,
      7,
    ];
    expect(loadRun(memory())).toBeNull();
    expect(loadRun(memory({ [RUN_KEY]: '{not json' }))).toBeNull();
    for (const data of cases)
      expect(loadRun(memory({ [RUN_KEY]: JSON.stringify(data) }))).toBeNull();
  });

  it('never throws, even when the storage does', () => {
    const broken: SaveStorage = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {},
      removeItem: () => {},
    };
    expect(loadRun(broken)).toBeNull();
    expect(loadProfile(broken)).toBeNull();
  });

  it('upgrades a version-1 Run with the field it lacked', () => {
    const v1 = {
      version: 1,
      state: { ...inFight(), run: { ...inFight().run!, eventResult: undefined } },
    };
    const loaded = loadRun(memory({ [RUN_KEY]: JSON.stringify(v1) }));
    expect(loaded!.run!.eventResult).toBeNull();
  });

  it('upgrades a version-2 Run with relic rewards and vendor relics', () => {
    const old = { ...inFight().run!, vendor: { cards: ['white.paw'], removed: false } };
    const v2 = { version: 2, state: { ...inFight(), run: old } };
    const loaded = loadRun(memory({ [RUN_KEY]: JSON.stringify(v2) }));
    expect(loaded!.run).toMatchObject({ relicReward: null, vendor: { relics: [] } });
  });

  it('upgrades a version-3 Run with the treasure it lacked', () => {
    const v3 = {
      version: 3,
      state: { ...inFight(), run: { ...inFight().run!, treasure: undefined } },
    };
    const loaded = loadRun(memory({ [RUN_KEY]: JSON.stringify(v3) }));
    expect(loaded!.run!.treasure).toBeNull();
  });

  it('upgrades a version-4 fight with the Scry choice it lacked', () => {
    const state = inFight();
    const v4 = { version: 4, state: { ...state, fight: { ...state.fight!, scry: undefined } } };
    const loaded = loadRun(memory({ [RUN_KEY]: JSON.stringify(v4) }));
    expect(loaded!.fight!.scry).toBeNull();
  });

  it('upgrades a version-5 Run with the counts it lacked', () => {
    const state = inFight();
    const v5 = { version: 5, state: { ...state, run: { ...state.run!, elites: undefined } } };
    const loaded = loadRun(memory({ [RUN_KEY]: JSON.stringify(v5) }));
    expect(loaded!.run).toMatchObject({ elites: 0, bosses: 0 });
  });

  it('upgrades a version-5 profile to 0 Fish', () => {
    const v5 = { version: 5, profile: { settings: { language: 'es' }, finishedRun: true } };
    expect(loadProfile(memory({ [PROFILE_KEY]: JSON.stringify(v5) }))).toEqual({
      settings: { language: 'es' },
      finishedRun: true,
      fish: 0,
      unlocks: [],
      openLevel: 0,
      lastLevel: 0,
      achievements: [],
      wonWith: [],
      seenEvents: [],
      cosmetics: [],
      ...DEFAULT_AUDIO,
    });
  });

  it('upgrades a version-6 Run and profile with the unlocks they lacked', () => {
    const state = inFight();
    const v6 = { version: 6, state: { ...state, run: { ...state.run!, unlocks: undefined } } };
    expect(loadRun(memory({ [RUN_KEY]: JSON.stringify(v6) }))!.run!.unlocks).toEqual([]);
    const profile = { version: 6, profile: { settings: {}, fish: 9 } };
    expect(loadProfile(memory({ [PROFILE_KEY]: JSON.stringify(profile) }))).toEqual({
      settings: {},
      fish: 9,
      unlocks: [],
      openLevel: 0,
      lastLevel: 0,
      achievements: [],
      wonWith: [],
      seenEvents: [],
      cosmetics: [],
      ...DEFAULT_AUDIO,
    });
  });

  it('upgrades a version-7 Run with the level and fight fields it lacked', () => {
    const state = inFight();
    const run = { ...state.run!, mischief: undefined };
    const fight = { ...state.fight!, extraDamage: undefined, revive: undefined };
    const loaded = loadRun(
      memory({ [RUN_KEY]: JSON.stringify({ version: 7, state: { ...state, run, fight } }) }),
    )!;
    expect(loaded.run!.mischief).toBe(0);
    expect(loaded.fight).toMatchObject({ extraDamage: 0, revive: true });
  });

  it('imports an exported version-7 file: profile and Run both upgraded', () => {
    const state = inFight();
    const run = { ...state.run!, mischief: undefined };
    const fight = { ...state.fight!, extraDamage: undefined, revive: undefined };
    const v7 = {
      version: 7,
      profile: { settings: {}, fish: 2, unlocks: [] },
      state: { ...state, run, fight },
    };
    const file = parseSave(JSON.stringify(v7));
    expect(file?.profile).toMatchObject({ openLevel: 0, lastLevel: 0 });
    expect(file?.state?.run?.mischief).toBe(0);
  });

  it('upgrades a version-7 profile with the levels it lacked', () => {
    const v7 = { version: 7, profile: { settings: {}, fish: 2, unlocks: [] } };
    expect(loadProfile(memory({ [PROFILE_KEY]: JSON.stringify(v7) }))).toMatchObject({
      openLevel: 0,
      lastLevel: 0,
      achievements: [],
      wonWith: [],
      seenEvents: [],
      cosmetics: [],
      ...DEFAULT_AUDIO,
    });
  });

  it('upgrades a version-8 profile with empty achievements', () => {
    const v8 = {
      version: 8,
      profile: { settings: {}, fish: 2, unlocks: [], openLevel: 0, lastLevel: 0 },
    };
    expect(loadProfile(memory({ [PROFILE_KEY]: JSON.stringify(v8) }))).toMatchObject({
      achievements: [],
      wonWith: [],
      seenEvents: [],
      cosmetics: [],
      ...DEFAULT_AUDIO,
    });
  });

  it('upgrades a version-9 Run and profile with play time, falls and events seen', () => {
    const state = inFight();
    const drop = (object: object, keys: string[]) =>
      Object.fromEntries(Object.entries(object).filter(([key]) => !keys.includes(key)));
    const run = drop(state.run!, ['falls', 'playMs', 'earned']);
    const fight = drop(state.fight!, ['lostHp', 'cardDamage', 'bestHit']);
    const v9 = {
      version: 9,
      state: { ...state, run, fight },
      profile: {
        settings: {},
        fish: 2,
        unlocks: [],
        openLevel: 0,
        lastLevel: 0,
        achievements: [],
        wonWith: [],
      },
    };
    const file = parseSave(JSON.stringify(v9));
    expect(file?.state?.run).toMatchObject({ falls: 0, playMs: 0, earned: [] });
    expect(file?.state?.fight).toMatchObject({ lostHp: false, cardDamage: 0, bestHit: 0 });
    expect(file?.profile.seenEvents).toEqual([]);
  });

  it('rejects a profile with a bad achievement list or color', () => {
    const profile = {
      settings: {},
      fish: 0,
      unlocks: [],
      openLevel: 0,
      lastLevel: 0,
      seenEvents: [],
      cosmetics: [],
      ...DEFAULT_AUDIO,
    };
    for (const extra of [
      { achievements: [1], wonWith: [] },
      { achievements: [], wonWith: ['purple'] },
      { achievements: [] },
    ]) {
      const bad = { version: SAVE_VERSION, profile: { ...profile, ...extra } };
      expect(loadProfile(memory({ [PROFILE_KEY]: JSON.stringify(bad) }))).toBeNull();
    }
  });

  it('rejects a profile with negative or missing Fish', () => {
    for (const fish of [-1, undefined, '3']) {
      const bad = { version: SAVE_VERSION, profile: { settings: {}, fish } };
      expect(loadProfile(memory({ [PROFILE_KEY]: JSON.stringify(bad) }))).toBeNull();
    }
  });

  it('resumes a fight in the middle of a Scry choice', () => {
    const state = inFight();
    const open = { ...state, fight: { ...state.fight!, scry: 2 } };
    const storage = memory();
    saveRun(storage, open);
    expect(loadRun(storage)).toEqual(open);
  });

  it('rejects a saved Scry choice that does not fit the draw pile', () => {
    const state = inFight();
    for (const scry of [0, -1, 1.5, state.fight!.drawPile.length + 1]) {
      const bad = { ...state, fight: { ...state.fight!, scry } };
      const storage = memory();
      storage.setItem(RUN_KEY, JSON.stringify({ version: SAVE_VERSION, state: bad }));
      expect(loadRun(storage)).toBeNull();
    }
  });

  const fixtures = import.meta.glob<unknown>('./fixtures/*.json', {
    eager: true,
    import: 'default',
  });
  it.each(Object.entries(fixtures))('loads the fixture %s', (_name, data) => {
    expect(loadRun(memory({ [RUN_KEY]: JSON.stringify(data) }))).not.toBeNull();
  });
});

describe('profile save', () => {
  it('round-trips the settings and rejects other shapes', () => {
    const storage = memory();
    saveProfile(storage, {
      settings: { language: 'es' },
      fish: 3,
      unlocks: [],
      openLevel: 0,
      lastLevel: 0,
      achievements: [],
      wonWith: [],
      seenEvents: [],
      cosmetics: [],
      ...DEFAULT_AUDIO,
    });
    expect(loadProfile(storage)).toEqual({
      settings: { language: 'es' },
      fish: 3,
      unlocks: [],
      openLevel: 0,
      lastLevel: 0,
      achievements: [],
      wonWith: [],
      seenEvents: [],
      cosmetics: [],
      ...DEFAULT_AUDIO,
    });
    saveProfile(storage, {
      settings: {},
      finishedRun: true,
      fish: 0,
      unlocks: [],
      openLevel: 0,
      lastLevel: 0,
      achievements: [],
      wonWith: [],
      seenEvents: [],
      cosmetics: [],
      ...DEFAULT_AUDIO,
    });
    expect(loadProfile(storage)).toEqual({
      settings: {},
      finishedRun: true,
      fish: 0,
      unlocks: [],
      openLevel: 0,
      lastLevel: 0,
      achievements: [],
      wonWith: [],
      seenEvents: [],
      cosmetics: [],
      ...DEFAULT_AUDIO,
    });
    expect(
      loadProfile(
        memory({
          [PROFILE_KEY]: JSON.stringify({
            version: SAVE_VERSION,
            profile: {
              settings: {},
              finishedRun: 'yes',
              fish: 0,
              unlocks: [],
              openLevel: 0,
              lastLevel: 0,
              achievements: [],
              wonWith: [],
              seenEvents: [],
              cosmetics: [],
              ...DEFAULT_AUDIO,
            },
          }),
        }),
      ),
    ).toBeNull();
    for (const profile of [{ settings: { language: 'fr' } }, { settings: 3 }, null])
      expect(
        loadProfile(memory({ [PROFILE_KEY]: JSON.stringify({ version: 1, profile }) })),
      ).toBeNull();
  });
});

describe('migrate', () => {
  it('keeps a current save and rejects unknown versions', () => {
    const save = { version: SAVE_VERSION, x: 1 };
    expect(migrate(save)).toEqual(save);
    expect(migrate({ version: SAVE_VERSION + 1 })).toBeNull();
    expect(migrate({ version: 1.5 })).toBeNull();
  });

  it('upgrades step by step and fails when a step is missing', () => {
    const steps = {
      1: (save: Envelope) => ({ ...save, a: true }),
      2: (save: Envelope) => ({ ...save, b: true }),
    };
    expect(migrate({ version: 1 }, 3, steps)).toEqual({ version: 3, a: true, b: true });
    expect(migrate({ version: 2 }, 3, steps)).toEqual({ version: 3, b: true });
    expect(migrate({ version: 1 }, 3, { 1: steps[1] })).toBeNull();
  });
});

describe('profile audio settings', () => {
  const v11 = {
    settings: { language: 'en' },
    fish: 7,
    unlocks: [],
    openLevel: 0,
    lastLevel: 0,
    achievements: [],
    wonWith: [],
    seenEvents: [],
    cosmetics: [],
  };

  it('gives a version 11 profile the default volumes, unmuted', () => {
    const storage = memory({ [PROFILE_KEY]: JSON.stringify({ version: 11, profile: v11 }) });
    expect(loadProfile(storage)).toEqual({ ...v11, ...DEFAULT_AUDIO });
    expect(parseSave(JSON.stringify({ version: 11, profile: v11, state: null }))?.profile).toEqual({
      ...v11,
      ...DEFAULT_AUDIO,
    });
  });

  it('keeps saved volumes and the mute switch', () => {
    const saved = { ...v11, volume: { master: 0.1, music: 0, effects: 1 }, muted: true };
    const storage = memory();
    saveProfile(storage, saved as Profile);
    expect(loadProfile(storage)).toEqual(saved);
  });

  it.each([Number.NaN, 5, -1, '0.5', null])(
    'falls back to the default for the volume %s',
    (bad) => {
      const volume = { master: 0.3, music: bad, effects: bad };
      const storage = memory({
        [PROFILE_KEY]: JSON.stringify({
          version: SAVE_VERSION,
          profile: { ...v11, volume, muted: 'yes' },
        }),
      });
      expect(loadProfile(storage)).toEqual({
        ...v11,
        volume: { master: 0.3, music: 0.5, effects: 0.8 },
        muted: false,
      });
    },
  );
});

describe('export and import', () => {
  const profile = {
    settings: { language: 'es' as const },
    fish: 12,
    unlocks: ['friendlyNeighbors'],
    openLevel: 2,
    lastLevel: 1,
    achievements: ['firstPounce'],
    wonWith: ['white' as const],
    seenEvents: [],
    cosmetics: [],
    ...DEFAULT_AUDIO,
  };

  it('gives the same save after export, clearing and import', () => {
    const state = inFight();
    const file = parseSave(exportSave(profile, state))!;
    const storage = memory();
    applySave(storage, file);
    expect(loadProfile(storage)).toEqual(profile);
    expect(loadRun(storage)).toEqual(state);
  });

  it('drops the active Run when the file has none', () => {
    const storage = memory();
    saveRun(storage, inFight());
    applySave(storage, parseSave(exportSave(profile, null))!);
    expect(loadRun(storage)).toBeNull();
    expect(loadProfile(storage)).toEqual(profile);
  });

  it('imports a file from an older version', () => {
    const old = JSON.stringify({ version: 5, profile: { settings: {} } });
    expect(parseSave(old)?.profile).toEqual({
      settings: {},
      fish: 0,
      unlocks: [],
      openLevel: 0,
      lastLevel: 0,
      achievements: [],
      wonWith: [],
      seenEvents: [],
      cosmetics: [],
      ...DEFAULT_AUDIO,
    });
  });

  it('keeps unlock ids this game does not know', () => {
    const file = parseSave(exportSave({ ...profile, unlocks: ['someFutureUnlock'] }, null));
    expect(file?.profile.unlocks).toEqual(['someFutureUnlock']);
  });

  it.each([
    ['broken JSON', '{"version":'],
    ['a wrong shape', JSON.stringify({ version: SAVE_VERSION, profile: { fish: 'many' } })],
    ['a wrong Run', JSON.stringify({ version: SAVE_VERSION, profile, state: { run: 1 } })],
    ['a newer version', JSON.stringify({ version: SAVE_VERSION + 1, profile })],
    ['a non-object', '[1]'],
  ])('rejects %s', (_name, text) => {
    expect(parseSave(text)).toBeNull();
  });
});
