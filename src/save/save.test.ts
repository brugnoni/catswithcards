import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from '../engine/apply';
import { createGame, type GameState } from '../engine/state';
import { migrate, SAVE_VERSION, type Envelope } from './migrations';
import {
  loadProfile,
  loadRun,
  PROFILE_KEY,
  RUN_KEY,
  saveProfile,
  saveRun,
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
    saveProfile(storage, { settings: { language: 'es' } });
    expect(loadProfile(storage)).toEqual({ settings: { language: 'es' } });
    saveProfile(storage, { settings: {}, finishedRun: true });
    expect(loadProfile(storage)).toEqual({ settings: {}, finishedRun: true });
    expect(
      loadProfile(
        memory({
          [PROFILE_KEY]: JSON.stringify({
            version: SAVE_VERSION,
            profile: { settings: {}, finishedRun: 'yes' },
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
