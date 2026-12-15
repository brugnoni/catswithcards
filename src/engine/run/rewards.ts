// What a won fight pays: gold and a choice of cards.

import { nextInt, pick, type Streams } from '../rng';
import type { CardDef, CardId, Color, ContentSet, EncounterDef, Rarity, RelicDef } from '../types';

const CHOICES = 3;
/** Gold range and rarity odds in percent by node type (tune). */
const REWARDS = {
  fight: { gold: [15, 20], common: 60, uncommon: 33 },
  elite: { gold: [30, 30], common: 50, uncommon: 40 },
  boss: { gold: [75, 75], common: 0, uncommon: 0 },
} as const;

export function rollReward(
  streams: Streams,
  party: readonly Color[],
  kind: EncounterDef['kind'],
  content: ContentSet,
): [{ gold: number; cards: CardId[] }, Streams] {
  const [low, high] = REWARDS[kind].gold;
  const [gold, afterGold] = nextInt(streams, 'loot', low, high);
  const [cards, next] = rollCards(afterGold, party, kind, CHOICES, content);
  return [{ gold, cards }, next];
}

/** Distinct cards from the party's colors, colors weighted equally, with the node type's rarity odds. */
export function rollCards(
  streams: Streams,
  party: readonly Color[],
  kind: EncounterDef['kind'],
  count: number,
  content: ContentSet,
): [CardId[], Streams] {
  const { common, uncommon } = REWARDS[kind];
  const cards: CardId[] = [];
  const offerable = (color: Color) =>
    content.cards.filter(
      (card) =>
        // A multicolor card joins the pool of its first color when the party has all its colors.
        card.colors[0] === color &&
        card.colors.every((c) => party.includes(c)) &&
        card.rarity !== 'basic' &&
        !cards.includes(card.id),
    );
  for (let i = 0; i < count; i++) {
    const colors = party.filter((color) => offerable(color).length > 0);
    if (colors.length === 0) break;
    let color: Color;
    [color, streams] = pick(streams, 'loot', colors);
    let roll: number;
    [roll, streams] = nextInt(streams, 'loot', 1, 100);
    const rarity: Rarity =
      roll <= common ? 'common' : roll <= common + uncommon ? 'uncommon' : 'rare';
    // An unfinished pool may lack the rolled rarity.
    const pool = offerable(color);
    const matching = pool.filter((card) => card.rarity === rarity);
    let card: CardDef;
    [card, streams] = pick(streams, 'loot', matching.length > 0 ? matching : pool);
    cards.push(card.id);
  }
  return [cards, streams];
}

/** Distinct relics not yet owned that drop from this source, as many as there are up to `count`. */
export function rollRelics(
  streams: Streams,
  owned: readonly string[],
  source: RelicDef['source'],
  count: number,
  content: ContentSet,
): [string[], Streams] {
  let pool = content.relics.filter((relic) => relic.source === source && !owned.includes(relic.id));
  const ids: string[] = [];
  while (ids.length < count && pool.length > 0) {
    let relic: RelicDef;
    [relic, streams] = pick(streams, 'loot', pool);
    ids.push(relic.id);
    pool = pool.filter((other) => other !== relic);
  }
  return [ids, streams];
}
