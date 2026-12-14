# Project rules

Cats with Cards: a single-player deckbuilder roguelike for desktop browsers, where the player leads a party of 1 to 3 cats, one per color. A personal project, public on GitHub, played by the user and their partner.

## Always

- **The user steers the plan.** Design changes, new milestones and anything not in a ticket go to the user first. Inside a `ready-for-agent` ticket, agents work autonomously.
- **Agents merge their own PRs** through auto-merge once CI `check` is green (see `docs/WORKFLOW.md`).
- **Ask the user, each time, before** deleting anything that would lose documentation; anything outside this repository or on the user's computer (repository settings, installing tools, downloading files, adding a paid or remote service); and work that would exceed the Claude Pro plan's usage limits. Nothing else in an ordinary ticket needs approval.
- **`check` is the gate.** `pnpm check` (it runs `sh scripts/check`) passes once before every merge. While working, run the targeted tests; the pre-commit hook runs the fast mode. Fix the cause of a failure; hooks and tests stay on.
- **Never merge a PR whose CI `check` is not green.**
- **Agents** run on Sonnet 5.5 at medium effort, at most 2 in parallel, one ticket each, started with `/next-ticket`.
- **Game rules live in `docs/SPEC.md`.** A ticket that changes a rule changes the spec in the same PR. Behavior the user accepted in a playtest is listed in `HANDOFF.md`.
- **Smallest complete change.** Reuse the codebase, then the standard library, then the platform, then an installed dependency, then write new code.
- **Evidence over claims.** Report what you ran and what it printed. Say what you skipped.
- **Use the glossary.** Names in code, docs and replies follow `GLOSSARY.md`.
- **Markdown file names** are `UPPER_SNAKE_CASE.md` (for example `CI_CD.md`), including files a skill generates. Exceptions: ADRs are `NNNN-slug.md`, and a name a tool reads by path stays as the tool expects (for example `docs/agents/*.md`).
- **Keep secrets out of the repository.**
- **Commits:** a brief subject and a short description. No `Co-Authored-By` or other attribution lines.

## Read before you

| When you are about to | Read |
|---|---|
| change game rules, content or balance | `docs/SPEC.md` |
| plan or pick work for a milestone | `docs/ROADMAP.md` |
| add or change an image asset or its prompt | `ART_DIRECTION.md` |
| write or change code | `docs/CODING_STANDARDS.md` |
| add a module, dependency or boundary, or restructure | `docs/ARCHITECTURE.md` |
| create, move or name files and folders | `docs/ORGANIZATION.md` |
| start work, branch, commit, open a PR or run agents in parallel | `docs/WORKFLOW.md` |
| write tests, fix a bug or review a change | `docs/TESTING_AND_REVIEW.md` |
| touch the gate, CI, deploy or releases | `docs/CI_CD.md` |
| handle secrets, user input, dependencies or permissions | `docs/SECURITY.md` |
| pick a skill for a task | `docs/SKILLS.md` |

Past decisions live in `docs/adr/`. Check it before reopening one.

## Agent skills

### Issue tracker

Tickets are GitHub Issues, handled with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The skills' five default labels. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the root. See `docs/agents/domain.md`.

## Keeping these documents true

One fact lives in one place. Change a document in the same commit that changes the behavior it describes. When the code or config already says it, do not repeat it here. Delete rules that stopped changing what anyone does.
