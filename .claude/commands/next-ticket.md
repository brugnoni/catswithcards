---
description: Claim and build the next ready ticket of the current milestone, then auto-merge it.
---

Build one ticket from claim to auto-merge, following `AGENTS.md` and `docs/WORKFLOW.md`.

1. Find the current milestone: the open GitHub Milestone with the lowest `v0.N`.
2. Pick the open issue in it with the lowest number that is labelled `ready-for-agent`, has no assignee and no open blocker (`docs/agents/issue-tracker.md`). If none, say so and stop.
3. Claim it as the session's first write: `gh issue edit <n> --add-assignee @me`, then branch `<n>-short-slug` from an up-to-date `main`, push it and open a draft PR whose body says `Closes #<n>`.
4. Read only the files the ticket names, plus the documents `AGENTS.md` sends you to. If the ticket is missing a fact you need, comment on the issue, remove `ready-for-agent`, add `needs-info`, and stop.
5. Build test first (`tdd`). Run the targeted tests while working.
6. Self-review the branch diff (`docs/TESTING_AND_REVIEW.md`) and fix the findings.
7. Merge the latest `main` into the branch, then run `pnpm check` once.
8. Write the PR body with `pr` (what changed, why, how it was tested, any change to dependencies, CI, data formats or saves), mark it ready and run `gh pr merge --squash --auto`.
9. Wait for CI with `gh pr checks --watch`. If it fails or the PR conflicts, fix it on the same branch and push again; never weaken a test or check. Stop when the PR is merged or you are blocked.
10. Report the PR link, what you ran and what you skipped. Be token-efficient: the owner is on the Claude Pro plan.
