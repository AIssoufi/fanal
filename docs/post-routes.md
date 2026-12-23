# Which routes serve the posts, and where is their code?

## Routes

| Route                                   | Does                                                                     | Answers                      |
| --------------------------------------- | ------------------------------------------------------------------------ | ---------------------------- |
| `GET /posts`                            | Lists the posts that the filters keep, with their thread and accounts    | 200, 401, 403, 422           |
| `POST /posts`                           | Saves a new draft of the signed-in user                                  | 201, 401, 403, 422           |
| `GET /posts/{post_id}`                  | Reads a post, such as a draft to resume in the editor                    | 200, 401, 403, 404, 422      |
| `PATCH /posts/{post_id}`                | Changes the values given of a draft, or of a post sent back by a review  | 200, 401, 403, 404, 409, 422 |
| `DELETE /posts/{post_id}`               | Deletes such a post for the whole team, with its thread and its accounts | 204, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/move`            | Changes the planned date of a post, and nothing else                     | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/schedule`        | Schedules a draft for its planned date                                   | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/publish-now`     | Schedules a draft for the time of the request, for the queue to send it  | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/unschedule`      | Sends a scheduled or failed post back to the drafts                      | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/retry`           | Sends a failed post again as it is, where it failed                      | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/submit`          | Submits a draft to the admins, for an editor whose posts need a review   | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/approve`         | Approves a submitted post, which is scheduled for its planned date       | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/request-changes` | Sends a submitted post back to its author with a comment                 | 200, 401, 403, 404, 409, 422 |
| `GET /posts/{post_id}/history`          | Tells what happened to a post: its draft, submissions and decisions      | 200, 401, 403, 404, 422      |
| `GET /accounts`                         | Lists the social accounts of the workspace, with their activity          | 200, 401, 403                |
| `GET /hashtags`                         | Lists the hashtags that the posts of the workspace use, with their uses  | 200, 401, 403, 422           |
| `GET /mentions`                         | Searches the accounts that a post may mention, by name or handle         | 200, 401, 403, 422           |
| `GET /calendar`                         | Lists the posts planned in a period, for the calendar                    | 200, 401, 403, 422           |

