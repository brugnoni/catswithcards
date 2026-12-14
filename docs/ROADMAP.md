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

## v0.1 and v0.2: tickets

The tickets, with files, acceptance criteria, tests and blockers, are GitHub Issues in the milestones [v0.1](https://github.com/brugnoni/catswithcards/milestone/1) (#1–#13) and [v0.2](https://github.com/brugnoni/catswithcards/milestone/2) (#14–#23). An issue is startable when it has no open blocker; `/next-ticket` picks the next one.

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
