import { enrageTurn } from '../mischief';
import { fireRelics, passive } from '../relics';
import { shuffle } from '../rng';
import type { FightingState } from '../state';
import { cardDef } from '../run/upgrade';
import type { CardId, ContentSet } from '../types';
import { announceIntents, resolveEnemyTurn } from './enemy';
import { settle } from './fall';
import { endCatTurn } from './keywords';

const ENERGY = 3;
const DRAW = 5;
export const HAND_LIMIT = 10;
const ENRAGE_STEP = 2;
const TURN_CAP = 30;

/** Cards past the hand limit go to the discard pile. */
export function drawCards(state: FightingState, count: number): FightingState {
  let { streams } = state;
  let { drawPile, hand, discardPile } = state.fight;
  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0) {
      if (discardPile.length === 0) break;
      [drawPile, streams] = shuffle(streams, 'shuffle', discardPile);
      discardPile = [];
    }
    const [card, ...rest] = drawPile as [CardId, ...CardId[]];
    drawPile = rest;
    if (hand.length < HAND_LIMIT) hand = [...hand, card];
    else discardPile = [...discardPile, card];
  }
  return { ...state, streams, fight: { ...state.fight, drawPile, hand, discardPile } };
}

/** The energy a cat party gets each turn. */
export const turnEnergy = (state: FightingState, content: ContentSet): number =>
  ENERGY + passive(state.run?.relics ?? [], content, 'extraEnergy');

export function startTurn(state: FightingState, content: ContentSet): FightingState {
  const { fight } = state;
  const relics = state.run?.relics ?? [];
  // Bark keeps the block through this turn start once, then ends.
  const cats = fight.cats.map(({ statuses: { bark, ...statuses }, ...cat }) =>
    bark ? { ...cat, statuses } : { ...cat, statuses, block: 0 },
  );
  const drawn = drawCards(
    {
      ...state,
      fight: {
        ...fight,
        cats,
        energy: turnEnergy(state, content),
        turn: fight.turn + 1,
        actions: 0,
        extraEnergy: 0,
        extraDraws: 0,
      },
    },
    DRAW + passive(relics, content, 'extraDraw'),
  );
  return fireRelics(drawn, 'startOfTurn', content);
}

export function endTurn(ended: FightingState, content: ContentSet): FightingState {
  const state = fireRelics(ended, 'endOfTurn', content);
  if (state.fight.outcome) return state;
  const retained = (id: CardId) => cardDef(content, id).keywords.includes('retain');
  const { fight } = state;
  const hand = fight.hand.filter(retained);
  const discardPile = [...fight.discardPile, ...fight.hand.filter((id) => !retained(id))];
  const cats = fight.cats.map(endCatTurn);
  const acted = settle(
    resolveEnemyTurn({ ...state, fight: { ...fight, cats, hand, discardPile } }),
    content,
  );
  if (acted.fight.outcome) return acted;
  const next = startTurn(acted, content);

  const enemies =
    next.fight.turn < enrageTurn(state.run?.mischief ?? 0)
      ? next.fight.enemies
      : next.fight.enemies.map((enemy) => {
          const enraged = (enemy.statuses.enraged ?? 0) + ENRAGE_STEP;
          return { ...enemy, statuses: { ...enemy.statuses, enraged } };
        });
  const outcome = next.fight.turn >= TURN_CAP ? 'lost' : next.fight.outcome;
  return announceIntents({ ...next, fight: { ...next.fight, enemies, outcome } }, content);
}
