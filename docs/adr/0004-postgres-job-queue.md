# ADR 0004: Queue of jobs in Postgres, woken by Cloud Scheduler

Status: accepted, 3 December 2026. Pace superseded by ADR 0009: the dispatcher is woken at the time of each job.

## Context

Posts must go out at their scheduled time, with retries, without an extra service or a server that runs all the time.

## Decision

A `jobs` table in Postgres, whose jobs are taken with `SELECT … FOR UPDATE SKIP LOCKED`. Cloud Scheduler calls `POST /internal/dispatch` every minute with an OIDC token. Retries after 1, 5 then 15 minutes, failure after 5 attempts. An idempotency key per target.

## Consequences

Precise to the minute, which is enough here. Cloud Scheduler delivers at least once: idempotency is required. No Redis nor broker to pay for or to watch.
