# ADR 0009: Dispatcher woken at the time of each job, plus a safety run

Status: accepted, 6 December 2026. Supersedes the pace of ADR 0004 ("every minute").

## Context

ADR 0004 has Cloud Scheduler call `POST /internal/dispatch` every minute. Each run queries the database, and Neon suspends its compute only after 5 minutes without activity, a fixed delay on the free plan: the database would stay awake all the time, 720 hours a month, 180 CU-hours at the smallest compute size (0.25 CU). The free plan of Neon gives 100 per project and per month: the database would be cut off around the 17th of each month.

## Decision

- The dispatcher is no longer woken at a fixed interval, but at the time of each job: when a job enters the queue, the API asks Cloud Tasks for a call of `POST /internal/dispatch` at its time, with the OIDC token of the service account of Cloud Scheduler. A single Cloud Tasks task per due minute, named after that minute, so that duplicates are dropped. Ticket T05d.
- The Cloud Scheduler job of the dispatcher stays, as a safety run: every 15 minutes in T05c, while waiting for T05d, then every hour.
- The queue stays in Postgres (ADR 0004): Cloud Tasks only wakes the dispatcher, and carries nothing of the jobs.

## Consequences

Until T05d, a scheduled post or an e-mail may wait up to 15 minutes; the database stays awake about a third of the time, 60 CU-hours a month. After T05d, posts go out to the minute again, and the database wakes only for the jobs, the visits and the hourly run, about 15 CU-hours a month.

Cloud Tasks is free up to a million operations per month and per billing account. The service account of the API must be able to create tasks (`roles/cloudtasks.enqueuer`) and to act as the account of Cloud Scheduler to sign their tokens. If the call to Cloud Tasks fails, the job stays in the queue: the safety run takes it.
