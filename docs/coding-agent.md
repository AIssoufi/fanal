# Working with the coding agent

The tickets are the GitHub issues of `AIssoufi/fanal`. A master session hands them out; each ticket has its own session, worktree and `issue-<number>` branch.

## Master session

In the main checkout of the repository, on `main`:

```
claude
```

Then `/repo-master`. The master launches one session per ready ticket, that is an open issue without a label that holds it back ([New ticket](#new-ticket)), with the single instruction "Traite le ticket issue-135.". It validates the plan of each session ([Validation des plans par la session maître](agents/plan-review.md), in French), passes on to you what is yours to decide, and removes the merged worktrees.

## A ticket without a master

```
Traite le ticket issue-135.
```

The session offers its plan and waits for your agreement. For it to go on without waiting, add: "sans attendre de validation du plan".

## Checks

Locally, a session runs targeted checks: lint and format of the changed files, the typecheck of the changed package, `vitest related --run`, the touched Playwright spec alone on Chromium with one worker through `heavy.sh`, and a build only when the change can break it. The full suites run in the CI. The sessions share one server of 4 threads, and the CI runs every check again on each push; `heavy.sh` (`~/.claude/skills/verify-and-merge/scripts/heavy.sh`) lets only two heavy commands run at once on that server. Outside the CI, Vitest takes 2 workers at most and Playwright 1.

[The course of a ticket](agents/ticket-workflow.md) (step 4 of « Façon de travailler ») lists the commands to run before a push, and what only the CI runs: the full unit tests, the integration tests on Postgres, the Playwright journeys and the build. A session starts Postgres in Docker only to run a touched spec alone or to reproduce a failure of the CI, and waits for the CI in the foreground, as the `verify-and-merge` skill says, never in a background task.

## New ticket

An issue in English:

- **Title**: `<area>: <result>`, such as `docs: README and docs promise only what exists`.
- **Body**: the expected result, then the acceptance criteria as checkboxes, each one checkable.
- **Priority**: one label, from `P0` to `P3`.
- **Milestone**: the one of its lot.

| Priority | Means                                                   |
| -------- | ------------------------------------------------------- |
| `P0`     | Production broken or `main` red: before everything else |
| `P1`     | The current lot                                         |
| `P2`     | The next lot, or useful soon                            |
| `P3`     | Later                                                   |

Four labels hold a ticket back. The master launches it only once they are removed:

| Label            | The ticket waits for                                                     |
| ---------------- | ------------------------------------------------------------------------ |
| `blocked`        | Another ticket, or something outside the repository, named in the ticket |
| `to-refine`      | A missing part of the ticket, such as its acceptance criteria            |
| `needs-owner`    | Your agreement, or an online account                                     |
| `needs-designer` | A mockup, or an answer of the designer                                   |

## Deviations

A session never waits for an answer. A choice it makes alone, such as a text or a state that no mockup draws, becomes a deviation: a GitHub issue labelled `deviation` and `needs-designer` (or `needs-owner`), a sub-issue of its ticket, and the session goes on. The designer settles it with one comment that starts with "Décision :", then closes the issue or removes the label, as the [designer's guide](deviations/README.md) says. The deviations settled before December 9, 2026 were kept in files, which only the git history holds now.

## Design packages

Only the tokens, the rules and the component sheets of a design package enter the repository, in `docs/design-system/`. Its screens and its captures stay outside, like every mockup, and so does its `TICKETS.md`: each of its tickets becomes an issue directly.

## Tips

- If a session stops in the middle of a ticket, start it again in its worktree: "Reprends le ticket issue-135 : regarde git status et la pull request, termine ce qui manque."
- After each ticket that touches a screen, open the app and compare it with the mockup yourself.
- When a session offers to deploy or to act on an online account, check that `docs/online-accounts.md` is done for that step.
