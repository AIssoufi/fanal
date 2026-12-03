# Tests

## Where they live

| Scope                   | Tools                               | Location and naming                                    | Command         |
| ----------------------- | ----------------------------------- | ------------------------------------------------------ | --------------- |
| Web components and code | Vitest, Testing Library, jsdom, MSW | Next to the code: `App/App.test.tsx`                   | `pnpm test`     |
| Web pages accessibility | Vitest, axe-core, jsdom             | In the page test: `findAxeViolations(container)`       | `pnpm test`     |
| UI kit stories          | Vitest, axe-core, jsdom             | `packages/ui/src/test/stories.a11y.test.tsx`           | `pnpm test`     |
| API                     | pytest, FastAPI `TestClient`        | `apps/api/tests/`, mirroring `src/fanal/`: `test_*.py` | `pnpm api:test` |

The root `vitest.config.ts` runs every workspace as a Vitest project, each with its own config.

Every Storybook story is rendered and checked with axe: a new story is covered without any extra test. jsdom computes no colors, so contrast is checked in Storybook's accessibility panel.

## Coming with later tickets

| Scope                    | Tools                            | Ticket |
| ------------------------ | -------------------------------- | ------ |
| User journeys            | Playwright with axe              | T04d   |
| API with a real database | pytest with a Postgres container | T06    |

## Writing tests

- Each component ships with its test, in its own folder.
- Import `describe`, `it` and `expect` from `vitest`: globals are off.
- Query the DOM by role and accessible name, as a user would.
- Cover edge cases and bad values, not only the happy path.
- Tests assert the French interface copy word for word, as written in the mockups.
- Render a page with `renderApp({ path })`, and a component with router links with `renderWithRouter({ ui, path })`, both in `apps/web/src/test/router.tsx`.
- Check a page with axe through `findAxeViolations(container)` (`apps/web/src/test/axe.ts`), which lists the violations: expect an empty list.
- Put the browser offline or back online with `setNetwork(isOnline)` (`apps/web/src/test/network.ts`), and restore it with `vi.restoreAllMocks()`. The network state of TanStack Query follows it, and is back online after each test.
- The mocks of the API (MSW, `apps/web/src/mocks/handlers.ts`) answer every request of a test; a request that no handler answers fails the test. To play another answer, replace a handler for this test only: `server.use(http.get(apiUrl('/health'), () => new HttpResponse(null, { status: 500 })))`, with `server` from `mocks/server.ts` and `apiUrl` from `mocks/utils.ts`.
- A component or a hook that reads or changes data needs a query client: pass `{ wrapper: createQueryWrapper() }` to `render` or `renderHook` (`apps/web/src/test/query.tsx`). `renderApp` and `renderWithRouter` give one already. Its failed reads are tried again without waiting.
- Start a change (mutation) with `startChange({ queryClient, send })`: it waits while offline, like a change made on a screen, and its promise settles once the API saves or refuses it.
- Timers (toasts, automatic tries) run with `vi.useFakeTimers()` and `vi.advanceTimersByTime()` inside `act()`. To reach the server error page in `App.test.tsx`, add a page title to `brokenPages`: that placeholder page then throws. To have a page read the API instead, add its title to `readingPages`: it then reads the health of the API, which a handler can answer with an error.
- jsdom has no modal dialogs: `packages/ui/src/test/setup.ts` stands in for `showModal()` and `close()`. To test Escape, fire a cancelable `cancel` event on the dialog.
