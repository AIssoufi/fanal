# Deployment

Each push to `main` deploys Fanal once its CI passed, and each pull request gets a preview. Every service stays in its free tier: see the [hosting and costs](architecture.md#hosting-and-costs) of the architecture. No script of `infra/` runs a cloud command without Adam's agreement.

| Part      | Where                                                    | Address                        |
| --------- | -------------------------------------------------------- | ------------------------------ |
| Web app   | Cloudflare Pages, project `fanal-web`                    | https://fanal.issoufi.fr       |
| Storybook | Cloudflare Pages, project `fanal-storybook`              | https://storybook.issoufi.fr   |
| API       | Google Cloud Run, service `fanal-api`, europe-west1      | https://api.fanal.issoufi.fr   |
| Database  | Neon, project `fanal`, branch `main`, Frankfurt          |                                |
| Media     | Cloudflare R2, bucket `fanal-media`                      | https://media.fanal.issoufi.fr |
| Scheduled | Google Cloud Scheduler, three jobs, europe-west1         |                                |
| Wake-ups  | Google Cloud Tasks, queue `fanal-dispatch`, europe-west1 |                                |
| E-mails   | Resend, from the domain `mail.issoufi.fr`                |                                |
| Errors    | Sentry, projects `fanal-web` and `fanal-api`             |                                |

## Workflows

| Workflow                            | Runs                                                         | Does                                                                                                                                                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.github/workflows/deploy.yml`      | Once the CI of a push to `main` passed, or by hand on `main` | API job: migrations on Neon, then `infra/deploy-api.sh`, which ends on `/health`. Pages job: builds the web app and Storybook, then `infra/deploy-pages.sh` for each                                                                    |
| `.github/workflows/preview.yml`     | On each pull request of the repository                       | Builds the web app in the `mocks` mode and Storybook, deploys both as previews of Pages, and writes their addresses in a comment of the pull request                                                                                    |
| `.github/workflows/neon-branch.yml` | On each pull request of the repository, and when it closes   | `infra/neon-branch.sh` copies `main` into the branch `pr-<number>` of Neon, then the migrations of the pull request run on it; the branch is deleted when the pull request closes ([Database](database.md#branch-of-each-pull-request)) |

- **Order**: the deployment starts from a green CI of `main` only, at the commit that CI tested. A push to `main` cancels the CI of the one before, so an older commit never deploys after a newer one. Deployments run one at a time and are never stopped halfway.
- **Migrations**: they run from the runner, before the new API, with the address of the database that the workflow reads from Secret Manager and masks in its logs. Each migration must keep the running API working, since the previous version serves the requests until the new one is up.
- **Google Cloud**: the workflow acts as `fanal-deployer` through Workload Identity Federation: no Google key is stored ([Identities and rights](#identities-and-rights)).
- **Cloudflare Pages**: `infra/deploy-pages.sh` uploads a built folder with Wrangler, pinned in the script. The branch `main` is the production branch of both projects, so its deployments replace the sites of their domains; it fails if a project has another production branch. Without a `404.html`, Pages serves `index.html` for any address, as the routes of the web app need.
- **By hand**: Actions, Deploy, Run workflow, on `main`, deploys `main` again, such as after a change of a GitHub variable.

### Pull request previews

Each pull request opened from a branch of the repository deploys to `https://<branch>.fanal-web.pages.dev` and `https://<branch>.fanal-storybook.pages.dev`, which a comment of the pull request links, rewritten at each push. The pull requests of a fork get no secrets, so no preview.

The preview of the web app answers the API with the mocks of `apps/web/src/mocks`, as `pnpm dev` does: `pnpm --filter @fanal/web build:mocks` builds it in the `mocks` mode of Vite, which keeps the mocks and their service worker, and points it to `https://api.fanal.invalid`, an address that never resolves. So a preview shows the screens of its branch, even when they need a change of the API not yet deployed, and never reaches the data of production. As with `pnpm dev`, « Essayer la démo » opens the demo, and a reload signs out ([Authentication](authentication.md#web-app)). The production build holds neither the mocks nor their worker, which the Web job of the CI checks.

## Settings of production

`infra/deploy-api.sh` gives the Cloud Run service all its settings at each deployment, so the script is their only source:

| Variable                    | Value                                                                                | From                                                       |
| --------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| `DATABASE_URL`              | Address of the `main` branch of Neon, `postgresql+psycopg://…`                       | Secret Manager                                             |
| `JWT_SECRET`                | Signing key of the access tokens                                                     | Secret Manager                                             |
| `TOKEN_ENCRYPTION_KEY`      | Key of the tokens of the networks                                                    | Secret Manager                                             |
| `RESEND_API_KEY`            | Key of the Resend API                                                                | Secret Manager                                             |
| `SENTRY_DSN`                | DSN of the Sentry project `fanal-api`                                                | GitHub variable `SENTRY_DSN_API`                           |
| `DEMO_RESET_HEARTBEAT_URL`  | Secret address of the heartbeat of the reset of the demo ([Monitoring](#monitoring)) | GitHub secret `DEMO_RESET_HEARTBEAT_URL`                   |
| `SENTRY_ENVIRONMENT`        | `production`                                                                         | The script                                                 |
| `WEB_APP_URL`               | `https://fanal.issoufi.fr`                                                           | The script                                                 |
| `CORS_ORIGINS`              | `https://fanal.issoufi.fr`                                                           | The script                                                 |
| `SCHEDULER_AUDIENCE`        | `https://api.fanal.issoufi.fr`                                                       | The script                                                 |
| `SCHEDULER_SERVICE_ACCOUNT` | `fanal-scheduler@<project>.iam.gserviceaccount.com`                                  | The script                                                 |
| `CLOUD_TASKS_QUEUE`         | `projects/<project>/locations/europe-west1/queues/fanal-dispatch`                    | The script                                                 |
| `DISPATCH_URL`              | `<address of the service on Cloud Run>/internal/dispatch`                            | The script, from Cloud Run                                 |
| `R2_ENDPOINT`               | `https://<account id>.r2.cloudflarestorage.com`                                      | The script, from the GitHub secret `CLOUDFLARE_ACCOUNT_ID` |
| `R2_BUCKET`                 | `fanal-media`                                                                        | The script                                                 |
| `R2_ACCESS_KEY_ID`          | Key of the API token of R2, limited to the bucket                                    | GitHub variable `R2_ACCESS_KEY_ID`                         |
| `R2_SECRET_ACCESS_KEY`      | Its secret                                                                           | Secret Manager                                             |
| `R2_PUBLIC_URL`             | `https://media.fanal.issoufi.fr`, the custom domain of the bucket                    | The script                                                 |
| `GOOGLE_CLIENT_ID`          | Id of the OAuth client of Google, `<number>-<id>.apps.googleusercontent.com`         | GitHub variable `GOOGLE_CLIENT_ID`                         |
| `GOOGLE_CLIENT_SECRET`      | Its secret                                                                           | Secret Manager                                             |

`INTERNAL_SECRET` stays unset: only Cloud Scheduler and Cloud Tasks call the `/internal` routes. The web app gets its settings when it is built, in the Pages job: `VITE_API_URL=https://api.fanal.issoufi.fr`, `VITE_SENTRY_ENVIRONMENT=production` and `VITE_SENTRY_DSN` from the GitHub variable `SENTRY_DSN_WEB`.

A DSN of Sentry is no secret, since the one of the web app is written in its JavaScript: both are GitHub variables, in plain text, rather than secrets of Secret Manager, whose free tier holds 6 versions per billing account. So are the key of the API token of R2 and the id of the OAuth client of Google, which open nothing without their secrets: `R2_ACCESS_KEY_ID` and `GOOGLE_CLIENT_ID`. The other values of GitHub are secrets: `GCP_PROJECT_ID`, `GCP_WIF_PROVIDER`, `GCP_SERVICE_ACCOUNT`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DEMO_RESET_HEARTBEAT_URL`, and `NEON_API_KEY` and `NEON_PROJECT_ID`, for the branches of the pull requests ([docs/online-accounts.md](online-accounts.md)).

## First deployment

Once, after the accounts of [docs/online-accounts.md](online-accounts.md), with the gcloud CLI signed in as an owner of the project:

1. `GCP_PROJECT_ID=fanal-demo infra/setup-wif.sh`, which lets `fanal-deployer` read the address of the database, to migrate it. A second run changes nothing else.
2. The GitHub variables `SENTRY_DSN_WEB` and `SENTRY_DSN_API`, the DSNs of the two Sentry projects, `R2_ACCESS_KEY_ID`, the key of the API token of R2, and `GOOGLE_CLIENT_ID`, with the secret `GOOGLE_CLIENT_SECRET` ([Sign-in with Google](#sign-in-with-google)): `gh variable set SENTRY_DSN_WEB`.
3. A merge to `main`, or Deploy run by hand: the database gets its tables, the API answers on its address of Cloud Run, the web app and Storybook on their domains.
4. `GCP_PROJECT_ID=fanal-demo infra/setup-scheduler.sh`: the service account of Cloud Scheduler and its three jobs. Then `gcloud scheduler jobs run fanal-demo-reset --project fanal-demo --location europe-west1` writes the demo at once, rather than the next night.
5. `GCP_PROJECT_ID=fanal-demo infra/setup-cloud-tasks.sh`: the queue of Cloud Tasks and the rights of the API on it. Until then, each wake-up fails, logged as an error, and the hourly pass of Cloud Scheduler runs the jobs.
6. The domain of the media, on Cloudflare: R2, `fanal-media`, Settings, Custom Domains, Connect Domain, `media.fanal.issoufi.fr`. Cloudflare adds its DNS record and its certificate. Until then, the media are sent to R2 but no browser reads them ([Media](media.md#r2)).
7. The domain of the API: `gcloud domains verify issoufi.fr` (a TXT record on Cloudflare) if the domain is not verified yet for the Google account of gcloud (`gcloud domains list-user-verified --project fanal-demo` lists it once it is; a domain verified with another Google account does not count), `gcloud components install beta`, then `GCP_PROJECT_ID=fanal-demo infra/map-api-domain.sh`, which prints the record to add on Cloudflare: `api.fanal` as a CNAME of `ghs.googlehosted.com`, DNS only (grey cloud), so that Google can issue its certificate, within minutes to a day.

Until step 7 ends, the web app cannot reach the API: it calls `https://api.fanal.issoufi.fr`.

## Sign-in with Google

"Continuer avec Google" needs an OAuth client of Google in the project `fanal-demo` ([Authentication](authentication.md#sign-in-with-google)):

1. Google Auth Platform, Branding: the consent screen, for External users, with the name Fanal, the logo and the address of support. The API asks for `openid email profile` only, which needs no review by Google: publish the app (Audience, Publish app), or only its test users can sign in.
2. Clients, Create client, of the type "Web application", whose authorized redirect URIs are `https://api.fanal.issoufi.fr/auth/google/callback` and `http://localhost:8000/auth/google/callback`. No JavaScript origin: the browser never talks to Google on its own.
3. Its id, a GitHub variable: `gh variable set GOOGLE_CLIENT_ID`. Its secret, typed in a terminal and never written in a file: `gcloud secrets create GOOGLE_CLIENT_SECRET --project fanal-demo --replication-policy automatic --data-file=-`, then the secret and Ctrl-D.
4. A deployment gives both to the API, which then answers `POST /auth/google` with the page of Google. On a developer's machine, the same client works with both in `apps/api/.env`.

### A secret that becomes a plain variable

gcloud applies the plain variables of a deployment before its secrets: it refuses to set a name that the running service reads from Secret Manager (`Cannot update environment variable [R2_ACCESS_KEY_ID] to string literal because it has already been set with a different type`). Such a move takes one change of the service by hand, before the merge of the new script: export it (`gcloud run services describe fanal-api --project fanal-demo --region europe-west1 --format export > service.yaml`), replace the `valueFrom` of the variable with its `value`, drop `metadata.namespace`, then `gcloud run services replace service.yaml --project fanal-demo --region europe-west1`. With the number of the project as its namespace, gcloud would look it up through the Cloud Resource Manager API, which `fanal-demo` does not enable. The file holds the settings of production: delete it once applied. The next deployment finds the plain variable and keeps it. `R2_ACCESS_KEY_ID` moved this way on December 7, 2026 (T25c), to leave its version of Secret Manager to `GOOGLE_CLIENT_SECRET`.

## API image

`apps/api/Dockerfile` builds the image in two stages:

| Stage   | Content                                                                                                    |
| ------- | ---------------------------------------------------------------------------------------------------------- |
| build   | `python:3.13-slim` with uv: the locked dependencies without the dev group, then the API, compiled bytecode |
| runtime | `python:3.13-slim` with the virtual environment only: no uv, no sources, no tests                          |

- It runs as `fanal` (uid 10001), a user without a login shell nor rights on the image files.
- Uvicorn listens on the port of `PORT`, which Cloud Run sets (8080 by default), and trusts the `X-Forwarded` headers of the Cloud Run front end.
- Uvicorn reads `apps/api/logging.json` (`--log-config`), which writes the logs as JSON lines for Cloud Logging ([Logs](#logs)).
- `apps/api/.dockerignore` lets in `pyproject.toml`, `uv.lock`, `logging.json` and `src/` only, so no `.env` file can reach the image. The migrations stay out of it: the deployment workflow runs them.

On each pull request, the API job of the CI builds the image, then `infra/check-api-image.sh` starts it with another `PORT` and checks that it answers `/health`, not as root, and that it logs JSON lines. Locally, with Docker:

```bash
docker build --tag fanal-api apps/api
infra/check-api-image.sh fanal-api
```

## Scripts

| Script                       | Who runs it                               | Purpose                                                                                                                                      |
| ---------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `infra/setup-wif.sh`         | Adam, once, after reading it              | Enable the APIs, create the Artifact Registry repository, the two service accounts, their roles and Workload Identity Federation             |
| `infra/deploy-api.sh`        | The deployment workflow, or Adam by hand  | Build and push the image, deploy the Cloud Run service with the settings of production, check `/health`                                      |
| `infra/deploy-pages.sh`      | The deployment and preview workflows      | Upload a built site to a project of Cloudflare Pages, on its production branch or as a preview                                               |
| `infra/setup-scheduler.sh`   | Adam, after the first deployment          | Create or update the service account of Cloud Scheduler and its three jobs                                                                   |
| `infra/setup-cloud-tasks.sh` | Adam, after `infra/setup-scheduler.sh`    | Enable Cloud Tasks, create or update the queue `fanal-dispatch` and the rights of `fanal-api-runtime` on it                                  |
| `infra/map-api-domain.sh`    | Adam, once, after the first deployment    | Map `api.fanal.issoufi.fr` to the Cloud Run service and print its DNS record                                                                 |
| `infra/neon-branch.sh`       | The Neon branch workflow, or Adam by hand | Create the branch of Neon of a pull request from `main`, or copy `main` into it again, then give its address to the migrations; or delete it |
| `infra/check-api-image.sh`   | The CI, or anyone with Docker             | Start the image and check `/health`                                                                                                          |

Each script but the last takes `--help`, and `--dry-run`, which prints the commands, or the requests to the API of Neon, without running them:

```bash
GCP_PROJECT_ID=fanal-demo infra/setup-wif.sh --dry-run
GCP_PROJECT_ID=fanal-demo infra/deploy-api.sh --dry-run
GCP_PROJECT_ID=fanal-demo infra/setup-scheduler.sh --dry-run
GCP_PROJECT_ID=fanal-demo infra/setup-cloud-tasks.sh --dry-run
GCP_PROJECT_ID=fanal-demo infra/map-api-domain.sh --dry-run
PAGES_PROJECT=fanal-web PAGES_DIRECTORY=apps/web/dist infra/deploy-pages.sh --dry-run
NEON_PROJECT_ID=<project> PULL_REQUEST=125 infra/neon-branch.sh prepare --dry-run
```

The addresses and names of production that several scripts share sit in `infra/lib.sh`. The CI checks the scripts with ShellCheck.

### Identities and rights

| Identity            | Used by                                                  | Rights                                                                                                                                              |
| ------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fanal-api-runtime` | The Cloud Run service                                    | Read the secrets of Secret Manager, add tasks to the queue `fanal-dispatch`, act as `fanal-scheduler` to give them its tokens                       |
| `fanal-deployer`    | GitHub Actions, through WIF                              | Deploy Cloud Run services, push to the `fanal` repository, act as `fanal-api-runtime` only, read the `DATABASE_URL` secret only, for the migrations |
| `fanal-scheduler`   | The jobs of Cloud Scheduler and the tasks of Cloud Tasks | None: the API checks its OpenID Connect tokens itself                                                                                               |

Workload Identity Federation lets the workflows of `AIssoufi/fanal`, and of no other repository, act as `fanal-deployer`: no Google key is stored. `infra/setup-wif.sh` ends with the values of the `GCP_PROJECT_ID`, `GCP_WIF_PROVIDER` and `GCP_SERVICE_ACCOUNT` secrets of GitHub. Reading `DATABASE_URL` grants `fanal-deployer` nothing new: it could already deploy code that runs as `fanal-api-runtime`, which reads every secret.

### Free tier limits

- Cloud Run: no instance while idle (the first request after a quiet period is slower), two at most, 1 vCPU and 512 MiB, CPU billed only while a request runs.
- Artifact Registry: its free tier holds 0.5 GB, so the repository keeps the last 5 images and deletes the older ones.
- Cloud Scheduler: 3 jobs per billing account, all used by Fanal. The billing account is shared with other projects: a job of theirs would cost $0.10 a month.
- Secret Manager: 6 secret versions per billing account, all used by Fanal: a new secret, or a new version of one, costs $0.06 a month while it lives. A version replaced by a new one is destroyed, not only disabled: a disabled version still counts.
- Cloud Tasks: 1 million operations per month per billing account. A wake-up each minute, at most, makes about 45,000.
- R2: 10 GB of storage, 1 million writes and 10 million reads per month, no charge for the traffic out. A media weighs 10 MiB at most, a video 200 MiB.
- Neon: 100 CU-hours of compute per month, and the database stays awake 5 minutes after each query. A call to the dispatcher each minute would keep it awake for good and run out of it in the middle of the month, hence a call at the time of each job, and one each hour ([ADR 0009](adr/0009-dispatcher-woken-at-job-time.md)). It holds 10 branches: `main`, and one per open pull request ([Database](database.md#branch-of-each-pull-request)), whose migrations wake it about 5 minutes at each push.

## Error tracking

Sentry receives the errors of the web app and of the API, each in its own project, once a DSN is set. Without a DSN, as on a developer's machine, in the tests, in the CI and in the previews, nothing starts and nothing is sent.

| App | Variables                                                               | Set where                                                                                                                    |
| --- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Web | `VITE_SENTRY_DSN`, `VITE_SENTRY_ENVIRONMENT` (the Vite mode when empty) | At build time: `apps/web/.env.local`, or the deployment workflow, from the GitHub variable `SENTRY_DSN_WEB`                  |
| API | `SENTRY_DSN`, `SENTRY_ENVIRONMENT` (`development` when missing)         | `apps/api/.env`, or Cloud Run, from the GitHub variable `SENTRY_DSN_API` ([Settings of production](#settings-of-production)) |

- Neither SDK sends personal data or performance traces, which keeps both projects within the free Developer plan.
- The web app loads the Sentry SDK only when a DSN is set, in its own file of about 31 kB compressed: without a DSN, the app downloads none of it.
- An error that breaks a page reaches Sentry tagged with the `reference` that the server error page shows to the user, so the support finds it from what the user reads out.
- The API files its errors under the release `fanal-api@<version>`. A DSN that Sentry rejects is logged, and the API or the app runs without Sentry rather than not at all.

## Monitoring

[Better Stack](https://betterstack.com/uptime), on its free plan, watches production from outside and sends an e-mail to the owner of the account when something stops, then another one when it works again:

| Check                                            | Watches                                                                                                                                 | How often                         | Alert                                                      |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ---------------------------------------------------------- |
| Monitor « Fanal, application web »               | `https://fanal.issoufi.fr` answers with `<title>Fanal</title>` within 30 seconds. The text matters: Pages serves a page for any address | Every 3 minutes                   | At the first failed check                                  |
| Monitor « Fanal, API »                           | `https://api.fanal.issoufi.fr/health` answers 200 within 60 seconds                                                                     | Every 3 minutes                   | When it still fails 3 minutes after the first failed check |
| Heartbeat « Fanal, réinitialisation de la démo » | The API requests its address after each reset of the demo, once the new demo is committed                                               | Once a night, at 3:00, Paris time | When no request came for 26 hours: 24, plus 2 of grace     |

- **The database stays asleep**: `/health` is the only page of the API to watch. Neither it nor the start of the API queries the database, which a test checks. Neon stays awake 5 minutes after each query, so a check every 3 minutes on a page that reads the database would keep it awake for good and use up its free hours before the end of the month ([Free tier limits](#free-tier-limits)). The web app is a set of static files, and the checks do not run its JavaScript, so they never call the API. The price: an outage of the database alone raises no alert from the monitors. The errors of the API in Sentry tell it, and so does the heartbeat, the next night.
- **A sleeping server raises no alert**: Cloud Run keeps no instance while idle, so a first answer may take several seconds. The monitor of the API waits 60 seconds for it, then checks again for 3 minutes before the alert.
- **A failed reset and a reset that never ran raise the same alert**: both are a missing request. The API waits 5 seconds at most for Better Stack, and a request that fails is logged without failing the reset (`adapters/heartbeat/better_stack.py`).
- **The address of the heartbeat is a secret**, since whoever knows it can hide a failed reset. It stays in the GitHub secret `DEMO_RESET_HEARTBEAT_URL`, which the deployment gives to Cloud Run as a plain variable, Secret Manager being full. The API keeps it out of its logs and of Sentry.
- **Time zone of the heartbeat**: `Europe/Paris`, as the one of the job. Without it, the night the clocks go back, when 25 hours part two resets, would take one of the two hours of grace.
- **Limits of the free plan**: 10 monitors and 10 heartbeats, shared with the other projects of the account, and one check every 3 minutes at most. The checks are set by hand in Better Stack: no script of `infra/` creates them.

### When an alert comes

| Alert             | Look at                                                                                                                                                                                                    | Then                                                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web app           | The address in a browser, the last run of the Deploy workflow, the deployments of `fanal-web` in Cloudflare Pages, and the [status of Cloudflare](https://www.cloudflarestatus.com)                        | A bad deployment: roll back to the one before in Pages, then fix `main`                                                                               |
| API               | `curl -i https://api.fanal.issoufi.fr/health`, the last run of the Deploy workflow, the [logs](#logs) of `fanal-api` from ERROR up, and the [status of Google Cloud](https://status.cloud.google.com)      | A bad deployment: send the traffic back to the revision before in Cloud Run (the migrations keep it working), then fix `main`                         |
| Reset of the demo | The last run of `fanal-demo-reset` in Cloud Scheduler, then the logs of `fanal-api` around 3:00: an error of `POST /internal/demo-reset`, or « The heartbeat could not be sent » after a reset that worked | Once fixed, run the job again: `gcloud scheduler jobs run fanal-demo-reset --project <project> --location europe-west1`. Its request closes the alert |

An alert closes by itself once the check passes again. Pause a check in Better Stack before a planned stop, and resume it afterwards.

## Logs

In the image, Uvicorn applies `apps/api/logging.json`: each log is one JSON line on the standard output, `{"severity": "INFO", "message": "…", "logger": "fanal.adapters.email.demo_filter"}`, which Cloud Run hands to Cloud Logging as a structured entry with its severity (`CloudLoggingFormatter` in `fanal/adapters/cloud_logging.py`). A traceback follows its message in the same entry.

| Loggers                                  | From    |
| ---------------------------------------- | ------- |
| `fanal.*`, the API                       | INFO    |
| `uvicorn.*`, the server and its requests | INFO    |
| Others: SQLAlchemy, httpx, Google        | WARNING |

- The INFO logs of the API tell the e-mails left out for an address of the demo, with their address and subject only ([E-mails](#e-mails)), the daily posts that come back, and the failed posts without an author to tell.
- On a developer's machine, in the tests and in the CI, nothing changes: `pnpm api:dev` keeps the logs of FastAPI, and `uv run fanal dispatch` writes its own as text.
- In the console: Logging, Logs Explorer, resource « Cloud Run Revision », service `fanal-api`, then filter on `severity>=INFO` or on `jsonPayload.logger`.

## Sessions

The API signs the access tokens with `JWT_SECRET`, which Cloud Run reads from the secret of the same name in Secret Manager: every instance must share it, or a token issued by one is refused by the other. The refresh cookie needs the API on the same site as the web app, which `api.fanal.issoufi.fr` is; the previews of the pull requests answer with the mocks and need no cookie. See [Authentication](authentication.md).

The API encrypts the tokens of the social networks with `TOKEN_ENCRYPTION_KEY`, from the secret of the same name in Secret Manager: every instance must share it, and it must never change, or the accounts connected before need to be reconnected. See [Social accounts](accounts.md#encryption-of-the-tokens).

## E-mails

The links of the e-mails, such as a password reset link, lead to `WEB_APP_URL`, which production sets to `https://fanal.issoufi.fr`; it is `http://localhost:5173` by default. The e-mails leave through the queue of jobs ([Queue of jobs](queue.md)). With `RESEND_API_KEY`, as in production, Resend delivers them from `Fanal <fanal@mail.issoufi.fr>`, a domain verified on Resend; without it, as on a developer's machine, they are written in the logs, links included ([E-mails](emails.md#sending)).

No e-mail goes to the addresses of the demo, `@maisonlumen.fr`, which nobody reads ([Demo](demo.md#no-real-delivery)): the delivery leaves them out and logs their address and subject only, never their links. Resend's free tier sends 100 e-mails a day and 3,000 a month.

## Queue of jobs

`POST /internal/dispatch` runs the jobs that are due ([Queue of jobs](queue.md#route)), when they fall due rather than at a fixed pace, so that Neon sleeps between them ([ADR 0009](adr/0009-dispatcher-woken-at-job-time.md)):

- **Wake-ups**: once a request commits a job, the API adds a task to the queue `fanal-dispatch` of Cloud Tasks, which calls the route at the first whole minute of the time of the job ([Wake-ups](queue.md#wake-ups)). A post scheduled for 14:30 leaves at 14:30.
- **Safety net**: the job `fanal-dispatch` of Cloud Scheduler calls the route each hour, for the jobs whose wake-up could not be set. Each run also sets again the wake-ups of the jobs due within 70 minutes.

Both call as the `fanal-scheduler` service account, with an OpenID Connect token: the jobs name that account with `--oidc-service-account-email` and the address of the API, `https://api.fanal.issoufi.fr`, with `--oidc-token-audience`; the tasks give the same two values. Cloud Run reads them in `SCHEDULER_SERVICE_ACCOUNT` and `SCHEDULER_AUDIENCE`.

| Job                   | Schedule (Paris time)  | Route                          |
| --------------------- | ---------------------- | ------------------------------ |
| `fanal-dispatch`      | Each hour, on the hour | `POST /internal/dispatch`      |
| `fanal-collect-stats` | Each day at 6:00       | `POST /internal/collect-stats` |
| `fanal-demo-reset`    | Each night at 3:00     | `POST /internal/demo-reset`    |

The jobs and the tasks call the address of the service on Cloud Run, which works before the domain of the API, and which `infra/deploy-api.sh` gives the tasks in `DISPATCH_URL`: the audience of their tokens is a name that the API expects, not the address they call. `infra/setup-scheduler.sh` creates them, or brings them up to date after a change of a schedule.

## Cross-origin requests

The web app (fanal.issoufi.fr) and the API (api.fanal.issoufi.fr) have different origins, so the browser lets the app read an answer of the API only when the API allows its origin. `CORS_ORIGINS` lists those origins, separated by commas; with none, the default, no browser app can read the API.

As it starts, the web app writes the health of the API in the browser console (`Fanal API <address>: ok`), or a warning when it cannot reach it.
