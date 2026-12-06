#!/usr/bin/env bash
# Creates, or brings up to date, the three jobs of Cloud Scheduler that call the /internal routes
# of the API, and the service account they call as. To run once the API is deployed on Cloud Run,
# and again after a change of a schedule. Three jobs is the free tier of a billing account.
#
# Each job calls the address of the Cloud Run service with an OpenID Connect token of
# fanal-scheduler, for the audience that the API expects in SCHEDULER_AUDIENCE
# (infra/deploy-api.sh): the API checks both, and lets nobody else in.
set -euo pipefail

readonly USAGE="Usage: GCP_PROJECT_ID=<project> infra/setup-scheduler.sh [--dry-run]

Environment:
  GCP_PROJECT_ID     Google Cloud project, such as fanal-demo (required)
  GCP_REGION         Region of Cloud Run and Cloud Scheduler (default: europe-west1)
  CLOUD_RUN_SERVICE  Name of the Cloud Run service (default: fanal-api)
  API_URL            Audience of the tokens, as SCHEDULER_AUDIENCE of the API
                     (default: https://api.fanal.issoufi.fr)

--dry-run prints the commands without running them."

# shellcheck source=infra/lib.sh
source "$(dirname "$0")/lib.sh"
parse_common_options "$USAGE" "$@"

readonly PROJECT_ID="${GCP_PROJECT_ID:?Set GCP_PROJECT_ID, such as fanal-demo. See --help.}"
readonly REGION="${GCP_REGION:-europe-west1}"
readonly SERVICE="${CLOUD_RUN_SERVICE:-fanal-api}"
readonly AUDIENCE="${API_URL:-$PRODUCTION_API_URL}"
readonly SCHEDULER_ACCOUNT="${SCHEDULER_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
# Time zone of the schedules, so that the night and the morning follow the time of Paris.
readonly TIME_ZONE=Europe/Paris
# Longest wait for an answer of the API, under the 60 s of a request on Cloud Run plus a start.
readonly ATTEMPT_DEADLINE=90s

# Jobs: name, schedule (cron, in TIME_ZONE) and route of the API.
readonly JOBS=(
  # The queue of jobs (docs/queue.md). Cloud Tasks wakes it at the time of each job
  # (infra/setup-cloud-tasks.sh): this hourly pass is only the safety net of the wake-ups that
  # could not be set, and sets again those of the next 70 minutes (ADR 0009).
  "fanal-dispatch|0 * * * *|/internal/dispatch"
  # The figures of the day before (docs/stats.md), once it is over in UTC.
  "fanal-collect-stats|0 6 * * *|/internal/collect-stats"
  # The demo, back to its catalog each night (docs/demo.md).
  "fanal-demo-reset|0 3 * * *|/internal/demo-reset"
)

echo "Service account"
exists gcloud iam service-accounts describe "$SCHEDULER_ACCOUNT" --project "$PROJECT_ID" ||
  run gcloud iam service-accounts create "$SCHEDULER_ACCOUNT_NAME" \
    --project "$PROJECT_ID" --display-name "Fanal jobs of Cloud Scheduler"

SERVICE_URL="$(cloud_run_url "$PROJECT_ID" "$REGION" "$SERVICE")"
readonly SERVICE_URL

echo "Jobs, calling ${SERVICE_URL}"
for job in "${JOBS[@]}"; do
  IFS='|' read -r name schedule route <<<"$job"
  if exists gcloud scheduler jobs describe "$name" --project "$PROJECT_ID" --location "$REGION"; then
    action=update
  else
    action=create
  fi
  run gcloud scheduler jobs "$action" http "$name" \
    --project "$PROJECT_ID" \
    --location "$REGION" \
    --schedule "$schedule" \
    --time-zone "$TIME_ZONE" \
    --uri "${SERVICE_URL}${route}" \
    --http-method POST \
    --oidc-service-account-email "$SCHEDULER_ACCOUNT" \
    --oidc-token-audience "$AUDIENCE" \
    --attempt-deadline "$ATTEMPT_DEADLINE" \
    --quiet
done

echo
echo "Run a job now: gcloud scheduler jobs run fanal-demo-reset --project ${PROJECT_ID} --location ${REGION}"
