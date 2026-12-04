# Posts

A post is written once for several social accounts of a workspace. The API lists, writes, changes and deletes the posts of the workspace of the signed-in user; scheduling, reviews and publishing come with the next tickets (T10, T12, T13).

## Routes

| Route                     | Does                                                                     | Answers                      |
| ------------------------- | ------------------------------------------------------------------------ | ---------------------------- |
| `GET /posts`              | Lists the posts that the filters keep, with their thread and accounts    | 200, 401, 403, 422           |
| `POST /posts`             | Saves a new draft of the signed-in user                                  | 201, 401, 403, 422           |
| `PATCH /posts/{post_id}`  | Changes the values given of a draft, or of a post sent back by a review  | 200, 401, 403, 404, 409, 422 |
| `DELETE /posts/{post_id}` | Deletes such a post for the whole team, with its thread and its accounts | 204, 401, 403, 404, 409, 422 |

Every route reads the access token in `Authorization: Bearer`, as the `/me` routes do ([Authentication](authentication.md#routes)), and works on the first workspace of the user. Without a database, every route answers 503.

## Filters of the list

| Parameter | Keeps                                                                                                | Default       |
| --------- | ---------------------------------------------------------------------------------------------------- | ------------- |
| `status`  | The statuses given, repeated for several: `status=draft&status=changes_requested`                    | Every status  |
| `network` | The posts that go out on this network, by one of their accounts at least                             | Every network |
| `q`       | The posts whose title, body or a message of the thread holds this text, whatever the case (200 max.) | Every post    |
| `sort`    | `updated`: the last changed first; `scheduled`: the earliest planned date first, undated ones last   | `updated`     |

The answer is `{"items": [...]}`, without pages for now: the object leaves room for a cursor if a workspace ever holds too many posts. Each post gives its author (none once they deleted their account), its thread after the body, and its accounts in the order of the networks of the design system: Facebook, LinkedIn, YouTube, TikTok, X. The search runs `ILIKE` in Postgres, so `é` and `É` match but `e` does not find `é`; `%` and `_` match themselves.

## Rules

- **Who**: every member reads the posts of their workspace; only admins and editors write, change and delete them, a viewer gets 403 `role-not-allowed`. Any writer changes any draft of the workspace, not only theirs.
- **Isolation**: a post of another workspace answers 404 `post-not-found`, as an unknown one does; an account of another workspace in `account_ids` answers 422 `unknown_account` on that field. Each repository query filters on the workspace.
- **Which posts change**: only a draft (`draft`) or a post sent back by a review (`changes_requested`); any other answers 409 `post-not-editable`. The row of the post is locked (`SELECT … FOR UPDATE`) while it changes, so two changes run one after the other.
- **Values**: a title of 120 characters at most once trimmed, none when blank; a body of 63,206 characters at most, the limit of Facebook, since the limit of each network applies when the post is scheduled (T10); a planned date with its offset, answered in UTC, which a draft keeps without being scheduled; 50 accounts at most, each counted once.
- **Changes**: in `PATCH`, a field left out keeps its value; a null `title` or `scheduled_at` is cleared, while a null `body` or `account_ids` is kept. New accounts replace those of the post: the targets of the accounts kept stay as they are.
- **Deletion**: the database deletes the thread, the targets, the media links and the reviews of the post with it (`ON DELETE CASCADE`); the media stay in the library of the workspace.

The editing of the thread (T11) and of the repetition (T10) is not open yet: the routes return them as they are.

## Code

| Layer     | Files                                                                                                                                                                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain    | `domain/posts.py` (statuses, limits, `is_editable`), `domain/workspaces.py` (`can_write_posts`)                                                                                                               |
| Use cases | `application/posts/`: one file per action, ports in `ports.py`, refusals in `errors.py`                                                                                                                       |
| Database  | `adapters/database/repositories/posts.py`                                                                                                                                                                     |
| HTTP      | `api/posts/`: routes, bodies, services and problems                                                                                                                                                           |
| Tests     | `tests/application/posts/` on in-memory doubles; `tests/api/posts/test_routes.py` on the same; `tests/adapters/database/test_posts.py` and `tests/api/posts/test_database.py` on Postgres, isolation included |

## Web app

The Drafts screen (`/brouillons`) lists the posts whose status is `draft`, through
`draftsQueryOptions` of `apps/web/src/api/posts.ts`. The loader of the route reads the first list;
a new search waits 300 ms after the last key, and keeps the current list on screen, dimmed, until
the API answers. The count of the sidebar shares the cache of that list (`useDraftCount`), so a
deletion updates both. Viewers read the drafts without the buttons that change them.

| Part       | Files                                                                                                     |
| ---------- | --------------------------------------------------------------------------------------------------------- |
| Client     | `api/posts.ts`: `listPosts`, `postsQueryOptions`, `draftsQueryOptions`, `deletePost`                      |
| Screen     | `features/drafts/DraftsPage/`: toolbar, card, delete dialog, `useDraftFilters`, `useDeleteDraft`          |
| Texts      | `features/drafts/constants/texts.ts`, dates and labels in `features/drafts/utils/`                        |
| Navigation | `components/AppLayout/hooks/useDraftCount/`                                                               |
| Mocks      | `mocks/posts/`: the four drafts of the Drafts mockup and a scheduled post, with `GET` and `DELETE` routes |
| Journey    | `e2e/drafts.spec.ts`, on the real API                                                                     |
