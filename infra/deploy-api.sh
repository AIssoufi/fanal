#!/usr/bin/env bash
# Builds the image of the API, pushes it to Artifact Registry and deploys it on Cloud Run, in
# europe-west1, then checks that it answers /health. The deployment workflow runs it after the
# migrations (.github/workflows/deploy.yml); it also runs by hand, with Docker and the gcloud CLI
# signed in. infra/setup-wif.sh creates what it needs, once.
#
# The service reads its secrets from Secret Manager and gets the other settings of production as
# plain variables. Every deployment stays in the free tier: no instance while idle, two at most,
# CPU only while a request runs.
set -euo pipefail

readonly USAGE="Usage: GCP_PROJECT_ID=<project> infra/deploy-api.sh [--dry-run]

Environment:
  GCP_PROJECT_ID             Google Cloud project, such as fanal-demo (required)
  GCP_REGION                 Region of Cloud Run and Artifact Registry (default: europe-west1)
  CLOUD_RUN_SERVICE          Name of the Cloud Run service (default: fanal-api)
  ARTIFACT_REPOSITORY        Docker repository of Artifact Registry (default: fanal)
  IMAGE_TAG                  Tag of the image (default: the short SHA of HEAD)
  CLOUD_RUN_SERVICE_ACCOUNT  Identity of the service (default: fanal-api-runtime@<project>)
  API_URL                    Public address of the API, the audience of the tokens of Cloud
                             Scheduler (default: https://api.fanal.issoufi.fr)
  WEB_APP_URL                Address of the web app, its only CORS origin and where the links
                             of the e-mails lead (default: https://fanal.issoufi.fr)
  SCHEDULER_SERVICE_ACCOUNT  Account that Cloud Scheduler and Cloud Tasks call as (default:
                             fanal-scheduler@<project>)
  SENTRY_DSN                 DSN of the Sentry project of the API (default: none, no tracking)
  DEMO_RESET_HEARTBEAT_URL   Secret address of the heartbeat of Better Stack that watches the
                             nightly reset of the demo (default: none, no signal)
  CLOUDFLARE_ACCOUNT_ID      Cloudflare account of the bucket of the media, whose S3 API the
                             upload addresses lead to (required, except with --dry-run)
  R2_BUCKET                  Bucket of R2 that holds the media (default: fanal-media)
  R2_ACCESS_KEY_ID           Key of the API token of R2, limited to the bucket; its secret
                             stays in Secret Manager (required, except with --dry-run)
  GOOGLE_CLIENT_ID           Id of the OAuth client of Google that signs users in; its secret
                             is in Secret Manager (required, except with --dry-run)
  MEDIA_URL                  Public address of the bucket, where the media are read (default:
                             https://media.fanal.issoufi.fr)

--dry-run prints the commands without running them."

# shellcheck source=infra/lib.sh
source "$(dirname "$0")/lib.sh"
parse_common_options "$USAGE" "$@"

readonly PROJECT_ID="${GCP_PROJECT_ID:?Set GCP_PROJECT_ID, such as fanal-demo. See --help.}"
readonly REGION="${GCP_REGION:-europe-west1}"
readonly SERVICE="${CLOUD_RUN_SERVICE:-fanal-api}"
readonly REPOSITORY="${ARTIFACT_REPOSITORY:-fanal}"
readonly TAG="${IMAGE_TAG:-$(git rev-parse --short HEAD)}"
readonly RUNTIME_ACCOUNT="${CLOUD_RUN_SERVICE_ACCOUNT:-${RUNTIME_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com}"
readonly REGISTRY="${REGION}-docker.pkg.dev"
readonly IMAGE="${REGISTRY}/${PROJECT_ID}/${REPOSITORY}/${SERVICE}:${TAG}"
readonly API_URL="${API_URL:-$PRODUCTION_API_URL}"
readonly WEB_APP_URL="${WEB_APP_URL:-$PRODUCTION_WEB_APP_URL}"
readonly R2_BUCKET="${R2_BUCKET:-fanal-media}"
readonly MEDIA_URL="${MEDIA_URL:-$PRODUCTION_MEDIA_URL}"
readonly SCHEDULER_ACCOUNT="${SCHEDULER_SERVICE_ACCOUNT:-${SCHEDULER_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com}"
# Queue of Cloud Tasks that wakes the dispatcher (infra/setup-cloud-tasks.sh).
readonly DISPATCH_QUEUE="projects/${PROJECT_ID}/locations/${REGION}/queues/${DISPATCH_QUEUE_NAME}"
API_DIR="$(cd "$(dirname "$0")/../apps/api" && pwd)"
readonly API_DIR

# Limits of the service, which keep it in the free tier of Cloud Run.
readonly MIN_INSTANCES=0
readonly MAX_INSTANCES=2
readonly MEMORY=512Mi
readonly CPU=1
readonly CONCURRENCY=80
readonly REQUEST_TIMEOUT=60s
# Tries of /health after the deployment, a few seconds apart, while the first instance starts.
readonly HEALTH_ATTEMPTS=10

if [ "$DRY_RUN" = true ]; then
  readonly ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-ACCOUNT_ID}"
  readonly R2_KEY_ID="${R2_ACCESS_KEY_ID:-R2_ACCESS_KEY_ID}"
  readonly GOOGLE_ID="${GOOGLE_CLIENT_ID:-GOOGLE_CLIENT_ID}"
else
  readonly ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:?Set CLOUDFLARE_ACCOUNT_ID. See --help.}"
  readonly R2_KEY_ID="${R2_ACCESS_KEY_ID:?Set R2_ACCESS_KEY_ID. See --help.}"
  readonly GOOGLE_ID="${GOOGLE_CLIENT_ID:?Set GOOGLE_CLIENT_ID. See --help.}"
fi

# Secrets of Secret Manager that the service reads, each as the variable of the same name. Its
# free tier holds 6 versions: the ids of R2 and Google, useless without their secrets, are plain
# variables. The keys of R2 belong to an API token limited to the bucket of the media.
readonly SECRETS=(DATABASE_URL JWT_SECRET TOKEN_ENCRYPTION_KEY RESEND_API_KEY R2_SECRET_ACCESS_KEY
  GOOGLE_CLIENT_SECRET)
secret_bindings=""
for secret in "${SECRETS[@]}"; do
  secret_bindings="${secret_bindings:+${secret_bindings},}${secret}=${secret}:latest"
done
readonly SECRET_BINDINGS="$secret_bindings"

# Other settings of production. `^;^` makes `;` their separator, since CORS_ORIGINS may hold
# commas. INTERNAL_SECRET stays unset: only Cloud Scheduler calls the /internal routes.
environment="^;^SENTRY_ENVIRONMENT=production;WEB_APP_URL=${WEB_APP_URL};CORS_ORIGINS=${WEB_APP_URL}"
environment="${environment};SCHEDULER_AUDIENCE=${API_URL};SCHEDULER_SERVICE_ACCOUNT=${SCHEDULER_ACCOUNT}"
environment="${environment};CLOUD_TASKS_QUEUE=${DISPATCH_QUEUE}"
# The browsers send the media straight to R2, then read them at the public address of the bucket.
environment="${environment};R2_ENDPOINT=https://${ACCOUNT_ID}.r2.cloudflarestorage.com"
environment="${environment};R2_BUCKET=${R2_BUCKET};R2_PUBLIC_URL=${MEDIA_URL}"
environment="${environment};R2_ACCESS_KEY_ID=${R2_KEY_ID}"
# Google sends the browser back to /auth/google/callback on the domain of the API.
environment="${environment};GOOGLE_CLIENT_ID=${GOOGLE_ID}"
# The tasks call the address of the service, as Cloud Scheduler does: it answers before the
# domain of the API does. The first deployment has none yet, and leaves them that domain.
if [ "$DRY_RUN" = true ] || exists gcloud run services describe "$SERVICE" \
  --project "$PROJECT_ID" --region "$REGION"; then
  service_url="$(cloud_run_url "$PROJECT_ID" "$REGION" "$SERVICE")"
  environment="${environment};DISPATCH_URL=${service_url}/internal/dispatch"
fi
if [ -n "${SENTRY_DSN:-}" ]; then
  environment="${environment};SENTRY_DSN=${SENTRY_DSN}"
fi
if [ -n "${DEMO_RESET_HEARTBEAT_URL:-}" ]; then
  # Whoever knows this address can silence the alert: --dry-run never prints it.
  heartbeat_url="$DEMO_RESET_HEARTBEAT_URL"
  if [ "$DRY_RUN" = true ]; then heartbeat_url="hidden"; fi
  environment="${environment};DEMO_RESET_HEARTBEAT_URL=${heartbeat_url}"
fi
readonly ENVIRONMENT="$environment"

run docker build --tag "$IMAGE" "$API_DIR"
run gcloud auth configure-docker "$REGISTRY" --quiet
run docker push "$IMAGE"
run gcloud run deploy "$SERVICE" \
  --project "$PROJECT_ID" \
  --region "$REGION" \
  --image "$IMAGE" \
  --service-account "$RUNTIME_ACCOUNT" \
  --allow-unauthenticated \
  --min-instances "$MIN_INSTANCES" \
  --max-instances "$MAX_INSTANCES" \
  --memory "$MEMORY" \
  --cpu "$CPU" \
  --cpu-throttling \
  --concurrency "$CONCURRENCY" \
  --timeout "$REQUEST_TIMEOUT" \
  --set-secrets "$SECRET_BINDINGS" \
  --set-env-vars "$ENVIRONMENT" \
  --quiet

if [ "$DRY_RUN" = false ]; then
  url="$(gcloud run services describe "$SERVICE" --project "$PROJECT_ID" --region "$REGION" \
    --format 'value(status.url)')"
  curl --fail --silent --show-error --retry "$HEALTH_ATTEMPTS" --retry-all-errors \
    --retry-delay 3 --max-time 10 "$url/health"
  echo
  echo "Deployed $IMAGE: $url/health answers."
fi
