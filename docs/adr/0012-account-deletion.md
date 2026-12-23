# ADR 0012: an account is deleted at once, its posts stay without an author

Status: accepted, 23 December 2026.

## Context

A member may delete their account by themselves (#263). Their personal data must leave the database, while the workspace they shared keeps working: its posts are the work of a team, and the scheduled ones were promised for a time.

Three points had no answer in the architecture:

- an account created with Google has no password to type again before a deletion;
- the files of the media are in R2, out of reach of a transaction of Postgres;
- a daily post follows the time zone of its author, which leaves with the account.

## Decision

- **A real deletion, in one transaction**: the row of `users` is deleted, not marked. No delay, no way back, and nothing to clean up later. The posts, submissions and reviews keep an empty author, as the foreign keys already allowed, and the web app names it « Un ancien membre ».
- **A workspace left empty is deleted** with its posts, its media and its accounts. The only admin of a workspace that has other members is refused until they hand the role over.
- **Proof of identity**: the password, or a new sign-in with Google at the address of the account. The proof from Google is a row of `account_deletion_proofs`, valid five minutes and once, whose token is in a cookie sent to `/me/deletion` only. A signed cookie alone, without a row, could serve several times. The callback stays the one of the sign-in, so that the OAuth client of Google needs no other address.
- **Files through the queue**: the transaction adds `delete_media_files` jobs, which the dispatcher runs and tries again ([ADR 0004](0004-postgres-job-queue.md)). They belong to no workspace, or they would leave with it. A second pass, an hour later, catches a file whose sending ended after the first.
- **Time zone on the post**: `posts.time_zone` is empty while the author exists, and holds their zone from the deletion on. Written on every post from the start, it would stop following a member who changes their zone.

## Consequences

- An account deleted by mistake cannot be restored, which the dialog says before the proof.
- The API now deletes objects of R2: its token needs the level « Object Read & Write » ([Media](../media.md#r2)). When it cannot, the jobs fail with their keys, so that they can run again.
- Every reader of an author, a submitter or a reviewer copes with an empty one, in the API, the e-mails and the web app.
- Another table that points to `users` must choose what its rows become: deleted, or kept without the person.
- The history that Neon keeps, to restore a branch at an earlier time, still holds the deleted rows until it expires.
