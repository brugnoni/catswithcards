# CI/CD

## One gate

`scripts/check` is the only definition of "passing". The pre-commit hook and CI both call it, so a check added there applies everywhere. Order it fastest first: format, lint, types, unit tests, build, end-to-end.

It scans for secrets with `gitleaks` (staged changes on a local run, the whole history in CI; installed in both) and checks relative Markdown links. Its stack block fails while the repository holds code and the block is not configured: an unconfigured gate never reports success for work it did not do.

When a full run takes more than about 30 seconds, give it a `fast` mode (secrets, links, format, lint, types, unit tests): the hook runs `sh scripts/check fast` and CI runs the full check.

## CI

- Runs on every PR and on `main`. A red `main` is fixed or reverted before anything else.
- Installs from the lockfile, on a pinned runtime version.
- Pins third-party actions and tools to a commit SHA or checksum, and grants the least permissions per job.
- Dependabot keeps action pins current. Tools installed by URL and checksum (gitleaks in `ci.yml`) are bumped by hand at each foundation release. Add the stack's ecosystem to `.github/dependabot.yml` when it is chosen, next to its toolchain setup in `.github/workflows/ci.yml`.
- Make the `check` job required on `main` when the GitHub plan allows it. GitHub Free cannot enforce this on private repositories; the merge rule in `AGENTS.md` holds either way.

## CD

- Deploy only from `main`, only after the gate passes, only to the targets listed below.
- Build once and deploy that artifact.
- Know how to roll back before the first deploy.

## Releases

- Versions follow SemVer and are annotated git tags (`v1.2.0`): MAJOR breaks something for users, MINOR adds, PATCH fixes.
- `CHANGELOG.md` (Keep a Changelog format) is written at release time from `git log <last tag>..HEAD`, never by each PR, so parallel PRs do not conflict. The tag message repeats that version's section.
- A project creates `CHANGELOG.md` with its first release.

## This project

- **Gate:** `pnpm check` runs `sh scripts/check`. `fast` mode for the hook: secrets, links, format, lint, types, unit tests. Full mode for CI adds the build, the Playwright tests and the balance sample (`docs/SPEC.md`, "Balance").
- **Deploy target:** GitHub Pages at `https://brugnoni.github.io/catswithcards/`, built by the same workflow after `check` passes on `main`. Vite `base` is `/catswithcards/`.
- **Required check:** the repository is public, so `check` is required on `main` and auto-merge waits for it.
- **Rollback:** revert the PR's squash commit on `main`; the revert redeploys.
- **Releases:** one tag `v0.N` per milestone. Exception to "Releases" above: the `CHANGELOG.md` section is one line per merged PR, taken from the squash commit subjects since the last tag, deletions included, written at tag time so parallel PRs never conflict on it.
- **Balance report:** `pnpm balance` runs `src/sim/balance.report.test.ts` and rewrites `docs/BALANCE_REPORT.md`; commit the result. Per composition, fixed seeds: 100 casual Runs on Normal with the start pools and 100 with everything unlocked, and 20 tryhard Runs with everything unlocked on Normal and 20 at Mischief 10. It sets Vitest's mode to `balance` (the test also runs with `BALANCE=full`), so it works in any shell and `pnpm check` skips it. It takes under an hour; its "Run time" line has the last figure.
