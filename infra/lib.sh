# shellcheck shell=bash
# Helpers shared by the scripts of infra/. Source it, never run it:
#   source "$(dirname "$0")/lib.sh"
# The scripts set DRY_RUN=true with --dry-run: the commands are then printed, never run.

DRY_RUN=false

# Addresses of production, shared by the scripts that deploy the API and call it.
# shellcheck disable=SC2034
readonly PRODUCTION_API_URL=https://api.fanal.issoufi.fr
# shellcheck disable=SC2034
readonly PRODUCTION_WEB_APP_URL=https://fanal.issoufi.fr
# Public address of the bucket of the media on R2, its custom domain (infra/deploy-api.sh).
# shellcheck disable=SC2034
readonly PRODUCTION_MEDIA_URL=https://media.fanal.issoufi.fr
# Service account that Cloud Scheduler and Cloud Tasks call the /internal routes as
# (infra/setup-scheduler.sh, infra/setup-cloud-tasks.sh).
# shellcheck disable=SC2034
readonly SCHEDULER_ACCOUNT_NAME=fanal-scheduler
# Identity of the Cloud Run service (infra/setup-wif.sh).
# shellcheck disable=SC2034
readonly RUNTIME_ACCOUNT_NAME=fanal-api-runtime
# Queue of Cloud Tasks that wakes the dispatcher at the time of each job (ADR 0009).
# shellcheck disable=SC2034
readonly DISPATCH_QUEUE_NAME=fanal-dispatch

# Reads the options common to every script. Prints the usage and exits on an unknown one.
parse_common_options() {
  local usage="$1"
  shift
  local option
  for option in "$@"; do
    case "$option" in
      --dry-run) DRY_RUN=true ;;
      --help | -h)
        echo "$usage"
        exit 0
        ;;
      *)
        echo "Unknown option: $option" >&2
        echo "$usage" >&2
        exit 2
        ;;
    esac
  done
}

# Runs a command, or prints it, quoted, with --dry-run.
run() {
  if [ "$DRY_RUN" = true ]; then
    printf '+'
    printf ' %q' "$@"
    printf '\n'
  else
    "$@"
  fi
}

# Tells whether a resource exists, by running the gcloud command that describes it. With
# --dry-run, no command runs and every resource counts as missing, so that its creation prints.
exists() {
  if [ "$DRY_RUN" = true ]; then
    return 1
  fi
  "$@" >/dev/null 2>&1
}

# Prints the address of a Cloud Run service, `status.url`, which Cloud Scheduler and Cloud Tasks
# call: <project> <region> <service>. With --dry-run, prints a placeholder in its format.
cloud_run_url() {
  local project="$1" region="$2" service="$3"
  if [ "$DRY_RUN" = true ]; then
    echo "https://${service}-PROJECT_NUMBER.${region}.run.app"
  else
    gcloud run services describe "$service" --project "$project" --region "$region" \
      --format 'value(status.url)'
  fi
}
