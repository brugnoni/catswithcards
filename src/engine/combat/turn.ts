import { shuffle } from '../rng';
import type { FightingState } from '../state';
import type { CardDef, CardId, ContentSet } from '../types';

const ENERGY = 3;
const DRAW = 5;
const HAND_LIMIT = 10;

export function cardDef(content: ContentSet, id: CardId): CardDef {
  const card = content.cards.find((c) => c.id === id);
  if (!card) throw new Error(`unknown card "${id}"`);
  return card;
}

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
  return { streams, fight: { ...state.fight, drawPile, hand, discardPile } };
}

export function startTurn(state: FightingState): FightingState {
  const { fight } = state;
  const cats = fight.cats.map((cat) => ({ ...cat, block: 0 }));
  return drawCards(
    {
      ...state,
      fight: {
        ...fight,
        cats,
        energy: ENERGY,
        turn: fight.turn + 1,
        actions: 0,
        extraEnergy: 0,
        extraDraws: 0,
      },
    },
    DRAW,
  );
}

/** Filled by the enemy intents ticket (#8). */
function resolveEnemyTurn(state: FightingState): FightingState {
  return state;
}

export function endTurn(state: FightingState, content: ContentSet): FightingState {
  const retained = (id: CardId) => cardDef(content, id).keywords.includes('retain');
  const { fight } = state;
  const hand = fight.hand.filter(retained);
  const discardPile = [...fight.discardPile, ...fight.hand.filter((id) => !retained(id))];
  return startTurn(resolveEnemyTurn({ ...state, fight: { ...fight, hand, discardPile } }));
}
