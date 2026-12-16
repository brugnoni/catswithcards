import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { apply } from '../engine/apply';
import { createGame, type Fight, type GameState } from '../engine/state';
import { soundsFor } from './sounds';

const start = (): GameState =>
  apply(
    apply(createGame('s'), { type: 'startRun', party: ['white', 'green'], seed: 's' }, content),
    { type: 'chooseNode', column: 0 },
    content,
  );

/** The same game with the fight changed by `edit`. */
const edit = (state: GameState, change: (fight: Fight) => Partial<Fight>): GameState => ({
  ...state,
  fight: { ...state.fight!, ...change(state.fight!) },
});
const withCat = (fight: Fight, patch: Partial<Fight['cats'][number]>, index = 0) =>
  fight.cats.map((cat, i) => (i === index ? { ...cat, ...patch } : cat));

describe('soundsFor', () => {
  const before = start();

  it('is silent when nothing changed, and when only a scry or a pile changes', () => {
    expect(soundsFor(before, before)).toEqual([]);
    expect(
      soundsFor(
        before,
        edit(before, (f) => ({ drawPile: [...f.drawPile].reverse() })),
      ),
    ).toEqual([]);
  });

  it('plays a hit when an enemy loses HP', () => {
    const after = edit(before, (f) => ({
      enemies: f.enemies.map((e, i) => (i === 0 ? { ...e, hp: e.hp - 3 } : e)),
    }));
    expect(soundsFor(before, after)).toEqual(['attack']);
  });

  it('plays block, heal and a plain card', () => {
    const hurt = edit(before, (f) => ({ cats: withCat(f, { hp: 5 }) }));
    expect(
      soundsFor(
        hurt,
        edit(hurt, (f) => ({ cats: withCat(f, { block: 6 }) })),
      ),
    ).toEqual(['block']);
    expect(
      soundsFor(
        hurt,
        edit(hurt, (f) => ({ cats: withCat(f, { hp: 9 }) })),
      ),
    ).toEqual(['heal']);
    expect(
      soundsFor(
        before,
        edit(before, (f) => ({ hand: f.hand.slice(1) })),
      ),
    ).toEqual(['card']);
  });

  it('plays a hit and a fall when a cat loses its last HP', () => {
    const after = edit(before, (f) => ({ cats: withCat(f, { hp: 0 }) }));
    expect(soundsFor(before, after)).toEqual(['catHit', 'fall']);
  });

  it('ends a turn with a hit on the cats, or a thud when the block held', () => {
    const next = (f: Fight) => ({ turn: f.turn + 1 });
    const hit = edit(before, (f) => ({ ...next(f), cats: withCat(f, { hp: f.cats[0]!.hp - 4 }) }));
    expect(soundsFor(before, hit)).toEqual(['endTurn', 'catHit']);

    const attacker = {
      ...before.fight!.enemies[0]!,
      intent: { def: { type: 'attack', amount: 5 }, target: 0 },
    } as Fight['enemies'][number];
    const guarded = edit(before, (f) => ({
      enemies: [attacker, ...f.enemies.slice(1)],
      cats: withCat(f, { block: 6 }),
    }));
    const held = edit(guarded, (f) => ({ ...next(f), cats: withCat(f, { block: 0 }) }));
    expect(soundsFor(guarded, held)).toEqual(['endTurn', 'absorb']);

    expect(soundsFor(before, edit(before, next))).toEqual(['endTurn']);
  });

  it('plays one sound for a finished fight or Run, not the sounds of its last blow', () => {
    const won = edit(before, () => ({ outcome: 'won' }));
    expect(soundsFor(before, won)).toEqual(['fightWon']);
    expect(
      soundsFor(
        before,
        edit(before, () => ({ outcome: 'lost' })),
      ),
    ).toEqual(['runLost']);
    const run = before.run!;
    expect(soundsFor(won, { ...won, run: { ...run, outcome: 'won' } })).toEqual(['runWon']);
    expect(soundsFor(before, { ...before, run: { ...run, outcome: 'lost' } })).toEqual(['runLost']);
  });

  it('is silent when the Run is replaced or a saved Run is loaded', () => {
    expect(soundsFor(before, createGame('x'))).toEqual([]);
    expect(soundsFor(createGame('x'), before)).toEqual([]);
  });
});
