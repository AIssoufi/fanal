# What happens when a member deletes their account?

A member deletes their account from their profile, once they proved who they are. Their name, their address and their password leave the database at once; the posts they wrote stay in a workspace that still has members, and leave with a workspace that has nobody else ([ADR 0012](adr/0012-account-deletion.md)). The texts and the refusals come from the decision of the designer on #263.

## Routes

| Route                      | Does                                                                                            | Answers                           |
| -------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------- |
| `GET /me/deletion`         | Tells the workspace of the user, how many others are in it, and whether they are its only admin | 200, 401, 403, 503                |
| `POST /me/deletion/google` | Starts the proof with Google: answers the page of Google                                        | 200, 401, 403, 503                |
| `POST /me/deletion`        | Deletes the account, with `{"password": "…"}`, or `{"password": null}` after Google             | 204, 401, 403, 409, 422, 429, 503 |

Every refusal deletes nothing:

| Code                   | Status | When                                                                                                                               |
| ---------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `invalid-request`      | 422    | The password is wrong (`wrong_password` on `password`), which counts as a failed sign-in                                           |
| `too-many-attempts`    | 429    | Too many wrong passwords, against the [limits of the sign-in](authentication.md#limits-on-the-attempts)                            |
| `google-proof-missing` | 409    | Neither a password nor a proof from Google                                                                                         |
| `google-proof-expired` | 409    | The proof from Google is more than five minutes old                                                                                |
| `last-admin`           | 409    | The user is the only admin of a workspace that has other members: they hand the role over first ([Team](team.md#roles-and-review)) |
| `demo-account-locked`  | 403    | The shared demo account, which nobody deletes ([Demo](demo.md#locked-actions))                                                     |

## Proof with Google

A user without a password proves who they are with Google, through the pages and the callback of the [sign-in](authentication.md#sign-in-with-google):

1. `POST /me/deletion/google` keeps the id of the user in the `fanal_google_sign_in` cookie and offers the address of their account first.
2. `GET /auth/google/callback` recognises that cookie and opens no session. When Google verified the address that the account has now, it stores a proof, valid five minutes and once: the database keeps the SHA-256 of its token (`account_deletion_proofs`), the browser its token, in the `fanal_deletion_proof` cookie, sent to `/me/deletion` only.
3. The browser comes back to `/profil?suppression=<end>`, where the dialog opens again: `confirme`, `refus`, `expire`, `autre-compte`, `erreur` or `indisponible`.

The dialog never tells the other address that Google verified. A password, when the request holds one, is checked rather than the proof.

## What leaves and what stays

Everything happens in one transaction (`application/profile/delete_account.py`), which locks the rows in the order of the dispatcher: jobs, posts, accounts.

| What                                                     | Workspace with other members                                                                                | Workspace with nobody else |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------- |
| Name, address, password, sessions, links and proofs      | Deleted                                                                                                     | Deleted                    |
| Attempts counted for the address, invitations sent to it | Deleted                                                                                                     | Deleted                    |
| Posts, submissions and reviews                           | Kept, without an author                                                                                     | Deleted                    |
| Scheduled posts                                          | Leave at the time planned                                                                                   | Deleted, with their jobs   |
| Media and connected accounts                             | Kept                                                                                                        | Deleted, files included    |
| E-mails still in the queue to the user                   | Deleted                                                                                                     | Deleted                    |
| E-mails still in the queue that name the user            | Say « Un ancien membre », or the workspace alone for an invitation; a request of the editor role is dropped | Deleted                    |

- **Sessions**: the access tokens of the account answer 401 at once, since every route reads the account; its refresh tokens are gone.
- **Daily posts**: the next post is at the same time of the day in the time zone of its author. The deletion writes that zone on their daily posts (`posts.time_zone`), which the next ones copy, so that a post planned at 9 a.m. in Moroni does not move to 9 a.m. in Paris.
- **Files**: the rows of the media leave with the workspace, and `delete_media_files` jobs delete the files, 50 per job, at once then an hour later, for a file whose sending was under way ([Queue of jobs](queue.md#deleting-files)).
- **E-mail being added**: the dispatcher checks again that the accounts an e-mail goes to and names still exist, for one that another request was adding during the deletion.
- **Errors of the jobs**: `last_error` never keeps an e-mail address, which `[address]` replaces.

## Web app

- **Card**: « Supprimer mon compte », at the end of the profile (`ProfileView/DeleteAccountCard/`). It reads `GET /me/deletion` before it opens a dialog: `DeletionDialog`, which lists what is deleted and what stays, then asks for the password or for Google; or `OnlyAdminDialog`, « Nommez d’abord un autre administrateur », which leads to the team.
- **Demo**: the profile of Visiteur Démo tells that the account is not deleted, without a button (`DemoDeletionCard/`).
- **Afterwards**: the session of the tab is forgotten, and the sign-in page tells the result once (`LoginPage/DeletionResultMessage/`): « Compte supprimé » after a 204, at the first sending or at a next one; « Suppression à vérifier » when a sending got no answer and the next one finds no session, since the account may still exist (decision on #301). `deletionResultStore` carries the result, in memory only: a reload forgets it.
- **« Un ancien membre »**: `nameMember` and `nameMemberInSentence` (`utils/names.ts`) name an author, a submitter or a reviewer whose account is gone, in the review, the drafts, the calendar and the history of a post.
- **Texts**: `features/profile/constants/deletion.ts`.
- **Journeys**: `e2e/account-deletion.spec.ts` for a member alone, for a deletion that nothing confirmed and for the demo; the end of `e2e/roles.spec.ts` for a workspace with two members.
