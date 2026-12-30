# Conventions

## Git

- One ticket, a GitHub issue of the repository, per branch, in its own Worktrunk worktree, on a branch named after its key: `issue-135`. Older branches (`t01-monorepo-tooling`) come from the backlog file the issues replaced.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org), in short English: `feat(web): add login screen`.
- One pull request per ticket, linking the ticket and listing its checked criteria.
- The pull request is titled after its ticket, not as a conventional commit: `T02 Continuous integration and releases`.
- Merge with a merge commit, once the CI passes: `gh pr merge <number> --merge`. See [CI and releases](ci.md#merging).

## Language

- Code, comments, commits, pull requests and the docs, the architecture and its ADRs included, are in English.
- The interface is in French, copied word for word from the designer's mockups, which are kept outside the repository, with no emoji. A doc that quotes an interface text keeps it in French: "Essayer la démo".
- Only the design material stays in French: the [design system](design-system/README.md) and the deviations, the GitHub issues labelled `deviation` and their [guide](deviations/README.md). So do the tickets and the instructions of the coding agent: `AGENTS.md`, which `CLAUDE.md` imports, and `docs/agents/`.

## Code quality

| Language   | Formatting                           | Checks                                                  |
| ---------- | ------------------------------------ | ------------------------------------------------------- |
| TypeScript | Prettier: 100 columns, single quotes | ESLint strict type-checked rules, `tsc` strict          |
| Python     | Ruff format: 100 columns             | Ruff (security and FastAPI rules included), mypy strict |

No check is disabled to make the build pass.

## Front end

- Code grouped by feature in `apps/web/src/features/<name>/`; generic components in `@fanal/ui`; components of the whole app, such as the layouts, in `apps/web/src/components/`.
- Tablet (768 px) and desktop (1200 px) layouts use the media queries of `apps/web/src/styles/media.ts`.
- On a phone, under 768 px, buttons with a text, fields, select menus and menu rows are `control-xl` high (48 px) and the text typed in a field is `field-touch` (16 px); icon buttons, the action of a toast and text links stay at `control-lg` (44 px). The kit does it for `Button` and `fieldControlClass`; a control of the app drawn as one of them takes `PHONE_MEDIA` from `@fanal/ui/styles` ("Règles de conception" of `docs/design-system/README.md`).
- A text cut on several lines ends with an ellipsis: spread `lineClamp(lines)` of `@fanal/ui/styles` in its style.
- A design choice made while coding, absent from the mockups or contrary to them, becomes a deviation when it is made: a GitHub issue labelled `deviation`, a sub-issue of its ticket, that the designer settles on GitHub ([guide](deviations/README.md)). The `design-deviations` skill of the agent (`.claude/skills/design-deviations/SKILL.md`) says what counts and what the issue holds.
- The `TICKETS.md` of a design package is never copied into the repository: each of its tickets becomes an issue directly.
- The "Règles de conception" of `docs/design-system/README.md` prime over an older mockup.
- One folder per component, holding the component, its test and its styles.
- Styles in `.css.ts` files with vanilla-extract, using design tokens only, never raw values ([ADR 0006](adr/0006-vanilla-extract-styles.md)).
- `pnpm lint` refuses a literal color in the `.css.ts` files of `apps/web` and `packages/ui`: hexadecimal, `rgb()`, `hsl()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()` or `color()`, alone or inside a border, a shadow or a gradient. Take a token of `vars.color`; `transparent`, `currentColor`, `inherit` and a `color-mix()` of tokens are allowed.
- A value of a mockup with no token takes the nearest token (18 px becomes `space[4]`). Only border widths and the focus ring are named constants, in `packages/ui/src/styles/constants.ts`. A value with no token category at all, such as a dialog width or the opacity of its backdrop, is a named constant in the folder of its component.
- Variants are vanilla-extract recipes. A link that looks like a button takes the class of `buttonRecipe`; `NavItem` takes every anchor prop and its ref, so a router can wrap it.
- API calls only through the client generated from the OpenAPI schema.
- Accessibility: 44 px touch targets, 4.5:1 contrast, visible focus, labels on every field and icon button.

## Back end

- Layered architecture: see [Project structure](project-structure.md).
- Errors in the problem details format (RFC 9457).
- UUID primary keys, dates stored in UTC.
- Every business table has a `workspace_id`, and every repository filters on it.
- Every route documents its summary, description, examples and errors in Swagger.
- One Alembic migration per schema change; a merged migration is never edited.
