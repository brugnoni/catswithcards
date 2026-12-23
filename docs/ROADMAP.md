# Roadmap

Each milestone ends in a deployed, playable build tagged `v0.N`, with a playtest script in `docs/playtests/` (see `WORKFLOW.md`, "Milestones"). Detailed tickets exist only for the current and next milestone; later ones are outlines that become tickets when their milestone starts.

| Milestone | Playable result |
|---|---|
| v0.1 | One fight with a party of 1–3 cats from White, Red and Green |
| v0.2 | One full act: map, fights, elites, boss, rewards, campfire, vendor |
| v0.3 | Both bots, exploit tests, CI balance sample, first balance report and tuning on act 1; playtest fixes and card upgrades |
| v0.4 | Three acts, events, treasure, relics, saving and resuming, settings |
| v0.5 | All 5 colors, multicolor and colorless cards, content quotas |
| v0.6 | Fish, unlocks, Mischief levels, achievements, cosmetics, export and import |
| v0.7 | Sound, music, final art, names and polish: release candidate for v1.0 |
| v1.0 | Release of the v0.7 build with the balance report as is; balance changes follow playtests |

## v0.1 to v0.5: tickets

The tickets, with files, acceptance criteria, tests and blockers, are GitHub Issues in the milestones [v0.1](https://github.com/brugnoni/catswithcards/milestone/1) (#1–#13), [v0.2](https://github.com/brugnoni/catswithcards/milestone/2) (#14–#23), [v0.3](https://github.com/brugnoni/catswithcards/milestone/3) (#57–#67) [v0.4](https://github.com/brugnoni/catswithcards/milestone/4) (#68–#80) and [v0.5](https://github.com/brugnoni/catswithcards/milestone/5) (#108, #110, #112–#122). An issue is startable when it has no open blocker; `/next-ticket` picks the next one.

Bots and balance come before the three acts so each new piece of content is measured as it lands. Until v0.4, balance targets are measured on act 1.

## v0.5: all colors

Blue and Black cats with Scry, Delay and Sacrifice; 20 offered cards per color (12 common, 6 uncommon, 2 rare); 1 multicolor card per color pair; 12 colorless cards; pool quotas enforced; balance over the 25 compositions; the first Run suggests White alone. The second multicolor card per pair comes in v0.6 and the remaining colorless cards by v1.0.

## v0.6: meta progression

Fish earnings; unlock screen and the unlock tree, whose 5 unlockable cards per color must cover the function-minimum gaps of the 20-card start pools (White 2 draw; Blue 1 heal; Black 2 block and 1 draw; Red 1 block, 1 heal and 1 draw; Green 1 draw; see `docs/SPEC.md` §2); the 7 compositions outside the casual band in `docs/BALANCE_REPORT.md` ([#143](https://github.com/brugnoni/catswithcards/issues/143)); second multicolor card per pair, 15 relics and 8 events as unlocks; Mischief levels 1–10; 25 achievements with a local toast; cosmetics (hats, card backs, collar); save export and import. Tickets: milestone [v0.6](https://github.com/brugnoni/catswithcards/milestone/6), spec in #147. Balance targets left unmet are listed in `docs/playtests/V0_6.md`.

## v0.7: polish (outline)

Synthesized sound effects; 3–4 CC0 music loops (each download approved by the user) with `ASSET_LICENSES.md`; volume and mute; final art from the user; cat and enemy names; remaining content to v1.0 counts; full balance pass; release `v1.0`.
