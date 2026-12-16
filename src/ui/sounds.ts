// Which sounds a step of the game makes, read from the state before and after it.

import type { SoundName } from '../audio/sfx';
import type { GameState } from '../engine/state';

export function soundsFor(before: GameState, after: GameState): SoundName[] {
  const over = after.run?.outcome;
  if (over && over !== before.run?.outcome) return [over === 'won' ? 'runWon' : 'runLost'];

  const was = before.fight;
  const now = after.fight;
  if (!was || !now || was === now) return [];
  if (now.outcome && !was.outcome) return [now.outcome === 'won' ? 'fightWon' : 'runLost'];
  if (was.cats.length !== now.cats.length || was.enemies.length !== now.enemies.length) return [];

  const hurt = now.cats.some((cat, i) => cat.hp < was.cats[i]!.hp);
  const fell = now.cats.some((cat, i) => cat.hp === 0 && was.cats[i]!.hp > 0);
  const sounds: SoundName[] = [];

  if (now.turn !== was.turn) {
    sounds.push('endTurn');
    const attacked = was.enemies.some(({ intent }) => /^attack/.test(intent?.def.type ?? ''));
    if (hurt) sounds.push('catHit');
    else if (attacked && was.cats.some((cat) => cat.block > 0)) sounds.push('absorb');
  } else {
    if (now.enemies.some((enemy, i) => enemy.hp < was.enemies[i]!.hp)) sounds.push('attack');
    if (now.cats.some((cat, i) => cat.hp > was.cats[i]!.hp)) sounds.push('heal');
    if (now.cats.some((cat, i) => cat.block > was.cats[i]!.block)) sounds.push('block');
    if (hurt) sounds.push('catHit');
  }
  if (fell) sounds.push('fall');

  const played =
    now.hand.length < was.hand.length || now.discardPile.length > was.discardPile.length;
  if (sounds.length === 0 && now.turn === was.turn && played) sounds.push('card');
  return sounds;
}
