# Workflow

## Phases

Move to the next phase when the user says so. A small, clear fix may go straight to Build. Inside a `ready-for-agent` ticket, Build, Review and Ship run without stopping.

| Phase  | Done when                                                            |
| ------ | -------------------------------------------------------------------- |
| Align  | Every open decision is answered by the user                          |
| Spec   | Behavior, scope and out-of-scope are written down                    |
| Slice  | Each ticket is a thin end-to-end change that can ship alone          |
| Build  | The ticket's behavior is tested and `check` passes                   |
| Review | Findings are fixed or explicitly declined by the user                |
| Ship   | CI `check` is green, auto-merge merged it, and `main` is still green |

## Claiming a ticket

- A ticket is a GitHub issue in the current milestone. Agents take issues labelled `ready-for-agent` with no open blocker and no assignee. `/next-ticket` picks the lowest number.
- An issue with an open PR is taken. Do not start one.
- A ticket fits one PR of about 300 changed lines of production code. Tests and the lockfile do not count. If it will not fit, stop and comment on the issue.
- To claim issue 42: branch `42-short-slug` from `main`, push it and open a draft PR whose body says `Closes #42`, before any other work.

## Building a ticket

This order replaces the one in `/implement`.

1. Note the starting commit of the branch.
2. Build test first (see `TESTING_AND_REVIEW.md`) until `check` passes.
3. Commit and push the branch.
4. Review the commits since the starting commit (`mattpocock-skills:code-review`, the starting commit as its fixed point).
5. Fix the findings and commit the fixes separately. List any finding left unfixed, and why, in the PR body.
6. Merge the latest `main` into the branch, then run `pnpm check` once.
7. Write the PR body: what changed, why, how it was tested, and any change to dependencies, CI, data formats or saves. The PR title becomes the squash commit subject and the changelog line, so it says what changed for the player or the developer, deletions included.
8. Mark the PR ready and enable auto-merge: `gh pr merge --squash --auto`. CI is the gate.
9. If CI fails or the PR conflicts, fix it on the same branch and push again. Never skip, disable or weaken a test or check to get green.

## Git

- Trunk-based: `main` is always deployable and changes only through a PR.
- Short-lived branches, squash merge: each PR becomes one commit on `main`.
- One PR, one reason. A refactor and a behavior change go in separate PRs.
- Merge one PR at a time. Before merging, update the branch from `main` and let `check` pass again.
- Never force-push `main`.

## Parallel agents

- One chat = one ticket = one branch = one worktree = one PR. At most 2 agents run at once.
- Before editing, list the files you expect to change and compare them with open branches and PRs. On overlap, stop and tell the user.
- A cross-cutting rename or move runs alone, merges first, and other branches then update from `main`.
- Delegated agents get explicit file ownership and do not commit; the agent that delegated reviews and commits.
- Anything worth keeping is committed or copied out before a worktree is removed; ignored files vanish with it.

## Handing off

Each branch keeps its own `docs/handoff/<BRANCH_NAME>.md` (branch name in `UPPER_SNAKE_CASE`, `/` becomes `_`), updated in the same commits as the work, so parallel branches never edit the same file. Sections: Goal, Status, Decisions, Pending, How to verify.

Before merge, move what stays true to the document that owns it (`GLOSSARY.md`, `docs/ARCHITECTURE.md`, `docs/CI_CD.md`, an ADR), then delete the branch file. If work remains, keep the file and say so in the PR.

## Milestones

- Each milestone is a GitHub Milestone `v0.N` and ends in a deployed, playable build.
- When its last ticket merges: write `docs/playtests/V0_N.md` (a short script for two players, under 15 minutes), tag `main` with `v0.N`, and write that version's `CHANGELOG.md` section (see `CI_CD.md`).
- Playtest notes arrive as issues from the playtest template. After the playtest, the user's accepted behavior goes into `HANDOFF.md`, and fixes become tickets.
