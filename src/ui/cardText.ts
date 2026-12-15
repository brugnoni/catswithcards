import { baseId } from '../engine/run/upgrade';
import type { CardDef } from '../engine/types';
import type { createT } from '../i18n/t';

/** A card's description with its own numbers: `{0}`, `{1}`… are the amounts of its effects. */
export function cardText(t: ReturnType<typeof createT>, card: CardDef): string {
  const amounts = Object.fromEntries(card.effects.map((effect, i) => [i, effect.amount]));
  return t(`card.${baseId(card.id)}.desc`, amounts);
}
