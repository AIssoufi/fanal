# Architecture decisions

One numbered file per decision. To change a decision, add a new ADR that supersedes the old one (status "superseded by ADR xxxx") rather than rewriting the old one.

- [0001 Monorepo with pnpm workspaces](0001-pnpm-monorepo.md)
- [0002 API in Python with FastAPI](0002-python-api-with-fastapi.md)
- [0003 Postgres on Neon](0003-postgres-on-neon.md)
- [0004 Queue of jobs in Postgres, woken by Cloud Scheduler](0004-postgres-job-queue.md)
- [0005 Authentication handled by the API](0005-in-house-authentication.md)
- [0006 Styles with vanilla-extract](0006-vanilla-extract-styles.md)
- [0007 Storybook 11 instead of Storybook 8](0007-storybook-11.md)
- [0008 The web app in a single JavaScript bundle](0008-single-javascript-bundle.md)
- [0009 Dispatcher woken at the time of each job, plus a safety run](0009-dispatcher-woken-at-job-time.md)
- [0010 Sign-in with Google without Authlib](0010-google-sign-in-without-authlib.md)
- [0011 @fanal/ui and @fanal/tokens published on npm by release-please](0011-npm-packages-with-release-please.md)
- [0012 An account is deleted at once, its posts stay without an author](0012-account-deletion.md)
- [0013 The repository and its npm packages under the PolyForm Strict license](0013-polyform-strict-license.md)
