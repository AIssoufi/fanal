# Queue of jobs

The work that waits for its time, publishing a scheduled post on each of its accounts or sending an e-mail, goes through a queue of jobs in Postgres, the `jobs` table. A dispatcher runs the jobs whose time has come: `uv run fanal dispatch` for now, each minute through `POST /internal/dispatch` and Cloud Scheduler in production (T13b).

## Jobs

| Kind             | Added by                                                                                | Runs                                                     |
| ---------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `publish_target` | `POST /posts/{id}/schedule` and `/publish-now`, one per account, due at the post's date | Publishes the post on one account, through its connector |
| `send_email`     | A password reset request ([Authentication](authentication.md#password-reset))           | Sends the e-mail                                         |

A `publish_target` job names its post and its account (`{"post_id": …, "account_id": …}`) and belongs to the workspace of the post, so that it leaves with the workspace. The demo seed queues the targets of its scheduled posts the same way ([Database](database.md#demo-data)).

## Dispatcher

Each run takes 20 due jobs at most, the oldest first, one at a time: `SELECT … FOR UPDATE SKIP LOCKED` locks the job, so that two dispatchers that overlap never run the same one, and each job is committed as soon as it is settled. The code lives in `apps/api/src/fanal/application/jobs/dispatch.py`.

A job that fails is tried again after 1, 5, then 15 minutes, and fails for good after its 5th try (`fanal/domain/jobs.py`); it keeps the reason of its last failure in `last_error`. A job whose payload cannot be read fails at once.

## Publishing a target

The dispatcher locks the post, then the target, so that the jobs of the targets of one post run one after the other.

- **Idempotency**: only a pending target of a post still scheduled is sent. A published target is never sent again, and a post deleted or sent back to the drafts is skipped. The id of the target is the idempotency key that the connector receives: a network that already took it answers the same post.
- **Success**: the target becomes `published`, with its id on the network (`external_id`) and `published_at`.
- **Failure**: the target stays `pending` with the answer of the network in `last_error`, until the job fails for good; it then becomes `failed`. An error of Fanal itself keeps no answer.
- **Post**: once every target is settled, the post becomes `published`, or `failed` when one target failed, as the PublishFailed mockup shows it.

## Simulator

Until the real connectors (T17), the Simulator publishes on every network without calling any (`fanal/adapters/publishers/simulator.py`). Its posts get an id `sim-<network>-<16 hex digits>`, derived from the idempotency key. Two settings of the API change how it behaves:

| Variable                 | Does                                                           | Default |
| ------------------------ | -------------------------------------------------------------- | ------- |
| `SIMULATOR_LATENCY_MS`   | Time it takes per target, in milliseconds, up to 60 000        | 0       |
| `SIMULATOR_FAILURE_RATE` | Share of the tries it refuses, from 0 to 1, to see the retries | 0       |

A refused try keeps the answer « Refus simulé : le réseau n’a pas accepté la publication. Fanal réessaie. », which the failure screen will show (T13c).

## Locally

```
cd apps/api && uv run fanal dispatch
```

It runs the jobs that are due in the database of `DATABASE_URL`, prints `Ran 3 jobs: 2 done, 0 skipped, 1 to try again, 0 failed.`, and exits with 1 when a job failed for good. Run it again after a minute to see a refused target tried again. The e-mails are written in the logs until Resend is plugged in (T05c).

## Still to come

- T13b: `POST /internal/dispatch`, called each minute by Cloud Scheduler, and the daily repetition.
- T13c: « Annuler la programmation », the failure screen with « Réessayer tel quel », and the e-mail to the author of a failed post.
