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
  const type = effects.some((e) => e.op === 'damage' || e.op === 'moonBurst' || e.op === 'fester')
    ? 'attack'
    : 'skill';
  const color = id.slice(0, id.indexOf('.')) as Color;
  return withUpgrade({ id, colors: [color], rarity, cost, type, target, effects, tags, keywords });
}

/**
 * Gives a card its upgrade (*(tune)*, docs/SPEC.md §5): +40 % on damage, block, heal and status
 * numbers (at least +1) and +1 draw; a card with none of those costs 1 less, or at cost 0 pays
 * 1 less HP, or with no HP cost also draws 1.
 */
export function withUpgrade(def: CardDef): CardDef {
  const raise = (amount: number) => Math.max(amount + 1, Math.ceil(amount * 1.4));
  const effects = def.effects.map((effect): Effect => {
    switch (effect.op) {
      case 'damage':
      case 'moonBurst':
      case 'moonVeil':
      case 'block':
      case 'heal':
        return { ...effect, amount: raise(effect.amount) };
      case 'applyStatus':
        // Bark is always 1: an upgrade raises the card's other numbers.
        return effect.status === 'bark' ? effect : { ...effect, amount: raise(effect.amount) };
      case 'draw':
        return { ...effect, amount: effect.amount + 1 };
      default:
        return effect;
    }
  });
  if (effects.some((effect, i) => effect !== def.effects[i]))
    return { ...def, upgrade: { effects } };
  if (def.cost > 0) return { ...def, upgrade: { cost: def.cost - 1 } };
  if (!def.effects.some((effect) => effect.op === 'selfDamage'))
    return { ...def, upgrade: { effects: [...def.effects, { op: 'draw', amount: 1 }] } };
  const cheaper = def.effects.map((effect) =>
    effect.op === 'selfDamage' ? { ...effect, amount: Math.max(effect.amount - 1, 0) } : effect,
  );
  return { ...def, upgrade: { effects: cheaper } };
}

export const recall = (amount: number): Effect => ({ op: 'recall', amount });
export const damage = (amount: number): Effect => ({ op: 'damage', amount });
export const block = (amount: number): Effect => ({ op: 'block', amount });
export const heal = (amount: number): Effect => ({ op: 'heal', amount });
export const draw = (amount: number): Effect => ({ op: 'draw', amount });
export const selfDamage = (amount: number): Effect => ({ op: 'selfDamage', amount });
export const scry = (amount: number): Effect => ({ op: 'scry', amount });
export const focus = (): Effect => ({ op: 'focus', amount: 1 });
export const fester = (amount: number): Effect => ({ op: 'fester', amount });
export const moonVeil = (amount: number): Effect => ({ op: 'moonVeil', amount });
export const moonBurst = (amount: number): Effect => ({ op: 'moonBurst', amount });
export const delay = (): Effect => ({ op: 'delay', amount: 1 });
export const sacrifice = (amount: number): Effect => ({ op: 'sacrifice', amount });
export const discard = (amount: number): Effect => ({ op: 'discard', amount });
export const status = (
  name: Extract<Effect, { op: 'applyStatus' }>['status'],
  amount: number,
): Effect => ({ op: 'applyStatus', status: name, amount });
