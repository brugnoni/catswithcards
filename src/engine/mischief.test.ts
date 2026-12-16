import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { attackAmount } from './combat/damage';
import { beginFight, startingParty } from './combat/setup';
import { generateMap } from './map/generate';
import { extraDamage, restPercent, revivesAfterFight, scaleHp } from './mischief';
import { createStreams } from './rng';
import { createGame } from './state';

describe('Mischief modifiers', () => {
  it('level 1 adds one elite on floors 5 and 6, and level 0 is the plain map', () => {
    for (let i = 0; i < 100; i++) {
      const streams = createStreams(`m-${i}`);
      const [normal, afterNormal] = generateMap(streams);
      expect(generateMap(streams, 0)).toEqual([normal, afterNormal]);
      const [map] = generateMap(streams, 1);
      const elites = (m: typeof map) => m.flat().filter((node) => node.kind === 'elite').length;
      const late = normal.slice(4, 6).flat();
      const room = late.some((node) => node.kind !== 'elite');
      expect(elites(map)).toBe(elites(normal) + (room ? 1 : 0));
      expect(map.slice(0, 4)).toEqual(normal.slice(0, 4));
      expect(map.slice(6)).toEqual(normal.slice(6));
    }
  });

  it('level 2 rounds the common-enemy damage up, and only for common enemies', () => {
    expect(extraDamage(1)).toBe(0);
    expect(extraDamage(2)).toBe(15);
    expect(attackAmount(5, {}, 10)).toBe(6);
    expect(attackAmount(10, {}, 10)).toBe(11);
    expect(attackAmount(3, { strength: 2 }, 10)).toBe(6);
    expect(attackAmount(7, {}, 0)).toBe(7);
  });

  it('level 3 stops the fall from reviving', () => {
    expect([2, 3].map(revivesAfterFight)).toEqual([true, false]);
  });

  it('level 4 gives elites and bosses 20 % more HP, rounded up', () => {
    expect(scaleHp(40, 4, 'elite')).toBe(48);
    expect(scaleHp(40, 4, 'boss')).toBe(48);
    expect(scaleHp(40, 4, 'fight')).toBe(40);
    expect(scaleHp(40, 3, 'elite')).toBe(40);
  });

  it('level 5 heals 20 % at a campfire', () => {
    expect([4, 5].map(restPercent)).toEqual([30, 20]);
  });

  it('a fight carries the modifiers of its level and kind', () => {
    const party = startingParty(['white'], content)!;
    const begin = (kind: 'fight' | 'elite', mischief: number) => {
      const encounter = content.encounters.find((e) => e.kind === kind)!;
      return beginFight(createGame('f'), { ...party, mischief }, encounter, content).fight!;
    };
    expect(begin('fight', 2)).toMatchObject({ extraDamage: 15, revive: true });
    expect(begin('elite', 2).extraDamage).toBe(0);
    expect(begin('fight', 3).revive).toBe(false);
    const plain = begin('elite', 3).enemies.map((e) => e.hp);
    const tough = begin('elite', 4).enemies.map((e) => e.hp);
    expect(tough).toEqual(plain.map((hp) => Math.ceil((hp * 120) / 100)));
  });

  it('a cat that starts a fight fallen (Mischief 3) is never targeted', () => {
    const party = startingParty(['white', 'red'], content)!;
    const cats = party.cats.map((cat, i) => (i === 0 ? { ...cat, hp: 0 } : cat));
    for (const encounter of content.encounters) {
      const { fight } = beginFight(
        createGame('f'),
        { ...party, cats, mischief: 3 },
        encounter,
        content,
      );
      for (const enemy of fight!.enemies) {
        const target = enemy.intent?.target;
        if (target !== null && target !== undefined) expect(target).toBe(1);
      }
    }
  });
});
