# ADR 0005: Authentication handled by the API

Status: accepted, 3 December 2026

## Context

Show an authentication mastered from end to end, without depending on a paid provider.

## Decision

Argon2id passwords, an access JWT of 15 minutes kept in memory by the front end, a rotating refresh token in an httpOnly cookie, stored hashed. Roles admin, editor and viewer, and a "review required" option. Sign-in with Google as an option, later.

## Consequences

More code to write and test than with an outside service, but no cost and no limit on users. The security rules (a limit on attempts, the revocation of sessions) are up to the project.
