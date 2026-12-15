// What a won fight pays: gold and a choice of cards.

import { halvesRare } from '../mischief';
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
  mischief = 0,
  extraChoices = 0,
): [{ gold: number; cards: CardId[] }, Streams] {
  const [low, high] = REWARDS[kind].gold;
  const [gold, afterGold] = nextInt(streams, 'loot', low, high);
  const [cards, next] = rollCards(
    afterGold,
    party,
    kind,
    CHOICES + extraChoices,
    content,
    true,
    mischief,
  );
  return [{ gold, cards }, next];
}

/** Per-slot odds in percent of a multicolor and of a colorless card (tune). */
const MIX = { multicolor: 8, colorless: 8, soloColorless: 15 } as const;

/**
 * Distinct cards, one per slot. A slot is a multicolor card (both colors in the party) or a colorless one
 * at the odds above, else a card of one of the party's colors, colors weighted equally. Rarity follows the
 * node type's odds. `colorless: false` leaves colorless slots to the caller (the vendor sells them apart).
 */
export function rollCards(
  streams: Streams,
  party: readonly Color[],
  kind: EncounterDef['kind'],
  count: number,
  content: ContentSet,
  colorless = true,
  mischief = 0,
): [CardId[], Streams] {
  const { common, uncommon } = REWARDS[kind];
  const cards: CardId[] = [];
  const offerable = (test: (card: CardDef) => boolean) =>
    content.cards.filter(
      (card) =>
        test(card) &&
        card.type !== 'curse' &&
        card.rarity !== 'basic' &&
        card.colors.every((c) => party.includes(c)) &&
        !cards.includes(card.id),
    );
  const ofColor = (color: Color) =>
    offerable((card) => card.colors.length === 1 && card.colors[0] === color);
  const multicolor = () => offerable((card) => card.colors.length === 2);
  const colorlessPool = () => (colorless ? offerable((card) => card.colors.length === 0) : []);
  for (let i = 0; i < count; i++) {
    let slot: number;
    [slot, streams] = nextInt(streams, 'loot', 1, 100);
    const solo = party.length === 1;
    const special = solo
      ? slot <= MIX.soloColorless
        ? colorlessPool()
        : []
      : slot <= MIX.multicolor
        ? multicolor()
        : slot <= MIX.multicolor + MIX.colorless
          ? colorlessPool()
          : [];
    let roll: number;
    // Mischief 9 halves the rare odds of fights and elites: a 1 to 200 roll gives them exactly.
    const half = halvesRare(mischief) && kind !== 'boss';
    [roll, streams] = nextInt(streams, 'loot', 1, half ? 200 : 100);
    const commonTo = half ? 2 * common + (100 - common - uncommon) : common;
    const uncommonTo = commonTo + (half ? 2 * uncommon : uncommon);
    const rarity: Rarity = roll <= commonTo ? 'common' : roll <= uncommonTo ? 'uncommon' : 'rare';
    // A multicolor or colorless pool may lack the rolled rarity; only a boss, which pays rare only, will not stretch.
    let pool = special.filter((card) => card.rarity === rarity);
    if (pool.length === 0 && kind !== 'boss') pool = special;
    if (pool.length === 0) {
      const colors = party.filter((color) => ofColor(color).length > 0);
      if (colors.length === 0) break;
      let color: Color;
      [color, streams] = pick(streams, 'loot', colors);
      pool = ofColor(color);
      // An unfinished pool may lack the rolled rarity.
      const matching = pool.filter((card) => card.rarity === rarity);
      if (matching.length > 0) pool = matching;
    }
    let card: CardDef;
    [card, streams] = pick(streams, 'loot', pool);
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
