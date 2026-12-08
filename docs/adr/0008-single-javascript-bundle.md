# ADR 0008: The web app in a single JavaScript bundle

Status: accepted, 5 December 2026

## Context

The build of the web app makes a JavaScript bundle of 735 kB, 228 kB compressed, which the sign-in page loads in full. Loading each page on demand (`lazyRouteComponent` of TanStack Router) is the usual way to make it lighter. The performance review of T23f measured it with Lighthouse, on mobile (simulated slow 4G) and on desktop (`docs/performance.md`).

## Decision

The pages stay in the main bundle, without a split by route. Only the modules that a configuration leaves out load apart: the mocks of the API in development, and the SDK of Sentry when a DSN is set. The fonts of the first screen are preloaded from `index.html`.

## Consequences

The split brought the main bundle from 228 to 83 kB compressed, but in about thirty small files, nearly all requested from the sign-in page on, and the dashboard waited for its own file once the route was known: on mobile, the sign-in page fell from 89 to 83 and the first paint of the dashboard went from 1.1 to 2.2 s. Without the split, with the fonts preloaded, the sign-in page scores 92 and the dashboard 100.

Each new screen makes the first visit heavier. To review if the bundle grows markedly, or with a server rendering of the public pages: measure again before changing, as `docs/performance.md` describes.
