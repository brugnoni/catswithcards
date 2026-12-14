# Roadmap

Each milestone ends in a deployed, playable build tagged `v0.N`, with a playtest script in `docs/playtests/` (see `WORKFLOW.md`, "Milestones"). Detailed tickets exist only for the current and next milestone; later ones are outlines that become tickets when their milestone starts.

| Milestone | Playable result |
|---|---|
| v0.1 | One fight with a party of 1–3 cats from White, Red and Green |
| v0.2 | One full act: map, fights, elites, boss, rewards, campfire, vendor |
| v0.3 | Three acts, events, treasure, relics, saving and resuming |
| v0.4 | Both bots, exploit tests, CI balance sample, first balance report |
| v0.5 | All 5 colors, multicolor and colorless cards, content quotas |
| v0.6 | Fish, unlocks, Mischief levels, achievements, cosmetics, export and import |
| v0.7 | Sound, music, final art, names and polish: release candidate for v1.0 |

## v0.1: one fight

Order: 1 first; then 2, 3, 4, 5 in parallel; then 6 → 7, 8 → 9, 10 → 11 → 12 → 13.

| # | Ticket | Files | Done when |
|---|---|---|---|
| 1 | Toolchain scaffold | `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `.prettierrc`, `playwright.config.ts`, `src/main.tsx`, `src/ui/App.tsx`, `scripts/check`, `.github/workflows/ci.yml`, `.github/dependabot.yml` | `pnpm check` (format, lint, strict types, Vitest, build, one Playwright smoke test) passes locally and in CI; `fast` mode for the hook |
| 2 | Deploy to GitHub Pages | `.github/workflows/ci.yml`, `.github/ISSUE_TEMPLATE/playtest.yml` | A merge to `main` deploys after `check`; the playtest issue template exists |
| 3 | Seeded RNG streams | `src/engine/rng.ts` + test | Same seed gives the same sequence; `shuffle`, `ai`, `loot`, `map` are independent; state is plain serializable data |
| 4 | Translations | `src/i18n/t.ts`, `src/i18n/en.ts`, `src/i18n/es.ts` + test | `t(key, params)` works; test fails on a missing or unused key; language defaults from the browser and can be switched |
| 5 | Content types and validation | `src/engine/types.ts`, `src/content/validate.ts` + test | Types for cats, cards, effects, enemies, intents, encounters; validation catches broken references and out-of-range numbers; quota check runs only for pools marked complete |
| 6 | Combat setup and turn loop | `src/engine/apply.ts`, `src/engine/combat/setup.ts`, `src/engine/combat/turn.ts` + tests | Fight starts with the starting deck for the party size, 3 energy, 5 cards; end turn discards, reshuffles when empty, resets block; invalid actions return the same object |
| 7 | Card effects and targeting | `src/engine/combat/effects.ts` + test | `damage`, `block`, `heal`, `draw`, `applyStatus`, `gainEnergy` with Weak and Exposed; support cards default to their owner; energy, draw and action caps hold |
| 8 | Enemy intents and AI | `src/engine/combat/enemy.ts` + test | Patterns from data; target chosen with the `ai` stream and shown; Taunt overrides; retarget if the target fell; Enrage from turn 12; loss at turn 30 |
| 9 | Falling, reviving, win and loss | `src/engine/combat/fall.ts` + test | Fallen cats' cards are unplayable, enemies skip them; all fallen loses; won fight revives at 1 HP |
| 10 | White, Red and Green keywords | `src/engine/combat/keywords.ts` + test | Taunt, Rally, Overheat, Grow, Regen, Exhaust, Retain behave as in the spec |
| 11 | v0.1 content | `src/content/cats.ts`, `src/content/cards/{white,red,green}.ts`, `src/content/enemies/act1.ts`, `src/i18n/{en,es}.ts` | 8 cards per color (basics, signature, 5 more covering their functions), 3 enemies, 3 encounters; validation and translation tests pass |
| 12 | Combat screen | `src/ui/combat/*.tsx`, `src/ui/combat/combat.css` | Cats with HP, block and statuses; enemies with intents and targets; hand, energy, piles; mouse and keyboard play; placeholder shapes in color |
| 13 | Party select, result screen, end-to-end test | `src/ui/PartySelect.tsx`, `src/ui/Result.tsx`, `src/ui/App.tsx`, `tests/e2e/fight.spec.ts` | Pick 1–3 of White, Red, Green, fight, see win or loss, play again; Playwright wins a seeded fight with the keyboard and switches language |

## v0.2: one act

Order: 1, 2 in parallel; then 3, 4, 5, 6 in parallel; then 7; then 8, 9; then 10.

| # | Ticket | Files | Done when |
|---|---|---|---|
| 1 | Run state and flow | `src/engine/run/run.ts` + test | Start a Run with a party and seed; move between map, node and reward; act ends after the boss; Run lost when all cats fall |
| 2 | Map generation | `src/engine/map/generate.ts` + test | 8 floors, 3–4 columns, fixed floors 1, 7, 8, elites only on floors 5–6, every node reachable, same seed same map (treasure and events arrive in v0.3; floor 4 is a fight until then) |
| 3 | Fight rewards | `src/engine/run/rewards.ts` + test | Gold by node type; 1 of 3 cards from the party's colors with rarity odds; skip allowed; `loot` stream only |
| 4 | Card upgrades | `src/engine/run/upgrade.ts`, card data `upgrade` field + test | Each card upgrades once; upgraded values apply in combat |
| 5 | Campfire | `src/engine/run/campfire.ts` + test | Rest 30 % per cat and revives fallen cats; Upgrade; Remove |
| 6 | Vendor | `src/engine/run/vendor.ts` + test | Stock of 5 color cards and 2 colorless placeholders; buy with gold; removal at 75 +25 each time |
| 7 | Act 1 content | `src/content/enemies/act1.ts`, `src/content/encounters/act1.ts`, `src/content/cards/{white,red,green}.ts`, `src/i18n/{en,es}.ts` | 6 common enemies, 3 elites, 2 bosses; 14 cards per White, Red, Green |
| 8 | Map screen | `src/ui/map/*.tsx` | Shows the act map, reachable nodes and path; mouse and keyboard choice |
| 9 | Reward, campfire, vendor and deck screens | `src/ui/run/*.tsx` | Each node's screen works with mouse and keyboard; deck viewer from any screen |
| 10 | End-to-end act test | `tests/e2e/act.spec.ts` | Playwright plays a seeded act start to boss through every node type |

## v0.3: three acts (outline)

Acts 2 and 3 maps and enemies; events engine and ~8 events with shown odds; treasure node; relics engine and ~12 relics (elite, boss 1 of 3, treasure, vendor); save after every action, resume, versioned migrations; settings screen with language.

## v0.4: bots and balance (outline)

Casual bot; tryhard bot with fixed search budget; `pnpm balance` and `docs/BALANCE_REPORT.md`; CI balance sample inside `check`; exploit tests (caps, turn cap, single card and relic outliers); first tuning pass on the White, Red and Green numbers.

## v0.5: all colors (outline)

Blue and Black cats, cards and keywords (Scry, Delay, Poison, Sacrifice); 20 cards per color; 10 starting multicolor cards; ~20 colorless cards; pool quotas enforced; balance pass over the 25 compositions; first-Run suggestion.

## v0.6: meta progression (outline)

Fish earnings; unlock screen and the unlock tree; Mischief levels 1–10; 25 achievements with a local toast; cosmetics (hats, card backs, collar); save export and import.

## v0.7: polish (outline)

Synthesized sound effects; 3–4 CC0 music loops (each download approved by the user) with `ASSET_LICENSES.md`; volume and mute; final art from the user; cat and enemy names; remaining content to v1.0 counts; full balance pass; release `v1.0`.
