import { baseId } from '../engine/run/upgrade';
import type { CardDef } from '../engine/types';
import type { createT } from '../i18n/t';

/** A card's description with its own numbers: `{0}`, `{1}`… are the amounts of its effects. */
export function cardText(t: ReturnType<typeof createT>, card: CardDef): string {
  const amounts = Object.fromEntries(card.effects.map((effect, i) => [i, effect.amount]));
  const key = `card.${baseId(card.id)}.desc`;
  const text = t(key, amounts);
  // An upgrade can add a draw the base text has no placeholder for.
  const last = card.effects.length - 1;
  const extra = card.effects[last];
  const shown = t(key, { ...amounts, [last]: '\0' }).includes('\0');
  return extra?.op === 'draw' && !shown
    ? `${text} ${t('card.extraDraw', { 0: extra.amount })}`
    : text;
}
