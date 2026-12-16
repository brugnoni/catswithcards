import type { CardDef, Color, ContentSet, Effect, IntentDef, Pattern } from '../engine/types';

const POOL_RARITIES = { common: 12, uncommon: 9, rare: 4 } as const;
const POOL_MINIMUMS = { damage: 4, block: 3, heal: 2, draw: 3 } as const;
const MAX = 999;

/** Readable problems in a content set; empty when it is valid. `catalog` maps translation keys to text. */
export function validate(content: ContentSet, catalog: Readonly<Record<string, string>>): string[] {
  const errors: string[] = [];

  const range = (where: string, what: string, value: number, min: number, max = MAX) => {
    if (!Number.isInteger(value) || value < min || value > max)
      errors.push(`${where}: ${what} is ${value}, expected ${min} to ${max}`);
  };
  const unique = (kind: string, ids: readonly string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) errors.push(`duplicate ${kind} id "${id}"`);
      seen.add(id);
    }
  };
  const translated = (key: string) => {
    if (!Object.hasOwn(catalog, key)) errors.push(`missing translation key "${key}"`);
  };

  const cards = new Map(content.cards.map((card) => [card.id, card]));
  const enemyIds = new Set(content.enemies.map((enemy) => enemy.id));

  unique(
    'cat',
    content.cats.map((cat) => cat.color),
  );
  unique(
    'card',
    content.cards.map((card) => card.id),
  );
  unique(
    'enemy',
    content.enemies.map((enemy) => enemy.id),
  );
  unique(
    'encounter',
    content.encounters.map((encounter) => encounter.id),
  );

  for (const cat of content.cats) {
    const where = `cat ${cat.color}`;
    translated(`cat.${cat.color}.name`);
    range(where, 'base HP', cat.baseHp, 1);
    for (const id of [cat.basicAttack, cat.basicBlock, cat.signature])
      if (!cards.has(id)) errors.push(`${where}: unknown card "${id}"`);
  }

  const effects = (where: string, list: readonly Effect[]) => {
    for (const effect of list) range(where, `${effect.op} amount`, effect.amount, 1);
  };
  for (const card of content.cards) {
    const where = `card ${card.id}`;
    translated(`card.${card.id}.name`);
    checkId(card, errors);
    if (card.colors.length > 2 || new Set(card.colors).size !== card.colors.length)
      errors.push(`${where}: colors must be at most 2 distinct colors`);
    if (card.type === 'curse' && card.colors.length > 0)
      errors.push(`${where}: a curse has no color`);
    range(where, 'cost', card.cost, 0, 5);
    effects(where, card.effects);
    if (card.upgrade?.cost !== undefined) range(`${where}+`, 'cost', card.upgrade.cost, 0, 5);
    effects(`${where}+`, card.upgrade?.effects ?? []);
  }

  const intent = (where: string, def: IntentDef) => {
    if (def.type !== 'addCurse') range(where, `${def.type} amount`, def.amount, 1);
    else if (cards.get(def.cardId)?.type !== 'curse')
      errors.push(`${where}: "${def.cardId}" is not a curse card`);
  };
  const pattern = (where: string, def: Pattern) => {
    if (def.kind === 'threshold') {
      range(where, 'HP threshold percent', def.belowHpPercent, 1, 99);
      pattern(where, def.above);
      pattern(where, def.below);
      return;
    }
    if ((def.kind === 'sequence' ? def.intents : def.choices).length === 0)
      errors.push(`${where}: empty pattern`);
    if (def.kind === 'sequence') for (const step of def.intents) intent(where, step);
    else
      for (const choice of def.choices) {
        range(where, 'weight', choice.weight, 1);
        intent(where, choice.intent);
      }
  };
  for (const enemy of content.enemies) {
    const where = `enemy ${enemy.id}`;
    translated(`enemy.${enemy.id}.name`);
    range(where, 'minimum HP', enemy.hp.min, 1);
    range(where, 'maximum HP', enemy.hp.max, enemy.hp.min);
    pattern(where, enemy.pattern);
  }

  for (const encounter of content.encounters) {
    const where = `encounter ${encounter.id}`;
    range(where, 'enemy count', encounter.enemies.length, 1, 3);
    for (const id of encounter.enemies)
      if (!enemyIds.has(id)) errors.push(`${where}: unknown enemy "${id}"`);
  }

  unique(
    'relic',
    content.relics.map((relic) => relic.id),
  );
  const PASSIVES: readonly string[] = [
    'extraEnergy',
    'extraDraw',
    'goldGain',
    'removalDiscount',
    'vendorDiscount',
    'extraChoice',
    'restBonus',
    'standUp',
  ];
  const CARD_OPS: readonly string[] = [
    'damage',
    'block',
    'heal',
    'draw',
    'gainEnergy',
    'applyStatus',
    'focus',
  ];
  for (const relic of content.relics) {
    const where = `relic ${relic.id}`;
    translated(`relic.${relic.id}.name`);
    translated(`relic.${relic.id}.desc`);
    if (relic.effects.length === 0) errors.push(`${where}: no effects`);
    for (const effect of relic.effects) {
      range(where, `${effect.op} amount`, effect.amount, 1);
      const allowed = relic.trigger === 'passive' ? PASSIVES : CARD_OPS;
      if (!allowed.includes(effect.op))
        errors.push(`${where}: "${effect.op}" is not allowed with the ${relic.trigger} trigger`);
    }
  }

  unique(
    'event',
    content.events.map((event) => event.id),
  );
  for (const event of content.events) {
    const where = `event ${event.id}`;
    translated(`event.${event.id}.name`);
    translated(`event.${event.id}.text`);
    range(where, 'choice count', event.choices.length, 2, 3);
    // Otherwise a Run with no gold would be stuck at the event.
    if (event.choices.every((choice) => choice.cost))
      errors.push(`${where}: needs a choice that costs nothing`);
    event.choices.forEach((choice, i) => {
      translated(`event.${event.id}.choice.${i}`);
      if (choice.cost !== undefined) range(where, `choice ${i} cost`, choice.cost, 1);
      const total = choice.outcomes.reduce((sum, outcome) => sum + outcome.chance, 0);
      if (total !== 100) errors.push(`${where}: choice ${i} chances sum to ${total}, expected 100`);
      for (const { chance, ops } of choice.outcomes) {
        range(where, 'chance', chance, 1, 100);
        for (const op of ops) {
          if ('amount' in op && (!Number.isInteger(op.amount) || op.amount === 0))
            errors.push(`${where}: ${op.op} amount is ${op.amount}, expected a nonzero integer`);
          if (op.op === 'addCard' && !cards.has(op.cardId))
            errors.push(`${where}: unknown card "${op.cardId}"`);
        }
      }
    });
  }

  unique(
    'unlock',
    content.unlocks.map((unlock) => unlock.id),
  );
  const owner = new Map<string, string>();
  const cardOwner = new Map<string, string>();
  for (const unlock of content.unlocks) {
    const where = `unlock ${unlock.id}`;
    translated(`unlock.${unlock.id}.name`);
    range(where, 'price', unlock.price, 1);
    for (const id of unlock.events) {
      if (!content.events.some((event) => event.id === id))
        errors.push(`${where}: unknown event "${id}"`);
      else if (owner.has(id))
        errors.push(`event ${id} is in two unlocks: ${owner.get(id)}, ${unlock.id}`);
      owner.set(id, unlock.id);
    }
    for (const id of unlock.cards) {
      if (!cards.has(id)) errors.push(`${where}: unknown card "${id}"`);
      else if (cardOwner.has(id))
        errors.push(`card ${id} is in two unlocks: ${cardOwner.get(id)}, ${unlock.id}`);
      cardOwner.set(id, unlock.id);
    }
    for (const id of unlock.relics ?? [])
      if (!content.relics.some((relic) => relic.id === id))
        errors.push(`${where}: unknown relic "${id}"`);
  }

  for (const color of content.completePools) errors.push(...quotaErrors(color, content.cards));

  return errors;
}

