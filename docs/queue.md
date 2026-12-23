# Queue of jobs

The work that waits for its time, publishing a scheduled post on each of its accounts or sending an e-mail, goes through a queue of jobs in Postgres, the `jobs` table. A dispatcher runs the jobs whose time has come: Cloud Scheduler calls `POST /internal/dispatch` every hour in production, as a safety net, while Cloud Tasks wakes it at the time of each job ([ADR 0009](adr/0009-dispatcher-woken-at-job-time.md)), and a developer runs `uv run fanal dispatch` or calls the route with a shared secret.

## Jobs

| Kind                 | Added by                                                                                                                                                                                                                                                       | Runs                                                     |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `publish_target`     | `POST /posts/{id}/schedule`, `/publish-now` and `/approve`, one per account, due at the post's date; `/retry`, one per failed account, due at once                                                                                                             | Publishes the post on one account, through its connector |
| `send_email`         | A password reset request ([Authentication](authentication.md#password-reset)), an invitation, an access request or a changed role ([Team](team.md)), a post that fails ([Failed posts](#failed-posts)), or the decision of a review ([Posts](post-reviews.md)) | Sends the e-mail                                         |
| `delete_media_files` | The deletion of an account whose workspace has nobody else ([Account deletion](account-deletion.md))                                                                                                                                                           | Deletes files of media from the storage                  |

A `publish_target` job names its post and its account (`{"post_id": …, "account_id": …}`) and belongs to the workspace of the post, so that it leaves with the workspace. The demo seed queues the targets of its scheduled posts the same way ([Database](database.md#demo-data)).

## Dispatcher

Each run takes 20 due jobs at most, the oldest first, one at a time: `SELECT … FOR UPDATE SKIP LOCKED` locks the job, so that two dispatchers that overlap never run the same one, and each job is committed as soon as it is settled. The code lives in `apps/api/src/fanal/application/jobs/dispatch.py`.

A job that fails is tried again after 1, 5, then 15 minutes, and fails for good after its 5th try (`fanal/domain/jobs.py`); it keeps the reason of its last failure in `last_error`. A job whose payload cannot be read fails at once.

## Publishing a target

The dispatcher locks the post, then the target, so that the jobs of the targets of one post run one after the other.

- **Idempotency**: only a pending target of a post still scheduled is sent. A published target is never sent again, and a post deleted or sent back to the drafts is skipped. The id of the target is the idempotency key that the connector receives: a network that already took it answers the same post.
- **Text**: the connector receives the text of the post signed by the account of the target, with its settings at that time ([Posts](post-rules.md)), and the next messages of its thread unsigned.
- **Success**: the target becomes `published`, with its id on the network (`external_id`) and `published_at`.
- **Failure**: the target stays `pending` with the answer of the network in `last_error`, until the job fails for good; it then becomes `failed`. An error of Fanal itself keeps no answer.
- **Tries**: the target counts each try in `attempts`, with the start of the first and of the last (`first_attempt_at`, `last_attempt_at`), which the failure screen shows: « 5 tentatives entre 10 h 00 et 10 h 36 ». A try starts when the dispatcher takes its job, before the call to the network.
- **Post**: once every target is settled, the post becomes `published`, or `failed` when one target failed, as the PublishFailed mockup shows it.

## Moving a post

`POST /posts/{id}/move` changes the date of a post ([Posts](post-rules.md)). For a scheduled post, the same transaction gives the new date to the queued `publish_target` jobs of all its accounts (`SqlJobs.reschedule_queued`): the jobs keep their rows, so none stays at the former date and the post goes out once. The dispatcher gets a wake-up at the new date; the one of the former date finds nothing to run.

A move and a dispatcher never both win:

- **The dispatcher holds the post**: the move waits for it, then finds the post published, or its sending started, and answers 409 `post-already-sent`.
- **The dispatcher holds a job, not yet its post**: the move does not wait, since both could then lock forever (`SKIP LOCKED`). It answers the same 409 and changes nothing: that job would otherwise publish the moved post at once.
- **The move holds the jobs**: the dispatcher skips them, and finds them at their new date later.

A post counts as being sent from its planned date on, or once a try started on one of its accounts.

## Failed posts

- **E-mail**: the transaction that fails a post queues a `send_email` job for its author, due at once, so the author gets one e-mail per failure (`application/publishing/failure_notice.py`). It names the post by its title, or else by the first 50 characters of its text, cut between two words, and the networks that refused it, then links to the page of the post, `<WEB_APP_URL>/publier/<id>`, where the failure screen shows the answer of each network (T13f). An author who deleted their account gets none. The text is in `application/emails/messages.py` ([E-mails](emails.md)); Resend delivers it in production, and the logs hold it on a developer's machine.
- **Sending again**: `POST /posts/{id}/retry` makes the failed targets pending again, keeping the answer of their network until they are published, and queues one job per target, due at once, for 5 new tries, which the targets count from 0. The published targets are never sent again ([Posts](post-rules.md)).
- **Back to the drafts**: `POST /posts/{id}/unschedule`, on a scheduled or a failed post, removes its queued `publish_target` jobs, and the targets not yet published count their tries from 0 again. A job that a dispatcher holds is skipped rather than waited for (`SKIP LOCKED`): the dispatcher locks the job before the post, and the route holds the post, so waiting could lock both. That job then finds a draft and skips it.

## Daily posts

A post whose `repeat_rule` is `daily` comes back each day at the same time, as the Main mockup says it: « puis chaque jour à la même heure » (`application/publishing/repeat_post.py`).

- **When**: once the post is published, in the transaction that publishes it, which happens once: two dispatchers never repeat it twice. A post that failed does not come back until it goes out.
- **What**: a new scheduled post, with the title, the text, the thread, the media, the author and the repetition of the first one, a pending target per account, and its `publish_target` jobs. The published post stays as it was, and the new one carries the repetition on. A scheduled post cannot be deleted, and only its date changes, through `POST /posts/{id}/move`, which moves the rest of the series with it. The series stops once `POST /posts/{id}/unschedule` (« Annuler la programmation ») sends the next post back to the drafts, where its repetition can be cleared or the draft deleted.
- **Date**: the same time of the day in the time zone of the author, or in the one they had when they deleted their account (`posts.time_zone`), which stays across the changes of daylight saving time: 10 a.m. in Paris stays 10 a.m. in summer. It falls on the first day still to come, so a post published days late skips the days gone rather than piling them up.
- **Review**: the next post goes out without a new review, since its content is the one approved.

## Deleting files

A `delete_media_files` job holds the keys of 50 files at most (`{"keys": [...]}`) and belongs to no workspace, since the one of the files is gone. The dispatcher deletes them from the storage (`application/media/delete_media_files_job.py`); a file already gone counts as deleted. A failure tries the whole job again, as for any other; once it failed for good, it keeps its keys, so that the files can still be found. No route queues it again; once its cause is gone, this does: `UPDATE jobs SET status = 'queued', attempts = 0, run_at = now() WHERE kind = 'delete_media_files' AND status = 'failed'`. Each deletion is queued twice, at once and an hour later, for a file whose sending was under way.

## Simulator

The Simulator, the only connector, publishes on every network without calling any (`fanal/adapters/publishers/simulator.py`). Its posts get an id `sim-<network>-<16 hex digits>`, derived from the idempotency key. Two settings of the API change how it behaves:

| Variable                 | Does                                                           | Default |
| ------------------------ | -------------------------------------------------------------- | ------- |
| `SIMULATOR_LATENCY_MS`   | Time it takes per target, in milliseconds, up to 60 000        | 0       |
| `SIMULATOR_FAILURE_RATE` | Share of the tries it refuses, from 0 to 1, to see the retries | 0       |

A refused try keeps the answer « Refus simulé : le réseau n’a pas accepté la publication. Fanal réessaie. » while the job tries again. After the last try, the answer loses « Fanal réessaie. », which would no longer be true, and the failure screen shows « Refus simulé : le réseau n’a pas accepté la publication. ». A connector gives that second answer with `PublishError(answer, answer_while_retrying=…)`.

## Route

`POST /internal/dispatch` runs one pass of the dispatcher and answers what it did: `{"done": 2, "skipped": 0, "retried": 1, "failed": 0}`. A job that failed for good still answers 200: the run went well, and calling again would not help. Like every `/internal` route, it stays out of the OpenAPI document, and it lets in two callers only, each with a token in `Authorization: Bearer` (`fanal/adapters/security/internal_callers.py`):

| Caller          | Token                                                                                                                       | Settings                                                       |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Cloud Scheduler | An OpenID Connect token that Google signs for its service account, for the audience its job gives (`--oidc-token-audience`) | `SCHEDULER_AUDIENCE` and `SCHEDULER_SERVICE_ACCOUNT`, together |
| A developer     | The shared secret, of 32 characters or more                                                                                 | `INTERNAL_SECRET`, unset in production                         |

- **Token of Cloud Scheduler**: signed in RS256 by a public key of Google (fetched from `https://www.googleapis.com/oauth2/v3/certs` and kept an hour), issued by `accounts.google.com`, for the audience, not expired at the clock of the API, and naming the service account with a verified e-mail. Any Google account can get a token for any audience, so the service account is what tells Cloud Scheduler apart: the API refuses to start with one of the two settings without the other.
- **Answers**: 401 `invalid-internal-token` with `WWW-Authenticate: Bearer` for any other caller, before any access to the database; 503 `scheduler-keys-unavailable` when the keys of Google cannot be fetched, which the next minute tries again. With neither setting, nobody gets in.
- **Production**: the tasks of Cloud Tasks call it at the time of each job, and the job `fanal-dispatch` of Cloud Scheduler each hour, both with the token of Cloud Scheduler, which the settings of Cloud Run check ([Deployment](deployment.md#queue-of-jobs)).

## Wake-ups

In production, the dispatcher runs at the time of each job, rather than at a fixed pace that would keep Neon awake ([ADR 0009](adr/0009-dispatcher-woken-at-job-time.md)):

1. `SqlJobs` notes in the database session the time of each job it adds or queues again, and so does the seed of the demo (`fanal/adapters/database/due_times.py`). A commit keeps those times; a rollback forgets them, since their jobs are gone.
2. Once the route returns, and before its answer leaves, the session of the request hands the kept times to the alarm of the dispatcher, the `DispatchAlarm` port: Cloud Run gives a request its CPU only until its answer.
3. The alarm of production, `CloudTasksAlarm` (`fanal/adapters/alarm/cloud_tasks.py`), adds one task per minute to the queue of `CLOUD_TASKS_QUEUE`, at the first whole minute at or after the time of the job and at least 5 seconds ahead, so that the task always finds the committed job. Each task is named after its minute (`dispatch-20261206T1430Z`): Cloud Tasks refuses a second one with 409, which the alarm ignores, so the jobs of a minute share one call. The task calls `DISPATCH_URL` with an OpenID Connect token of `SCHEDULER_SERVICE_ACCOUNT` for `SCHEDULER_AUDIENCE`, the token that the route already lets in. The API gets its own access token from the metadata server of Cloud Run, and keeps it until a minute before it expires.
4. Each run of the dispatcher, whoever calls it, sets again the wake-ups of the queued jobs due within 70 minutes, of the kinds it runs: those left over by a run at its limit of 20 get the next minute, and a job queued more than 30 days ahead, beyond the reach of Cloud Tasks, gets its wake-up from a run in the hour before its time.

A wake-up that cannot be set never fails the request: it is logged as an error, which Sentry reports, and the hourly pass of Cloud Scheduler takes its job. Without `CLOUD_TASKS_QUEUE`, as on a developer's machine and in the CI, the alarm wakes nothing (`SilentAlarm`): run the dispatcher by hand.

## Locally

```
cd apps/api && uv run fanal dispatch
```

It runs the jobs that are due in the database of `DATABASE_URL`, prints `Ran 3 jobs: 2 done, 0 skipped, 1 to try again, 0 failed.`, and exits with 1 when a job failed for good. Run it again after a minute to see a refused target tried again. Without `RESEND_API_KEY`, the e-mails are written in the logs.

To try the route as Cloud Scheduler calls it, set `INTERNAL_SECRET` in `apps/api/.env` (`openssl rand -hex 32`), start `pnpm api:dev`, then:

```
curl -X POST -H "Authorization: Bearer <INTERNAL_SECRET>" http://localhost:8000/internal/dispatch
```
