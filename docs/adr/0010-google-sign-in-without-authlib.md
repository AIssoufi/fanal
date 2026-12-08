# ADR 0010: Sign-in with Google without Authlib

Status: accepted, 7 December 2026. Replaces "Authlib" in the line "Google (OpenID Connect, Authlib) as an option" of `docs/architecture.md`.

## Context

The architecture planned Authlib for the sign-in with Google (T25). Yet the API already checks OpenID Connect tokens signed by Google: those of Cloud Scheduler, with PyJWT and the public keys of Google, kept for an hour (`GoogleSigningKeys`, T05c). The connection of social accounts (T17a) also does its OAuth 2.0 with PKCE without a library. Authlib 1.9 would add joserfc, a second JWT library, and expects a server-side session to keep the state of the sign-in.

## Decision

- The sign-in with Google is written with PyJWT and httpx, already there: the address of Google, the exchange of the code with its PKCE verifier, then the check of the ID token, which reuses the keys of Google of Cloud Scheduler (`adapters/security/google_keys.py`) and also checks the audience, the `nonce` and `azp`.
- The state, the `nonce` and the verifier travel in a signed cookie of ten minutes, limited to `/auth/google`, and not in the database: only the browser that started the sign-in can finish it.
- Decision of Adam of 7 December 2026.

## Consequences

No new dependency. About sixty lines to maintain, tested against a test Google: RSA keys drawn by the tests, an exchange endpoint mocked with httpx. The addresses of Google are constants, without reading the discovery document. If Google changes its exchange endpoint or the format of its tokens, the adapter `adapters/oauth/google.py` is the only file to review.
