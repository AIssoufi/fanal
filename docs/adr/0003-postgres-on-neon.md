# ADR 0003: Postgres on Neon

Status: accepted, 3 December 2026

## Context

The project needs a free database that does not pause for long and that allows one database per pull request.

## Decision

Postgres 16 on Neon (free plan, Frankfurt region). A Neon branch created by the CI for each pull request. A Postgres container on a developer's machine and for the tests.

## Consequences

The first call is slower after 5 minutes without activity. A limit of 1 GB and of 100 hours of compute per month, far enough for a demo. Supabase was turned down because its free plan pauses the project after a week without activity.
