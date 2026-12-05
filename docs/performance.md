# Performance

Lighthouse review of the sign-in page and of the dashboard, the two pages that a visit opens first (ticket T23f).

## Method

- **Build**: the production build of the web app (`pnpm build`), served by `vite preview`, calling the API started on the database of the journeys, which holds the account of the navigation journeys (Camille Roux, Maison Lumen).
- **Tool**: Lighthouse 12, run once with `pnpm dlx lighthouse@12`, not added to the project, in the Chromium of Playwright. Its mobile setting (a mid-range phone on a slow 4G network, simulated) and its desktop setting (`--preset=desktop`).
- **Dashboard**: Lighthouse drives a Chrome where the account signed in first, and keeps its cookies (`--disable-storage-reset`): the page restores the session, then reads its data from the API. Its files are then in the cache of the browser, as on a visit after the sign-in.
- The figures come from a developer's machine, not from the hosted app: they compare versions, and give no promise of the times online.

## Results

Scores out of 100 (performance, accessibility, best practices, SEO), then the first and largest contentful paints (FCP, LCP) and the cumulative layout shift (CLS).

| Page               | Before                                  | After                                    |
| ------------------ | --------------------------------------- | ---------------------------------------- |
| Sign-in, mobile    | 89, 100, 100, 82; FCP 2.7 s, LCP 3.2 s  | 92, 100, 100, 100; FCP 2.1 s, LCP 3.0 s  |
| Sign-in, desktop   | 100, 100, 100, 82; FCP 0.3 s, LCP 0.3 s | 100, 100, 100, 100; FCP 0.2 s, LCP 0.3 s |
| Dashboard, mobile  | 91, 100, 100, 82; CLS 0.201             | 100, 100, 100, 100; CLS 0.007            |
| Dashboard, desktop | 100, 100, 100, 82; CLS 0.001            | 100, 100, 100, 100; CLS 0.001            |

The total blocking time stays under 30 ms everywhere.

## Changes

- **Fonts of the first screen preloaded** (`apps/web/vite-plugins/preloadFonts.ts`): the build adds a `<link rel="preload">` to `index.html` for Inter in 400 and 600 and Space Grotesk in 600. Without it, the text of the dashboard showed first in the fallback font, then moved once Inter arrived: a layout shift of 0.2 on a phone. The text now shows in its font from the start, which also brings the first paint of the sign-in page forward.
- **Description of the page and `robots.txt`**: `index.html` describes the app (« Fanal programme vos publications sur les réseaux sociaux. Démo technique. »), and `public/robots.txt` lets crawlers in, the two points that Lighthouse missed for SEO.

## Tried and left out

- **Pages loaded on demand** (`lazyRouteComponent` on the pages of a signed-in user): the main file went from 228 kB to 83 kB compressed, but the build split into about thirty small files, all loaded by the sign-in page anyway, and the dashboard waited for its own file once the router knew the page. On the simulated slow 4G, the sign-in page fell from 89 to 83 and the first paint of the dashboard went from 1.1 s to 2.2 s. The app stays in one file: see [ADR 0008](adr/0008-un-seul-paquet-javascript.md) (French).

## What is left

- On a phone, the largest paint of the sign-in page, its title, comes at 3.0 s: the page shows once the JavaScript of the whole app, 228 kB compressed, is loaded and run. Rendering the public pages on the server, or a lighter sign-in page apart from the app, would bring it forward, at the cost of a second build.
- The error monitoring (Sentry) loads in a file of its own, 32 kB compressed, only when a DSN is set.
