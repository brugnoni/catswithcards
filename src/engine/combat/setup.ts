import { nextInt, shuffle } from '../rng';
import type { EnemyState, GameState } from '../state';
import type { CardId, Color, ContentSet } from '../types';
import { announceIntents } from './enemy';
import { startTurn } from './turn';

/** By party size: HP multiplier and copies per cat of the basic attack, basic block and signature. */
const PARTY = {
  1: { hp: 2.5, attack: 5, block: 4, signature: 3 },
  2: { hp: 1.6, attack: 3, block: 2, signature: 1 },
  3: { hp: 1, attack: 2, block: 1, signature: 1 },
} as const;

export function startFight(
  state: GameState,
  party: readonly Color[],
  encounterId: string,
  content: ContentSet,
): GameState {
  const size = PARTY[party.length as keyof typeof PARTY];
  const defs = party.flatMap((color) => content.cats.find((cat) => cat.color === color) ?? []);
  const encounter = content.encounters.find((e) => e.id === encounterId);
  if (!size || new Set(party).size !== party.length || defs.length !== party.length || !encounter)
    return state;

  const deck = defs.flatMap((cat) => [
    ...Array<CardId>(size.attack).fill(cat.basicAttack),
    ...Array<CardId>(size.block).fill(cat.basicBlock),
    ...Array<CardId>(size.signature).fill(cat.signature),
  ]);
  const [drawPile, shuffled] = shuffle(state.streams, 'shuffle', deck);
  let streams = shuffled;
  const enemies: EnemyState[] = encounter.enemies.map((id) => {
    const def = content.enemies.find((enemy) => enemy.id === id);
    if (!def) throw new Error(`encounter ${encounterId}: unknown enemy "${id}"`);
    let hp: number;
    [hp, streams] = nextInt(streams, 'ai', def.hp.min, def.hp.max);
    return { id, hp, maxHp: hp, block: 0, statuses: {}, intent: null, phase: '', step: 0 };
  });
  const cats = defs.map(({ color, baseHp }) => {
    const maxHp = Math.floor(baseHp * size.hp);
    return { color, hp: maxHp, maxHp, block: 0, statuses: {} };
  });

  const started = startTurn({
    streams,
    fight: {
      cats,
      enemies,
      drawPile,
      hand: [],
      discardPile: [],
      energy: 0,
      turn: 0,
      actions: 0,
      extraEnergy: 0,
      extraDraws: 0,
      outcome: null,
    },
  });
  return announceIntents(started, content);
}
