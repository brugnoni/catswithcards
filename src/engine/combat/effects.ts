// What playing a card does: targets, effect ops and the per-turn caps.

import type { CatState, EnemyState, Fight, FightingState, Statuses } from '../state';
import { shuffle } from '../rng';
import type { CardDef, ContentSet, Effect } from '../types';
import { dealt, hit } from './damage';
import { canPlay, settle } from './fall';
import { cardDef } from '../run/upgrade';
import { canDelay } from './enemy';
import { drawCards, HAND_LIMIT } from './turn';

const ACTION_CAP = 60;
const EXTRA_ENERGY_CAP = 2;
const EXTRA_DRAW_CAP = 10;

/** Indexes of the standing units a card reaches, or null when the chosen target is not one. */
function pick(
  units: readonly { hp: number }[],
  all: boolean,
  target: number | undefined,
  fallback: number,
): number[] | null {
  const standing = units.flatMap((unit, i) => (unit.hp > 0 ? [i] : []));
  if (all) return standing;
  const chosen = target ?? (standing.includes(fallback) ? fallback : standing[0]);
  return chosen !== undefined && standing.includes(chosen) ? [chosen] : null;
}

/** The indexes a card's effects apply to. */
interface Reach {
  owner: number;
  enemies: readonly number[];
  /** Who gets block, heal and statuses. */
  cats: readonly number[];
  /** Who gets Grow and Taunt. */
  self: readonly number[];
}

/** What a card costs now: Focus takes 1 off the next card, down to 0. */
export function costOf(fight: Fight, card: CardDef): number {
  const focus = fight.cats.reduce((sum, cat) => sum + (cat.statuses.focus ?? 0), 0);
  return Math.max(0, card.cost - focus);
}

/**
 * `target` is an index into the enemies or the cats, as the card's target says. Without it an
 * `ally` card goes to its owner and an `enemy` card to the first standing enemy.
 */
export function playCard(
  state: FightingState,
  handIndex: number,
  target: number | undefined,
  content: ContentSet,
): FightingState | null {
  const { fight } = state;
  const id = fight.hand[handIndex];
  if (id === undefined || fight.actions >= ACTION_CAP) return null;
  const card = cardDef(content, id);
  if (card.type === 'curse' || costOf(fight, card) > fight.energy) return null;
  if (!canPlay(fight.cats, card)) return null;

  // shortcut: a multicolor card is owned by its first color, until HP costs let the player pick.
  // A colorless card goes to the first standing cat.
  const owner = fight.cats.findIndex((cat) =>
    card.colors.length > 0 ? cat.color === card.colors[0] : cat.hp > 0,
  );
  const onEnemies = card.target === 'enemy' || card.target === 'allEnemies';
  const targets = onEnemies
    ? pick(fight.enemies, card.target === 'allEnemies', target, 0)
    : card.target === 'none'
      ? []
      : pick(fight.cats, card.target === 'allAllies', target, owner);
  if (!targets) return null;
  // Delay needs an enemy that can take it; a single target must be one.
  if (card.effects.some((effect) => effect.op === 'delay')) {
    const open = targets.filter((i) => canDelay(fight.enemies[i]!));
    if (open.length === 0 || (card.target === 'enemy' && open.length < targets.length)) return null;
  }

  const rally = card.keywords.includes('rally');
  const ownerStanding = (fight.cats[owner]?.hp ?? 0) > 0 ? [owner] : [];
  // Cat effects of an attack card, or of a card without target, go to the owner.
  const reach: Reach = {
    owner,
    enemies: onEnemies ? targets : [],
    cats: rally
      ? pick(fight.cats, true, undefined, owner)!
      : onEnemies || card.target === 'none'
        ? ownerStanding
        : targets,
    self: rally ? pick(fight.cats, true, undefined, owner)! : ownerStanding,
  };

  let next: FightingState = {
    ...state,
    fight: {
      ...fight,
      actions: fight.actions + 1,
      cardDamage: 0,
      energy: fight.energy - costOf(fight, card),
      // Focus lasts for one card.
      cats: fight.cats.map((cat) => ({ ...cat, statuses: withoutFocus(cat.statuses) })),
      hand: fight.hand.filter((_, i) => i !== handIndex),
    },
  };
  for (const effect of card.effects) next = resolve(next, effect, reach);
  next = {
    ...next,
    fight: { ...next.fight, bestHit: Math.max(next.fight.bestHit, next.fight.cardDamage) },
  };

  // The card joins the discard pile after its effects, so it cannot draw itself.
  const done = settle(
    card.keywords.includes('exhaust')
      ? next
      : { ...next, fight: { ...next.fight, discardPile: [...next.fight.discardPile, id] } },
    content,
  );
  // A finished fight leaves no choice open.
  return done.fight.outcome ? { ...done, fight: { ...done.fight, scry: null } } : done;
}

