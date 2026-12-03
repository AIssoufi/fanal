#!/usr/bin/env bash
# Builds the image of the API, pushes it to Artifact Registry and deploys it on Cloud Run, in
# europe-west1. The deployment workflow runs it (ticket T05c); it also runs by hand, with Docker
# and the gcloud CLI signed in. infra/setup-wif.sh creates what it needs, once.
#
# Every deployment stays in the free tier: no instance while idle, two at most, CPU only while a
# request runs.
set -euo pipefail

readonly USAGE="Usage: GCP_PROJECT_ID=<project> infra/deploy-api.sh [--dry-run]

Environment:
  GCP_PROJECT_ID             Google Cloud project, such as fanal-demo (required)
  GCP_REGION                 Region of Cloud Run and Artifact Registry (default: europe-west1)
  CLOUD_RUN_SERVICE          Name of the Cloud Run service (default: fanal-api)
  ARTIFACT_REPOSITORY        Docker repository of Artifact Registry (default: fanal)
  IMAGE_TAG                  Tag of the image (default: the short SHA of HEAD)
  CLOUD_RUN_SERVICE_ACCOUNT  Identity of the service (default: fanal-api-runtime@<project>)

--dry-run prints the commands without running them."

# shellcheck source=infra/lib.sh
source "$(dirname "$0")/lib.sh"
parse_common_options "$USAGE" "$@"

readonly PROJECT_ID="${GCP_PROJECT_ID:?Set GCP_PROJECT_ID, such as fanal-demo. See --help.}"
readonly REGION="${GCP_REGION:-europe-west1}"
readonly SERVICE="${CLOUD_RUN_SERVICE:-fanal-api}"
readonly REPOSITORY="${ARTIFACT_REPOSITORY:-fanal}"
readonly TAG="${IMAGE_TAG:-$(git rev-parse --short HEAD)}"
readonly RUNTIME_ACCOUNT="${CLOUD_RUN_SERVICE_ACCOUNT:-fanal-api-runtime@${PROJECT_ID}.iam.gserviceaccount.com}"
readonly REGISTRY="${REGION}-docker.pkg.dev"
readonly IMAGE="${REGISTRY}/${PROJECT_ID}/${REPOSITORY}/${SERVICE}:${TAG}"
API_DIR="$(cd "$(dirname "$0")/../apps/api" && pwd)"
readonly API_DIR

# Limits of the service, which keep it in the free tier of Cloud Run.
readonly MIN_INSTANCES=0
readonly MAX_INSTANCES=2
readonly MEMORY=512Mi
readonly CPU=1
readonly CONCURRENCY=80
readonly REQUEST_TIMEOUT=60s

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
  --quiet

if [ "$DRY_RUN" = false ]; then
  url="$(gcloud run services describe "$SERVICE" --project "$PROJECT_ID" --region "$REGION" \
    --format 'value(status.url)')"
  echo "Deployed $IMAGE: $url/health"
fi