Every route reads the access token in `Authorization: Bearer`, as the `/me` routes do ([Authentication](authentication.md#routes)), and works on the first workspace of the user. Without a database, every route answers 503.

## Filters of the list

| Parameter | Keeps                                                                                                | Default       |
| --------- | ---------------------------------------------------------------------------------------------------- | ------------- |
| `status`  | The statuses given, repeated for several: `status=draft&status=changes_requested`                    | Every status  |
| `network` | The posts that go out on this network, by one of their accounts at least                             | Every network |
| `q`       | The posts whose title, body or a message of the thread holds this text, whatever the case (200 max.) | Every post    |
| `sort`    | `updated`: the last changed first; `scheduled`: the earliest planned date first, undated ones last   | `updated`     |

The answer is `{"items": [...]}`, without pages for now: the object leaves room for a cursor if a workspace ever holds too many posts. Each post gives its author (none once they [deleted their account](account-deletion.md)), its thread after the body, its accounts in the order of the networks of the design system: Facebook, LinkedIn, YouTube, TikTok, X, and its media in their order, each as `GET /media` gives it ([Media](media.md#routes)). The search runs `ILIKE` in Postgres, so `é` and `É` match but `e` does not find `é`; `%` and `_` match themselves.

## Calendar

`GET /calendar` lists the posts whose planned date falls in a period, whatever their status, the earliest first, then the last changed first. A draft without a date is never listed; a published post keeps the date it was planned for, the time of the request for « Publier maintenant ».

| Parameter  | Gives                                                                                                                                                 | Default       |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `from`     | Start of the period, included, with its offset: `2026-11-29T23:00:00Z`                                                                                | Required      |
| `to`       | End of the period, excluded, with its offset, 62 days after `from` at most                                                                            | Required      |
| `networks` | The networks to keep, repeated for several: `networks=facebook&networks=x`; a post going out on one of them, by one of its accounts at least, is kept | Every network |

The month view asks for its month, from midnight of its first day to midnight of the first day of the next one on the clock of the user: `2026-11-30T23:00:00Z` to `2026-12-31T23:00:00Z` for December 2026 in Paris. The week view asks for its week, from Monday midnight to the next Monday midnight: `2026-11-29T23:00:00Z` to `2026-12-06T23:00:00Z` for the week of 30 November. A moment without its offset answers 422 `timezone_aware` on `query.from` or `query.to`; an end that does not come after the start, 422 `period_order` on `query.to`; a period longer than 62 days, 422 `period_too_long` on `query.to`. The answer is that of `GET /posts`, `{"items": [...]}`.

## Code

The API, in `apps/api/src/fanal/`, and its tests, in `apps/api/tests/`:

- **Domain**: `domain/posts.py` (statuses, limits, `is_editable`, `move_refusal`), `domain/networks.py` (limits of the networks), `domain/publishing.py` (what a post needs to go out), `domain/hashtags.py` (the hashtags of a text and their ranking), `domain/mentions.py` (the search of the accounts to mention), `domain/workspaces.py` (`can_write_posts`, `can_review_posts`)
- **Use cases**: `application/posts/`: one file per action, ports in `ports.py`, refusals in `errors.py`; `application/accounts/list_accounts.py`
- **Database**: `adapters/database/repositories/posts.py`, `adapters/database/repositories/social_accounts.py`
- **HTTP**: `api/posts/` and `api/accounts/`: routes, bodies, services and problems
- **Tests**: `tests/application/posts/` and `tests/application/accounts/` on in-memory doubles; `tests/api/posts/` and `tests/api/accounts/` on the same; `tests/adapters/database/test_posts.py`, `test_social_accounts.py` and `tests/api/posts/test_database.py` on Postgres, isolation included

The web app, in `apps/web/src/`:

- **Client**: `api/hashtags.ts`: `listHashtags`, `hashtagsQueryOptions`; `api/mentions.ts`: `searchMentions`, `mentionsQueryOptions`; `api/posts.ts`: `listPosts`, `postsQueryOptions`, `draftsQueryOptions`, `deletePost`, `getPost`, `postQueryOptions`, `isMissingPostError`, `createPost`, `updatePost`, `schedulePost`, `unschedulePost`, `retryPost`, `publishPostNow`, `movePost`; `api/reviews.ts`: `submitPost`, `approvePost`, `requestPostChanges`, `cancelPostDecision`, `getPostHistory`, `postHistoryQueryOptions`, `pendingPostsQueryOptions`; `api/calendar.ts`: `listCalendar`, `calendarQueryOptions`, under the key of the posts so that a change of a post reads the calendar again; `api/accounts.ts`: `listAccounts`, `accountsQueryOptions`
- **Mocks**: `mocks/hashtags/`: the six hashtags of the Main mockup, whatever the posts of the mocks; `mocks/mentions/`: `GET /mentions` on the four accounts of the Main mockup, searched as the API does; `mocks/posts/`: the four drafts of the Drafts mockup, a scheduled post and the failed post of the PublishFailed mockup, the other posts of the Calendar mockup as the demo of the API writes them, with the `GET`, `POST`, `PATCH` and `DELETE` routes, `schedule`, `publish-now`, `unschedule` and `retry`, which publishes at once (`sending.ts`), and `GET /calendar` (`calendar.ts`); `mocks/reviews/`: `submit` for an editor whose posts go through a review, `approve`, `request-changes` and `cancel-decision` for an admin, and `GET /posts/{post_id}/history` with `can_cancel_decision`, where the posts that wait were submitted by their author; `mocks/accounts/`: the five accounts of the Main mockup
