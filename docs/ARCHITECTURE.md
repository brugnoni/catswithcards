# Architecture

Principles that hold for a script, a service or a large system. Record the project's actual shape under "This project".

## Principles

- **Deep modules:** a small interface hiding a lot of behavior. A module that only forwards calls should be removed.
- **One owner per rule.** Each business rule and piece of data has a single source of truth that others call.
- **Dependencies point one way**, from the edges (UI, transport, storage) toward the core. No cycles.
- **A boundary needs a reason:** a second implementation, a test that cannot run otherwise, or a part that changes at a different pace.
- **Public interfaces are contracts.** Version stored data and external APIs, and keep a migration path.

## Growing

Start with the fewest modules that work. Split when one part has two unrelated reasons to change or keeps causing merge conflicts. Add processes, services or repositories only when one deployable unit demonstrably cannot do the job.

## Decisions

Write an ADR (`docs/adr/`) only when a decision is hard to reverse, surprising without context, and the result of a real trade-off.

## This project

### Modules and import direction

| Folder         | Owns                                                                                                              | May import                    |
| -------------- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `src/engine/`  | All game rules: run, map, combat, effects, rewards, meta. Pure TypeScript, no React, no browser APIs.             | `src/content/` types only     |
| `src/content/` | Cards, cats, enemies, encounters, relics, events, unlocks, achievements: typed data objects, one folder per kind. | `src/engine/` types only      |
| `src/i18n/`    | `t()`, the `en` and `es` catalogs.                                                                                | nothing                       |
| `src/save/`    | `localStorage` reads and writes, save versions, migrations, export and import.                                    | `src/engine/` types           |
| `src/audio/`   | Synthesized sound effects, music playback, volume.                                                                | nothing                       |
| `src/ui/`      | React screens and components.                                                                                     | everything above              |
| `src/sim/`     | Casual and tryhard bots, balance runner, report writer (Node only).                                               | `src/engine/`, `src/content/` |
| `tests/e2e/`   | Playwright flows against the built app.                                                                           | the built app                 |

The engine receives content as an argument, so tests use small fake content.

### State and actions

- One immutable `GameState` holds the profile (meta progression, settings, achievements) and the active run (map, deck, party, combat, RNG streams).
- The only way to change it is `apply(state, action, content) => state`. An invalid action returns the same object, spends nothing and records nothing.
- The UI keeps the state in one React reducer that calls `apply`, and saves after every action.
- Per-turn caps (actions, extra energy, extra draws) and the fight turn cap are enforced inside `apply`, so bots and players hit the same limits.

### Randomness

- A run has one seed. Separate seeded generators (streams) are derived from it: `shuffle`, `ai`, `loot` (rewards, vendor, events, treasure) and `map`. Their state lives in `GameState`, so a reload replays exactly.
- Nothing in `src/engine/` calls `Math.random` or reads the clock.

### Content as data

- A card's behavior is a list of effect operations from a small closed set (`damage`, `block`, `heal`, `draw`, `applyStatus`, `scry`, `gainEnergy`, …). Adding a card is data only. Adding an operation is an engine change with its own test.
- Every visible string is a translation key, for example `card.white.pawStrike.name`. A test fails when a key is missing in `en` or `es`, or when a catalog has an unused key.
- Content tests validate every item: references resolve, numbers are in range, and the color quotas in `docs/SPEC.md` hold.

### External systems

None at runtime. GitHub Pages serves the static build. No backend, accounts, telemetry or remote calls.
