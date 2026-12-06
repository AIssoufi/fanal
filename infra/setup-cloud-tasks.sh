#!/usr/bin/env bash
# Creates, or brings up to date, the queue of Cloud Tasks that wakes the dispatcher at the time of
# each job (ADR 0009), and the rights of the API on it. To run once, before the first deployment
# that sets CLOUD_TASKS_QUEUE (infra/deploy-api.sh), and again after a change of its limits.
# infra/setup-wif.sh and infra/setup-scheduler.sh create the two accounts first.
#
# The API, as fanal-api-runtime, adds a task for each minute at which a job falls due. Each task
# calls POST /internal/dispatch with an OpenID Connect token of fanal-scheduler, which the API
# already lets in: fanal-api-runtime may queue tasks, and act as fanal-scheduler for them, and
# nothing more. The first million operations of a month are free: a wake-up a minute, at most,
# makes about 45,000.
set -euo pipefail

readonly USAGE="Usage: GCP_PROJECT_ID=<project> infra/setup-cloud-tasks.sh [--dry-run]

Environment:
  GCP_PROJECT_ID  Google Cloud project, such as fanal-demo (required)
  GCP_REGION      Region of Cloud Run and Cloud Tasks (default: europe-west1)

--dry-run prints the commands without running them."

# shellcheck source=infra/lib.sh
source "$(dirname "$0")/lib.sh"
parse_common_options "$USAGE" "$@"

readonly PROJECT_ID="${GCP_PROJECT_ID:?Set GCP_PROJECT_ID, such as fanal-demo. See --help.}"
readonly REGION="${GCP_REGION:-europe-west1}"
readonly RUNTIME_ACCOUNT="${RUNTIME_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
readonly SCHEDULER_ACCOUNT="${SCHEDULER_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"

# Limits of the queue. One call of the dispatcher at a time, which takes the jobs of its minute
# and those left over. A call that fails is tried twice more, 10 to 60 s apart; past that, the
# hourly pass of Cloud Scheduler takes its jobs.
readonly MAX_ATTEMPTS=3
readonly MIN_BACKOFF=10s
readonly MAX_BACKOFF=60s
readonly MAX_CONCURRENT_DISPATCHES=1
readonly MAX_DISPATCHES_PER_SECOND=1
readonly QUEUE_LIMITS=(
  --max-attempts "$MAX_ATTEMPTS"
  --min-backoff "$MIN_BACKOFF"
  --max-backoff "$MAX_BACKOFF"
  --max-concurrent-dispatches "$MAX_CONCURRENT_DISPATCHES"
  --max-dispatches-per-second "$MAX_DISPATCHES_PER_SECOND"
)

echo "Cloud Tasks API"
run gcloud services enable cloudtasks.googleapis.com --project "$PROJECT_ID"

echo "Queue ${DISPATCH_QUEUE_NAME}"
if exists gcloud tasks queues describe "$DISPATCH_QUEUE_NAME" \
  --project "$PROJECT_ID" --location "$REGION"; then
  action=update
else
  action=create
fi
run gcloud tasks queues "$action" "$DISPATCH_QUEUE_NAME" \
  --project "$PROJECT_ID" --location "$REGION" "${QUEUE_LIMITS[@]}"

echo "Rights of ${RUNTIME_ACCOUNT}"
# Adding tasks to this queue only.
run gcloud tasks queues add-iam-policy-binding "$DISPATCH_QUEUE_NAME" \
  --project "$PROJECT_ID" --location "$REGION" \
  --member "serviceAccount:${RUNTIME_ACCOUNT}" --role roles/cloudtasks.enqueuer --quiet
# Giving its tasks the token of fanal-scheduler, and of no other account.
run gcloud iam service-accounts add-iam-policy-binding "$SCHEDULER_ACCOUNT" \
  --project "$PROJECT_ID" \
  --member "serviceAccount:${RUNTIME_ACCOUNT}" --role roles/iam.serviceAccountUser --quiet

echo
echo "List the wake-ups: gcloud tasks list --queue ${DISPATCH_QUEUE_NAME} --project ${PROJECT_ID} --location ${REGION}"
