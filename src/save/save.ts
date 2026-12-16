// The Run and the profile in `localStorage`. Loading never throws: bad data is null.

import { MAX_MISCHIEF } from '../engine/mischief';
import type { GameState } from '../engine/state';
import { COLORS, type Color } from '../engine/types';
import { migrate, SAVE_VERSION } from './migrations';

export const RUN_KEY = 'cwc:run';
export const PROFILE_KEY = 'cwc:profile';

/** The part of `Storage` the game uses, so tests need no browser. */
export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface Profile {
  settings: { language?: 'en' | 'es' };
  /** Set once any Run has ended, won or lost; old profiles lack it, which means not yet. */
  finishedRun?: boolean;
  /** The currency Runs pay; see `src/progress`. */
  fish: number;
  /** Ids of the unlocks bought; each joins the pools from the next Run on. */
  unlocks: string[];
  /** The highest Mischief level a win has opened; 0 hides the selector. */
  openLevel: number;
  /** The level chosen for the last Run. */
  lastLevel: number;
  /** Ids of the achievements earned; each paid its Fish once. */
  achievements: string[];
  /** The colors any won Run had in its party, for Rainbow. */
  wonWith: Color[];
  /** Ids of the events any Run met, for Explorer. */
  seenEvents: string[];
  /** Ids of the cosmetics turned on. */
  cosmetics: string[];
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isArray = (value: unknown, check: (item: unknown) => boolean) =>
  Array.isArray(value) && value.every(check);
const isNumber = (value: unknown) => typeof value === 'number' && Number.isFinite(value);
const isString = (value: unknown) => typeof value === 'string';
const orNull = (check: (value: unknown) => boolean) => (value: unknown) =>
  value === null || check(value);
const isOutcome = orNull((value) => value === 'won' || value === 'lost');

const STREAMS = ['shuffle', 'ai', 'loot', 'map'];
const isStreams = (value: unknown) =>
  isObject(value) &&
  STREAMS.every(
    (name) => isArray(value[name], isNumber) && (value[name] as unknown[]).length === 4,
  );

const isUnit = (value: unknown) =>
  isObject(value) && isNumber(value.hp) && isNumber(value.maxHp) && isObject(value.statuses);
const isFight = (value: unknown) =>
  isObject(value) &&
  isArray(value.cats, isUnit) &&
  isArray(value.enemies, isUnit) &&
  [value.drawPile, value.hand, value.discardPile].every((pile) => isArray(pile, isString)) &&
  [value.energy, value.turn, value.actions, value.extraDamage].every(isNumber) &&
  typeof value.revive === 'boolean' &&
  typeof value.lostHp === 'boolean' &&
  [value.cardDamage, value.bestHit].every(isNumber) &&
  // A Scry choice covers 1 or more cards that are in the draw pile.
  orNull(
    (n) =>
      Number.isInteger(n) &&
      (n as number) >= 1 &&
      (n as number) <= (value.drawPile as unknown[]).length,
  )(value.scry) &&
  isOutcome(value.outcome);
const isRun = (value: unknown) =>
  isObject(value) &&
  [
    value.act,
    value.gold,
    value.removals,
    value.elites,
    value.bosses,
    value.mischief,
    value.falls,
    value.playMs,
  ].every(isNumber) &&
  isArray(value.unlocks, isString) &&
  isArray(value.earned, isString) &&
  isArray(value.cats, (cat) => isObject(cat) && isNumber(cat.hp) && isNumber(cat.maxHp)) &&
  [value.deck, value.relics, value.seenEvents].every((list) => isArray(list, isString)) &&
  isArray(value.map, (floor) =>
    isArray(floor, (node) => isObject(node) && isArray(node.next, isNumber)),
  ) &&
  isArray(value.visited, isNumber) &&
  orNull(isString)(value.event) &&
  orNull(isObject)(value.eventResult) &&
  typeof value.inNode === 'boolean' &&
  isOutcome(value.outcome);

const isGameState = (value: unknown): value is GameState =>
  isObject(value) && isStreams(value.streams) && orNull(isFight)(value.fight) && isRun(value.run);
const isProfile = (value: unknown): value is Profile =>
  isObject(value) &&
  isObject(value.settings) &&
  isNumber(value.fish) &&
  (value.fish as number) >= 0 &&
  [value.openLevel, value.lastLevel].every(
    (level) =>
      Number.isInteger(level) && (level as number) >= 0 && (level as number) <= MAX_MISCHIEF,
  ) &&
  (value.lastLevel as number) <= (value.openLevel as number) &&
  isArray(value.unlocks, isString) &&
  isArray(value.achievements, isString) &&
  isArray(value.wonWith, (color) => COLORS.includes(color as Color)) &&
  isArray(value.seenEvents, isString) &&
  isArray(value.cosmetics, isString) &&
  [undefined, true, false].includes(value.finishedRun as boolean | undefined) &&
  [undefined, 'en', 'es'].includes(value.settings.language as string | undefined);

/** Reads a save, migrates it to the current version and checks its shape. */
function load<T>(storage: SaveStorage, key: string, field: string, valid: (v: unknown) => v is T) {
  try {
    const text = storage.getItem(key);
    const save = text === null ? null : migrate(JSON.parse(text));
    return save && valid(save[field]) ? save[field] : null;
  } catch {
    return null;
  }
}

const write = (storage: SaveStorage, key: string, field: string, value: unknown) =>
  storage.setItem(key, JSON.stringify({ version: SAVE_VERSION, [field]: value }));

/** Saves the active Run; a finished or missing Run clears the save. */
export function saveRun(storage: SaveStorage, state: GameState): void {
  if (!state.run || state.run.outcome) storage.removeItem(RUN_KEY);
  else write(storage, RUN_KEY, 'state', state);
}

export const loadRun = (storage: SaveStorage): GameState | null =>
  load(storage, RUN_KEY, 'state', isGameState);

export const saveProfile = (storage: SaveStorage, profile: Profile) =>
  write(storage, PROFILE_KEY, 'profile', profile);

export const loadProfile = (storage: SaveStorage): Profile | null =>
  load(storage, PROFILE_KEY, 'profile', isProfile);

/** The whole save as one file: the profile and the active Run, if any. */
export interface SaveFile {
  profile: Profile;
  state: GameState | null;
}

export const exportSave = (profile: Profile, state: GameState | null): string =>
  JSON.stringify({ version: SAVE_VERSION, profile, state: state?.run?.outcome ? null : state });

/** An imported file is untrusted: it gets the same migrations and shape checks as a load. Null when invalid. */
export function parseSave(text: string): SaveFile | null {
  try {
    const save = migrate(JSON.parse(text));
    if (!save || !isProfile(save.profile)) return null;
    if (save.state === null || save.state === undefined)
      return { profile: save.profile, state: null };
    return isGameState(save.state) ? { profile: save.profile, state: save.state } : null;
  } catch {
    return null;
  }
}

/** Replaces the profile and the Run in storage with the ones of a parsed file. */
export function applySave(storage: SaveStorage, file: SaveFile): void {
  saveProfile(storage, file.profile);
  if (file.state) saveRun(storage, file.state);
  else storage.removeItem(RUN_KEY);
}
