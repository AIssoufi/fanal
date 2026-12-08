# Working with the coding agent

The tickets are the GitHub issues of `AIssoufi/fanal`. A master session hands them out; each ticket has its own session, worktree and `issue-<number>` branch.

## Master session

In the main checkout of the repository, on `main`:

```
claude
```

Then `/repo-master`. The master launches one session per ready ticket, that is an open issue without the `needs-owner`, `needs-designer` or `blocked` labels, with the single instruction "Traite le ticket issue-135.". It validates the plan of each session (`CLAUDE.md`, "Validation des plans par la session maître"), passes on to you what is yours to decide, and removes the merged worktrees.

## A ticket without a master

```
Traite le ticket issue-135.
```

The session offers its plan and waits for your agreement. For it to go on without waiting, add: "sans attendre de validation du plan".

## New ticket

An issue in French: the context, the prerequisites, then the criteria as checkboxes. The `needs-owner` label while it waits for your agreement or for an online account, `needs-designer` while it waits for a mockup: the master launches it only once the label is removed.

## Tips

- If a session stops in the middle of a ticket, start it again in its worktree: "Reprends le ticket issue-135 : regarde git status et la pull request, termine ce qui manque."
- After each ticket that touches a screen, open the app and compare it with the mockup yourself.
- When a session offers to deploy or to act on an online account, check that `docs/online-accounts.md` is done for that step.
