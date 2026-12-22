# Online accounts to set up (for Adam to do)

The agent creates no account and runs no cloud command without agreement. This list is to do by hand, ideally before the first deployment. Running Fanal on a developer's machine needs no online account.

Target cost: €0 a month. Keep a budget alert wherever possible.

## Before launching the agent

1. **Claude Code** installed and signed in (`claude` in a terminal).
2. **Local tools**: Git, Node 26 (through nvm or fnm), pnpm 9 (installed with npm, see [Getting started](getting-started.md#install)), Python 3.13 and uv, Docker Desktop.
3. **GitHub CLI** signed in: `gh auth login`.
4. An empty `fanal` folder, in which you extract this kit (CLAUDE.md must be at the root).

## Before the CI

5. **GitHub**: create the private `fanal` repository (or let the agent do it with `gh repo create fanal --private --source . --push` when it offers to).
6. Turn on the protection of the `main` branch: pull request required, green CI required.

## Before the deployment

7. **Google Cloud**
   - Create a `fanal-demo` project and attach a billing account to it (required even for the free tier).
   - Create a budget alert at €1, with an e-mail.
   - Turn on the Cloud Run, Artifact Registry, Cloud Scheduler, Secret Manager and IAM Credentials APIs.
   - Region: europe-west1.
   - Workload Identity Federation for GitHub: the agent writes the `infra/setup-wif.sh` script, you review it, then run it yourself.
8. **Neon**
   - A free account, a `fanal` project, Frankfurt region (aws-eu-central-1), Postgres 16.
   - Get the connection URL of the `main` branch, and a Neon API key for the branches of the pull requests.
9. **Cloudflare**
   - The issoufi.fr domain is already on Cloudflare (DNS): add the `fanal-web` and `fanal-storybook` Pages projects.
   - Subdomains: fanal, storybook, api (CNAME to Cloud Run through a mapped domain).
   - R2: create the `fanal-media` bucket, an API key limited to this bucket, and a CORS rule for fanal.issoufi.fr.
   - R2, `fanal-media` bucket, Settings, Custom Domains: connect `media.fanal.issoufi.fr`, the public address where browsers read the media.
   - Create a Cloudflare API token limited to Pages, for the CI.
10. **Resend**: a free account, the `mail.issoufi.fr` sending domain with the DNS records it gives (SPF, DKIM), an API key.
11. **Sentry**: the Developer plan, two projects (`fanal-web` React, `fanal-api` FastAPI), get their DSNs.

## Secrets to store

In GitHub (Settings, Secrets and variables, Actions):

| Name                                                  | Origin                                                                                                                      |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| GCP_PROJECT_ID, GCP_WIF_PROVIDER, GCP_SERVICE_ACCOUNT | Google Cloud                                                                                                                |
| NEON_API_KEY, NEON_PROJECT_ID                         | Neon                                                                                                                        |
| CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID           | Cloudflare                                                                                                                  |
| SENTRY_AUTH_TOKEN                                     | Sentry (upload of the source maps)                                                                                          |
| DEMO_RESET_HEARTBEAT_URL                              | Better Stack, address of the heartbeat of the reset of the demo                                                             |
| RELEASE_PLEASE_TOKEN                                  | GitHub: a fine-grained token limited to the `fanal` repository, with Contents and Pull requests in write (see `docs/ci.md`) |

No npm secret: the release workflow publishes through the trusted publishing of npm (OIDC). `NPM_TOKEN` held the « stage only » token of step 13 for the first versions alone, and was deleted on 16 December 2026.

Still in GitHub, as variables (same screen, Variables tab): a DSN is no secret, since the one of the front end is written in its JavaScript (decision of 6 December 2026, see `docs/deployment.md`).

| Name             | Origin                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------- |
| SENTRY_DSN_WEB   | Sentry, DSN of the `fanal-web` project                                                 |
| SENTRY_DSN_API   | Sentry, DSN of the `fanal-api` project                                                 |
| R2_ACCESS_KEY_ID | Cloudflare R2, key of the API token limited to the bucket (useless without its secret) |
| GOOGLE_CLIENT_ID | Google Cloud, id of the OAuth client (step 12)                                         |

In Google Secret Manager (read by Cloud Run):

| Name                 | Content                                                                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| DATABASE_URL         | Neon URL of the main branch                                                                                                              |
| JWT_SECRET           | 64 random characters (`openssl rand -hex 32`)                                                                                            |
| TOKEN_ENCRYPTION_KEY | a Fernet key (`cd apps/api && uv run fanal token-key`); never change it afterwards, or the connected accounts have to be connected again |
| R2_SECRET_ACCESS_KEY | Cloudflare R2, secret of the API token                                                                                                   |
| GOOGLE_CLIENT_SECRET | Google Cloud, secret of the OAuth client (step 12)                                                                                       |
| RESEND_API_KEY       | Resend                                                                                                                                   |

The free tier of Secret Manager counts 6 secret versions per billing account: these six secrets fill it. The DSN of the API, the key of R2 and the id of the Google client are GitHub variables (above): `R2_ACCESS_KEY_ID` moved there on 7 December 2026 to make room for `GOOGLE_CLIENT_SECRET`. The address of R2 (`R2_ENDPOINT`), which is no secret either, is built by `infra/deploy-api.sh` from the `CLOUDFLARE_ACCOUNT_ID` GitHub secret.

## Later (optional)

12. **Google OAuth**: a consent screen and a "Web application" OAuth client in the `fanal-demo` project, with the redirect URIs `https://api.fanal.issoufi.fr/auth/google/callback` and `http://localhost:8000/auth/google/callback`; steps in `docs/deployment.md` ("Sign-in with Google").
13. **npm** (#136): a free account on npmjs.com with two-factor authentication, then a `fanal` organization (free plan, public packages, no member invited) for the `@fanal` scope. Both created on 16 December 2026. The release workflow publishes only through the trusted publishing of npm (OIDC), with no secret, once each package trusts it (`npm trust github`). Since npm only trusts a workflow for a package that exists, the first version of each package (0.2.0) was staged with a temporary granular token, `fanal-first-stage`, that could only stage (« Read and write (stage only) » on `@fanal`, 7 days, no bypass of the 2FA). Stored as the `NPM_TOKEN` secret, it served that once, then was revoked and the secret deleted on 16 December 2026 (#196). Steps in `docs/ci.md` ("First publication").
14. **Better Stack** (#262): the free plan, two monitors and a heartbeat with alerts by e-mail only, as `docs/deployment.md` describes them ("Monitoring"). Created on 22 December 2026.
