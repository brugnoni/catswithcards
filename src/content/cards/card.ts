// Shorthand for one-color cards: the color comes from the id, the type from the effects.

import type { CardDef, Color, Effect } from '../../engine/types';

export function card(
  id: `${Color}.${string}`,
  rarity: CardDef['rarity'],
  cost: number,
  target: CardDef['target'],
  effects: readonly Effect[],
  tags: CardDef['tags'],
  keywords: CardDef['keywords'] = [],
): CardDef {
  const type = effects.some((effect) => effect.op === 'damage') ? 'attack' : 'skill';
  const color = id.slice(0, id.indexOf('.')) as Color;
  return { id, colors: [color], rarity, cost, type, target, effects, tags, keywords };
}

export const damage = (amount: number): Effect => ({ op: 'damage', amount });
export const block = (amount: number): Effect => ({ op: 'block', amount });
export const heal = (amount: number): Effect => ({ op: 'heal', amount });
export const draw = (amount: number): Effect => ({ op: 'draw', amount });
export const selfDamage = (amount: number): Effect => ({ op: 'selfDamage', amount });
export const discard = (amount: number): Effect => ({ op: 'discard', amount });
export const status = (
  name: Extract<Effect, { op: 'applyStatus' }>['status'],
  amount: number,
): Effect => ({ op: 'applyStatus', status: name, amount });
