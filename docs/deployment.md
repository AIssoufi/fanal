# Deployment

The API runs on Google Cloud Run in europe-west1, from a Docker image stored in Artifact Registry. The web app and Storybook will go to Cloudflare Pages. Every service stays in its free tier: see "Hébergement et coûts" in the [architecture](architecture.md) (French).

Nothing is deployed yet: the deployment workflow comes with ticket T05c, once the online accounts of [docs/setup-comptes.md](setup-comptes.md) exist. No script of `infra/` runs a cloud command without Adam's agreement.

## API image

`apps/api/Dockerfile` builds the image in two stages:

| Stage   | Content                                                                                                    |
| ------- | ---------------------------------------------------------------------------------------------------------- |
| build   | `python:3.13-slim` with uv: the locked dependencies without the dev group, then the API, compiled bytecode |
| runtime | `python:3.13-slim` with the virtual environment only: no uv, no sources, no tests                          |

- It runs as `fanal` (uid 10001), a user without a login shell nor rights on the image files.
- Uvicorn listens on the port of `PORT`, which Cloud Run sets (8080 by default), and trusts the `X-Forwarded` headers of the Cloud Run front end.
- `apps/api/.dockerignore` lets in `pyproject.toml`, `uv.lock` and `src/` only, so no `.env` file can reach the image.

On each pull request, the API job of the CI builds the image, then `infra/check-api-image.sh` starts it with another `PORT` and checks that it answers `/health`, not as root. Locally, with Docker:

```bash
docker build --tag fanal-api apps/api
infra/check-api-image.sh fanal-api
```

## Scripts

| Script                     | Who runs it                                     | Purpose                                                                                                                          |
| -------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `infra/setup-wif.sh`       | Adam, once, after reading it                    | Enable the APIs, create the Artifact Registry repository, the two service accounts, their roles and Workload Identity Federation |
| `infra/deploy-api.sh`      | The deployment workflow (T05c), or Adam by hand | Build and push the image, deploy the Cloud Run service                                                                           |
| `infra/check-api-image.sh` | The CI, or anyone with Docker                   | Start the image and check `/health`                                                                                              |

Each script takes `--help`, and `--dry-run`, which prints the commands without running them:

```bash
GCP_PROJECT_ID=fanal-demo infra/setup-wif.sh --dry-run
GCP_PROJECT_ID=fanal-demo infra/deploy-api.sh --dry-run
```

The CI checks them with ShellCheck.

### Identities and rights

| Identity            | Used by                     | Rights                                                                                     |
| ------------------- | --------------------------- | ------------------------------------------------------------------------------------------ |
| `fanal-api-runtime` | The Cloud Run service       | Read the secrets of Secret Manager                                                         |
| `fanal-deployer`    | GitHub Actions, through WIF | Deploy Cloud Run services, push to the `fanal` repository, act as `fanal-api-runtime` only |

Workload Identity Federation lets the workflows of `AIssoufi/fanal`, and of no other repository, act as `fanal-deployer`: no Google key is stored. `infra/setup-wif.sh` ends with the values of the `GCP_PROJECT_ID`, `GCP_WIF_PROVIDER` and `GCP_SERVICE_ACCOUNT` secrets of GitHub.

### Free tier limits

- Cloud Run: no instance while idle (the first request after a quiet period is slower), two at most, 1 vCPU and 512 MiB, CPU billed only while a request runs.
- Artifact Registry: its free tier holds 0.5 GB, so the repository keeps the last 5 images and deletes the older ones.

## Error tracking

Sentry receives the errors of the web app and of the API, each in its own project, once a DSN is set. Without a DSN, as on a developer's machine, in the tests and in the CI, nothing starts and nothing is sent.

| App | Variables                                                               | Set where                                                                                |
| --- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Web | `VITE_SENTRY_DSN`, `VITE_SENTRY_ENVIRONMENT` (the Vite mode when empty) | At build time: `apps/web/.env.local`, or the deployment workflow (T05c)                  |
| API | `SENTRY_DSN`, `SENTRY_ENVIRONMENT` (`development` when missing)         | `apps/api/.env`, or Cloud Run, from the `SENTRY_DSN_API` secret of Secret Manager (T05c) |

- Neither SDK sends personal data or performance traces, which keeps both projects within the free Developer plan.
- The web app loads the Sentry SDK only when a DSN is set, in its own file of about 31 kB compressed: without a DSN, the app downloads none of it.
- An error that breaks a page reaches Sentry tagged with the `reference` that the server error page shows to the user, so the support finds it from what the user reads out.
- The API files its errors under the release `fanal-api@<version>`. A DSN that Sentry rejects is logged, and the API or the app runs without Sentry rather than not at all.

## Sessions

The API signs the access tokens with `JWT_SECRET`, which Cloud Run reads from the secret of the same name in Secret Manager (T05c): every instance must share it, or a token issued by one is refused by the other. The refresh cookie needs the API on the same site as the web app, which `api.fanal.issoufi.fr` is; a pull request preview on another domain receives no cookie. See [Authentication](authentication.md).

The API encrypts the tokens of the social networks with `TOKEN_ENCRYPTION_KEY`, from the secret of the same name in Secret Manager (T05c): every instance must share it, and it must never change, or the accounts connected before need to be reconnected. See [Social accounts](accounts.md#encryption-of-the-tokens).

## E-mails

The links of the e-mails, such as a password reset link, lead to `WEB_APP_URL`, which production sets to `https://fanal.issoufi.fr` (T05c); it is `http://localhost:5173` by default. The e-mails leave through the queue of jobs ([Queue of jobs](queue.md)), which `uv run fanal dispatch` empties. For now it writes them in the logs, links included: production must not send any before Resend is plugged in (T05c), or its logs would hold the links of the users.

## Queue of jobs

Cloud Scheduler calls `POST /internal/dispatch` each minute, which runs the jobs that are due ([Queue of jobs](queue.md#route)). Its job, created with the deployments (T05c), calls as a service account of its own with an OpenID Connect token: `--oidc-service-account-email` names that account and `--oidc-token-audience` the address of the API, such as `https://api.fanal.issoufi.fr`. Cloud Run then reads the same two values in `SCHEDULER_SERVICE_ACCOUNT` and `SCHEDULER_AUDIENCE`. `INTERNAL_SECRET` stays unset in production: only Cloud Scheduler gets in.

Two more jobs of Cloud Scheduler, created with it and calling as the same service account, call `POST /internal/collect-stats` each morning ([Statistics](stats.md)) and `POST /internal/demo-reset` each night ([Demo](demo.md#nightly-reset)).

## Cross-origin requests

The web app (fanal.issoufi.fr) and the API (api.fanal.issoufi.fr) have different origins, so the browser lets the app read an answer of the API only when the API allows its origin. `CORS_ORIGINS` lists those origins, separated by commas; with none, the default, no browser app can read the API.

As it starts, the web app writes the health of the API in the browser console (`Fanal API <address>: ok`), or a warning when it cannot reach it.
