# Tests

## Where they live

| Scope                   | Tools                          | Location and naming                                    | Command         |
| ----------------------- | ------------------------------ | ------------------------------------------------------ | --------------- |
| Web components and code | Vitest, Testing Library, jsdom | Next to the code: `App/App.test.tsx`                   | `pnpm test`     |
| Web pages accessibility | Vitest, axe-core, jsdom        | In the page test: `findAxeViolations(container)`       | `pnpm test`     |
| UI kit stories          | Vitest, axe-core, jsdom        | `packages/ui/src/test/stories.a11y.test.tsx`           | `pnpm test`     |
| API                     | pytest, FastAPI `TestClient`   | `apps/api/tests/`, mirroring `src/fanal/`: `test_*.py` | `pnpm api:test` |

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
- Put the browser offline or back online with `setNetwork(isOnline)` (`apps/web/src/test/network.ts`), and restore it with `vi.restoreAllMocks()`.
- Timers (toasts, automatic tries) run with `vi.useFakeTimers()` and `vi.advanceTimersByTime()` inside `act()`. To reach the server error page in `App.test.tsx`, add a page title to `brokenPages`: that placeholder page then throws.
- jsdom has no modal dialogs: `packages/ui/src/test/setup.ts` stands in for `showModal()` and `close()`. To test Escape, fire a cancelable `cancel` event on the dialog.
