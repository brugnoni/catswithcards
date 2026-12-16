import { extraDamage, revivesAfterFight, scaleHp } from '../mischief';
import { nextInt, shuffle } from '../rng';
import type { EnemyState, GameState, Run } from '../state';
import type { CardId, Color, ContentSet, EncounterDef } from '../types';
import { announceIntents } from './enemy';
import { fireRelics } from '../relics';
import { startTurn } from './turn';

/** By party size: HP multiplier and copies per cat of the basic attack, basic block and signature. */
const PARTY = {
  1: { hp: 2.6, attack: 5, block: 4, signature: 3 },
  2: { hp: 1.5, attack: 3, block: 2, signature: 1 },
  3: { hp: 1.25, attack: 2, block: 1, signature: 1 },
} as const;

/** The cats and the deck a party starts with, or null for an invalid party. */
export function startingParty(party: readonly Color[], content: ContentSet) {
  const size = PARTY[party.length as keyof typeof PARTY];
  const defs = party.flatMap((color) => content.cats.find((cat) => cat.color === color) ?? []);
  if (!size || new Set(party).size !== party.length || defs.length !== party.length) return null;

  const deck = defs.flatMap((cat) => [
    ...Array<CardId>(size.attack).fill(cat.basicAttack),
    ...Array<CardId>(size.block).fill(cat.basicBlock),
    ...Array<CardId>(size.signature).fill(cat.signature),
  ]);
  const cats = defs.map(({ color, baseHp }) => {
    const maxHp = Math.floor(baseHp * size.hp);
    return { color, hp: maxHp, maxHp };
  });
  return { cats, deck };
}

export function startFight(
  state: GameState,
  party: readonly Color[],
  encounterId: string,
  content: ContentSet,
): GameState {
  const start = startingParty(party, content);
  const encounter = content.encounters.find((e) => e.id === encounterId);
  return start && encounter ? beginFight(state, start, encounter, content) : state;
}

export function beginFight(
  state: GameState,
  {
    cats: party,
    deck,
    mischief = 0,
    act = 1,
  }: Pick<Run, 'cats' | 'deck'> & Partial<Pick<Run, 'mischief' | 'act'>>,
  encounter: EncounterDef,
  content: ContentSet,
): GameState {
  const [drawPile, shuffled] = shuffle(state.streams, 'shuffle', deck);
  let streams = shuffled;
  const enemies: EnemyState[] = encounter.enemies.map((id) => {
    const def = content.enemies.find((enemy) => enemy.id === id);
    if (!def) throw new Error(`encounter ${encounter.id}: unknown enemy "${id}"`);
    let hp: number;
    [hp, streams] = nextInt(streams, 'ai', def.hp.min, def.hp.max);
    hp = scaleHp(hp, mischief, encounter.kind, act);
    return { id, hp, maxHp: hp, block: 0, statuses: {}, intent: null, phase: '', step: 0 };
  });
  const cats = party.map((cat) => ({ ...cat, block: 0, statuses: {} }));

  const turnOne = startTurn(
    {
      ...state,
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
        scry: null,
        extraDamage: encounter.kind === 'fight' ? extraDamage(mischief) : 0,
        revive: revivesAfterFight(mischief),
        lostHp: false,
        cardDamage: 0,
        bestHit: 0,
        outcome: null,
      },
    },
    content,
  );
  return announceIntents(fireRelics(turnOne, 'startOfFight', content), content);
}