/** Sends the chosen cards among the scried ones to the discard pile; null for an invalid answer. */
export function answerScry(state: FightingState, discard: readonly number[]): FightingState | null {
  const { fight } = state;
  const count = fight.scry ?? 0;
  const valid =
    count > 0 &&
    new Set(discard).size === discard.length &&
    discard.every((i) => Number.isInteger(i) && i >= 0 && i < count);
  if (!valid) return null;
  const sent = fight.drawPile.filter((_, i) => discard.includes(i));
  return {
    ...state,
    fight: {
      ...fight,
      scry: null,
      drawPile: fight.drawPile.filter((_, i) => !discard.includes(i)),
      discardPile: [...fight.discardPile, ...sent],
    },
  };
}

function withoutFocus(statuses: Statuses): Statuses {
  const { focus, ...rest } = statuses;
  return focus === undefined ? statuses : rest;
}

function resolve(state: FightingState, effect: Effect, reach: Reach): FightingState {
  const { fight } = state;
  if (effect.op === 'draw') {
    const count = Math.min(effect.amount, EXTRA_DRAW_CAP - fight.extraDraws);
    const drawn = drawCards(state, count);
    // The cards a draw takes were the top of the scried ones, so the choice keeps the rest.
    const scry = Math.min((fight.scry ?? 0) - count, drawn.fight.drawPile.length);
    return {
      ...drawn,
      fight: { ...drawn.fight, scry: scry > 0 ? scry : null, extraDraws: fight.extraDraws + count },
    };
  }
  if (effect.op === 'recall') {
    // The played card joins the discard pile after its effects, so it cannot recall itself.
    const count = Math.min(
      effect.amount,
      EXTRA_DRAW_CAP - fight.extraDraws,
      fight.discardPile.length,
      HAND_LIMIT - fight.hand.length,
    );
    if (count <= 0) return state;
    const kept = fight.discardPile.length - count;
    return {
      ...state,
      fight: {
        ...fight,
        hand: [...fight.hand, ...fight.discardPile.slice(kept)],
        discardPile: fight.discardPile.slice(0, kept),
        extraDraws: fight.extraDraws + count,
      },
    };
  }
  if (effect.op === 'scry') {
    // Like a draw, looking at an empty pile first shuffles the discard pile into it.
    let { streams } = state;
    let { drawPile, discardPile } = fight;
    if (drawPile.length === 0) {
      [drawPile, streams] = shuffle(streams, 'shuffle', discardPile);
      discardPile = [];
    }
    const scry = Math.min(effect.amount, drawPile.length) || null;
    return { ...state, streams, fight: { ...fight, drawPile, discardPile, scry } };
  }
  if (effect.op === 'focus') {
    const cats = fight.cats.map((cat, i) =>
      i === reach.owner ? { ...cat, statuses: { ...cat.statuses, focus: 1 } } : cat,
    );
    return { ...state, fight: { ...fight, cats } };
  }
  if (effect.op === 'delay') {
    const enemies = fight.enemies.map((enemy, i) =>
      reach.enemies.includes(i) && canDelay(enemy)
        ? { ...enemy, statuses: { ...enemy.statuses, delay: 1 } }
        : enemy,
    );
    return { ...state, fight: { ...fight, enemies } };
  }
  if (effect.op === 'gainEnergy') {
    const gain = Math.min(effect.amount, EXTRA_ENERGY_CAP - fight.extraEnergy);
    return {
      ...state,
      fight: { ...fight, energy: fight.energy + gain, extraEnergy: fight.extraEnergy + gain },
    };
  }
  if (effect.op === 'discard') {
    // The discarded cards are random, so the player cannot pick the cost.
    const [order, streams] = shuffle(state.streams, 'shuffle', [...fight.hand.keys()]);
    const gone = order.slice(0, effect.amount);
    return {
      ...state,
      streams,
      fight: {
        ...fight,
        hand: fight.hand.filter((_, i) => !gone.includes(i)),
        discardPile: [...fight.discardPile, ...fight.hand.filter((_, i) => gone.includes(i))],
      },
    };
  }

  const on = <T>(units: readonly T[], indexes: readonly number[], change: (unit: T) => T) =>
    units.map((unit, i) => (indexes.includes(i) ? change(unit) : unit));
  const onCats = (indexes: readonly number[], change: (cat: CatState) => CatState) => ({
    ...state,
    fight: { ...fight, cats: on(fight.cats, indexes, change) },
  });
  const onEnemies = (change: (enemy: EnemyState) => EnemyState) => ({
    ...state,
    fight: { ...fight, enemies: on(fight.enemies, reach.enemies, change) },
  });
  /** A hit adds what it deals, block or not, to the card's total (Overkill). */
  const strike = (amountFor: (enemy: EnemyState) => number) => {
    let total = 0;
    const struck = onEnemies((enemy) => {
      const amount = amountFor(enemy);
      total += dealt(enemy, amount, attacker);
      return hit(enemy, amount, attacker);
    });
    return { ...struck, fight: { ...struck.fight, cardDamage: fight.cardDamage + total } };
  };
  /** The fight remembers that the owner paid HP (Untouchable). */
  const lostHp = <S extends FightingState>(next: S): S =>
    next.fight.cats[reach.owner]!.hp < fight.cats[reach.owner]!.hp
      ? { ...next, fight: { ...next.fight, lostHp: true } }
      : next;
  const { amount } = effect;
  const attacker = fight.cats[reach.owner]?.statuses ?? {};
  const grown = amount + (attacker.grow ?? 0);
  const addStatus = <T extends CatState | EnemyState>(unit: T, status: keyof Statuses): T => ({
    ...unit,
    statuses: { ...unit.statuses, [status]: (unit.statuses[status] ?? 0) + amount },
  });

  switch (effect.op) {
    case 'damage':
      return strike(() => grown);
    case 'moonBurst': {
      // The played card has left the hand already, so every card in it is an "other" card.
      const burst = amount * fight.hand.length + (attacker.grow ?? 0);
      return strike(() => burst);
    }
    case 'fester':
      // Damage per Poison, which stays; Grow adds once, as with Moon burst.
      return strike((enemy) => amount * (enemy.statuses.poison ?? 0) + (attacker.grow ?? 0));
    case 'moonVeil': {
      // Like Moon burst: the played card has left the hand, and Grow adds once.
      const veil = amount * fight.hand.length + (attacker.grow ?? 0);
      return onCats(reach.cats, (cat) => ({ ...cat, block: cat.block + veil }));
    }
    case 'selfDamage':
      return lostHp(onCats([reach.owner], (cat) => hit(cat, amount, {})));
    case 'sacrifice':
      // Block does not absorb it, and `canPlay` keeps it from killing the owner.
      return lostHp(onCats([reach.owner], (cat) => ({ ...cat, hp: cat.hp - amount })));
    case 'block':
      return onCats(reach.cats, (cat) => ({ ...cat, block: cat.block + grown }));
    case 'heal':
      return onCats(reach.cats, (cat) => ({ ...cat, hp: Math.min(cat.maxHp, cat.hp + amount) }));
    case 'applyStatus': {
      const { status } = effect;
      // Bark does not stack: a second one in the same turn changes nothing.
      if (status === 'bark')
        return onCats(reach.cats, (cat) => ({ ...cat, statuses: { ...cat.statuses, bark: 1 } }));
      if (status === 'grow' || status === 'taunt')
        return onCats(reach.self, (cat) => addStatus(cat, status));
      // A card aimed at enemies puts every other status on them, except Regen.
      return reach.enemies.length > 0 && status !== 'regen'
        ? onEnemies((enemy) => addStatus(enemy, status))
        : onCats(reach.cats, (cat) => addStatus(cat, status));
    }
  }
}
