import { expect, test } from '@playwright/test';
import { returningPlayer } from './returningPlayer';
import { content } from '../../src/content';
import { apply, type Action } from '../../src/engine/apply';
import type { NodeKind } from '../../src/engine/map/generate';
import { cardDef } from '../../src/engine/run/upgrade';
import { price } from '../../src/engine/run/vendor';
import { createGame, type GameState, type Run } from '../../src/engine/state';
import type { Color } from '../../src/engine/types';

// The route is planned with the engine (same seed, same Run) and then played through the UI only,
// so content or balance changes pick another seed instead of breaking the test.

const PARTY: Color[] = ['white', 'red', 'green'];
const step = (state: GameState, action: Action) => apply(state, action, content);
const living = (units: readonly { hp: number }[]) =>
  units.flatMap((unit, i) => (unit.hp > 0 ? [i] : []));
const hp = (units: readonly { hp: number }[]) => units.reduce((sum, unit) => sum + unit.hp, 0);

/** How good ending the turn here would be. */
function value(state: GameState) {
  const after = step(state, { type: 'endTurn' }).fight!;
  if (after.outcome) return after.outcome === 'won' ? 1e6 + hp(after.cats) : -1e6;
  return 1.5 * hp(after.cats) - hp(after.enemies);
}

/** Greedy: play whatever improves the turn most, else end it. */
function fightAction(state: GameState): Action {
  const { fight } = state;
  let best: Action = { type: 'endTurn' };
  let bestValue = value(state);
  fight!.hand.forEach((id, handIndex) => {
    const targets = cardDef(content, id).target === 'enemy' ? living(fight!.enemies) : [undefined];
    for (const target of targets) {
      const action: Action = { type: 'playCard', handIndex, target };
      const next = step(state, action);
      if (next === state) continue;
      const score = next.fight!.outcome === 'won' ? 2e6 : value(next);
      if (score > bestValue) [best, bestValue] = [action, score];
    }
  });
  return best;
}

/** Columns from floor 1 to the boss that pass a vendor and an elite. */
function route(map: Run['map'], floor = 0, column?: number): number[] | undefined {
  const options = column === undefined ? map[0]!.map((_, i) => i) : map[floor - 1]![column]!.next;
  for (const next of options) {
    const rest = floor === map.length - 1 ? [] : route(map, floor + 1, next);
    if (!rest) continue;
    const path = [next, ...rest];
    const kinds = path.map((c, i) => map[floor + i]![c]!.kind);
    if (
      floor > 0 ||
      ((['vendor', 'elite'] as NodeKind[]).every((kind) => kinds.includes(kind)) &&
        !kinds.includes('event'))
    )
      return path;
  }
  return undefined;
}

/** The actions that win the act with this seed, or undefined when the greedy player loses. */
function plan(seed: string): Action[] | undefined {
  let state = step(createGame('app'), { type: 'startRun', party: PARTY, seed });
  const path = route(state.run!.map);
  if (!path) return undefined;
  const actions: Action[] = [];
  const act = (action: Action) => {
    actions.push(action);
    state = step(state, action);
  };
  for (const column of path) {
    act({ type: 'chooseNode', column });
    while (state.fight && !state.fight.outcome) act(fightAction(state));
    const run = state.run!;
    if (run.outcome) return undefined;
    const kind = run.map[run.position!.floor - 1]![column]!.kind;
    if (kind === 'campfire') {
      act({ type: 'campfire', choice: 'rest' });
      continue;
    }
    if (run.reward) {
      const index = run.reward.findIndex((id) => cardDef(content, id).tags.includes('damage'));
      if (index >= 0) act({ type: 'takeReward', index });
    }
    const index = run.vendor?.cards.findIndex((id) => price(cardDef(content, id)) <= run.gold);
    if (index !== undefined && index >= 0) act({ type: 'buyCard', index });
    act({ type: 'finishNode' });
  }
  return state.run!.act === 2 && !state.run!.outcome ? actions : undefined;
}

function winningPlan() {
  for (let i = 0; i < 200; i++) {
    const actions = plan(`act-${i}`);
    if (actions) return { seed: `act-${i}`, actions };
  }
  throw new Error('no seed in 200 wins the act with the greedy player');
}

const CAT_NAME: Record<Color, string> = {
  white: 'sir biscuit',
  blue: 'nimbus',
  black: 'shade',
  red: 'cinder',
  green: 'clover',
};

test('a whole act: fights, rewards, campfire, vendor, elite and boss', async ({ page }) => {
  test.setTimeout(60_000);
  const { seed, actions } = winningPlan();

  await returningPlayer(page);
  await page.goto(`./?seed=${seed}`);
  for (const color of PARTY)
    await page.getByRole('button', { name: new RegExp(CAT_NAME[color], 'i') }).click();
  await page.getByRole('button', { name: 'Start' }).click();

  let state = step(createGame('app'), { type: 'startRun', party: PARTY, seed });
  const click = (selector: string, index = 0) => page.locator(selector).nth(index).click();
  const button = (name: string | RegExp) => page.getByRole('button', { name }).click();

  for (const action of actions) {
    const { run, fight } = state;
    switch (action.type) {
      case 'chooseNode': {
        const floor = run!.visited.length;
        const before = run!.map.slice(0, floor).reduce((sum, nodes) => sum + nodes.length, 0);
        await click('.node', before + action.column);
        break;
      }
      case 'playCard':
        await click('.hand .card', action.handIndex);
        if (action.target !== undefined && living(fight!.enemies).length > 1)
          await page.locator('.side').nth(1).locator('.unit').nth(action.target).click();
        break;
      case 'endTurn':
        await button(/End turn/);
        break;
      case 'takeReward':
      case 'buyCard':
        await click('.node-screen .cards button', action.index);
        break;
      case 'campfire':
        await button(/Rest/);
        break;
      case 'finishNode':
        await button('Continue');
        break;
    }
    state = step(state, action);
  }

  // The act-1 boss leads to act 2.
  await expect(page.getByRole('heading', { name: 'Act 2' })).toBeVisible();
});