/** `<color>.<camelName>`, `colorless.<name>` or `curse.<name>`; a multicolor card is `multi.<name>`. */
function checkId(card: CardDef, errors: string[]) {
  const prefixes: readonly string[] =
    card.type === 'curse'
      ? ['curse']
      : card.colors.length === 0
        ? ['colorless']
        : card.colors.length === 2
          ? ['multi']
          : card.colors;
  const [prefix = '', name = '', ...rest] = card.id.split('.');
  if (!prefixes.includes(prefix) || !/^[a-z][a-zA-Z0-9]*$/.test(name) || rest.length > 0)
    errors.push(`card ${card.id}: id must be ${prefixes.join(' or ')}.<camelName>`);
}

function quotaErrors(color: Color, cards: readonly CardDef[]): string[] {
  const pool = cards.filter(
    (card) => card.colors.length === 1 && card.colors[0] === color && card.rarity !== 'basic',
  );
  const errors: string[] = [];
  for (const [rarity, expected] of Object.entries(POOL_RARITIES)) {
    const count = pool.filter((card) => card.rarity === rarity).length;
    if (count !== expected)
      errors.push(`${color} pool: ${count} ${rarity} cards, expected ${expected}`);
  }
  for (const [tag, minimum] of Object.entries(POOL_MINIMUMS)) {
    const count = pool.filter((card) => card.tags.some((t) => t === tag)).length;
    if (count < minimum)
      errors.push(`${color} pool: ${count} ${tag} cards, expected at least ${minimum}`);
  }
  return errors;
}
