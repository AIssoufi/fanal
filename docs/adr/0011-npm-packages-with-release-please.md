# ADR 0011: @fanal/ui and @fanal/tokens published on npm by release-please

Status: accepted, 7 December 2026. Replaces "with Changesets" in the line "Public release on npm possible at the end of the project, with Changesets" of `docs/architecture.md`, and "packages marked private" in its section on the organization of the code. License superseded by ADR 0013: PolyForm Strict instead of PolyForm Noncommercial.

## Context

T26 publishes the component kit on npm. The architecture planned Changesets, but since T02 release-please already versions the four parts (web, ui, tokens, api) from the conventional commits: it writes their changelogs and creates their GitHub releases. The two tools together would fight over the version of `@fanal/ui`.

`@fanal/ui` depends on `@fanal/tokens`, and both exported their TypeScript and vanilla-extract sources, which an app outside the repository cannot compile without the vanilla-extract plugin. The repository, public, had no license: a package published without a license stays "all rights reserved".

## Decision

- release-please stays the only versioning tool. A release of `ui` or `tokens` will publish the package on npm from the CI (T26b). No Changesets.
- `@fanal/tokens` and `@fanal/ui` are both published, under the `@fanal` scope. `@fanal/ui` depends on the published version of `@fanal/tokens`.
- Each package has a library build (Vite, `vite.package.config.ts`): JavaScript, compiled CSS and type declarations in `dist/`. In the repository, the entry points stay the sources, which the web app and Storybook compile; `publishConfig.exports` replaces them with those of `dist/` when the package is packed.
- The build of `@fanal/ui` reads that of `@fanal/tokens`, not its sources: compiled twice, the theme contract would get other names of CSS variables in each package.
- PolyForm Noncommercial 1.0.0 license for the whole repository (`LICENSE`): free noncommercial use (personal projects, study, research, noncommercial organizations); a commercial use needs the agreement of Adam.
- Decisions of Adam of 7 December 2026, after the licenses were explained to him: he does not want just anyone to be able to copy or resell his work.

## Consequences

- `pnpm packages:check`, run by the "Packages" job of the CI, packs both packages, checks their content, then installs them with npm in an app outside the monorepo, which checks its types against their declarations and builds with Vite. It fails if the CSS reads a variable that the theme does not declare.
- Apps import the styles themselves (`@fanal/tokens/theme.css`, `@fanal/ui/components.css`, `@fanal/ui/global.css`): the library build of Vite does not tie the CSS to the JavaScript.
- The type declarations need the `bundler` resolution of TypeScript: their relative imports have no extension, like the sources.
- The license is not open source in the sense of the OSI: a company cannot use the packages without the agreement of Adam. The Inter and Space Grotesk fonts keep their own license, the SIL Open Font License, through Fontsource.
- Nothing is published before T26b, which needs an npm account, the `fanal` organization and the trusted publishing of npm for the release workflow.
