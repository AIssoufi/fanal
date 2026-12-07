#!/usr/bin/env bash
# Gives a pull request its branch of the Neon database, pr-<number>, a copy of the branch of
# production, or deletes it. The workflow neon-branch.yml runs it at each push of a pull request,
# then when the pull request closes; it also runs by hand, with an API key of Neon.
#
#   prepare  Creates the branch from its parent, or resets it to its parent when it exists, so
#            that it holds the data of production of the day. On GitHub Actions, then gives its
#            address to the next steps of the job, as DATABASE_URL, masked in the logs.
#   delete   Deletes the branch, when it exists.
#
# The address of a branch holds the password of production, since a branch copies the roles of its
# parent: the script never prints it.
set -euo pipefail

readonly USAGE="Usage: NEON_PROJECT_ID=<project> PULL_REQUEST=<number> infra/neon-branch.sh <prepare|delete> [--dry-run]

Environment:
  NEON_PROJECT_ID     Project of Neon (required)
  PULL_REQUEST        Number of the pull request, whose branch is pr-<number> (required)
  NEON_PARENT_BRANCH  Branch that the branch of the pull request copies (default: main)
  NEON_DATABASE       Database of the migrations (default: the only database of the branch)
  NEON_API_KEY        API key of Neon (required, except with --dry-run)
  GITHUB_ENV          File of GitHub Actions that receives DATABASE_URL (prepare, optional)

--dry-run prints the requests to the API of Neon without sending them."

action="${1:-}"
case "$action" in
  prepare | delete) shift ;;
  --help | -h)
    echo "$USAGE"
    exit 0
    ;;
  *)
    echo "Unknown or missing command: ${action}" >&2
    echo "$USAGE" >&2
    exit 2
    ;;
esac

# shellcheck source=infra/lib.sh
source "$(dirname "$0")/lib.sh"
parse_common_options "$USAGE" "$@"

readonly PROJECT_ID="${NEON_PROJECT_ID:?Set NEON_PROJECT_ID, the project of Neon. See --help.}"
readonly PULL_REQUEST_NUMBER="${PULL_REQUEST:?Set PULL_REQUEST, such as 125. See --help.}"
readonly PARENT_BRANCH="${NEON_PARENT_BRANCH:-main}"
readonly DATABASE_NAME="${NEON_DATABASE:-}"
readonly NEON_API_URL=https://console.neon.tech/api/v2
# A request that meets a running operation of the branch gets 423 Locked, and one that meets a
# busy API 503: both are safe to retry.
readonly REQUEST_ATTEMPTS=30
readonly REQUEST_RETRY_DELAY_SECONDS=2
# The operations of a creation or a reset, such as the start of the compute, take seconds.
readonly OPERATION_POLLS=90
readonly OPERATION_POLL_DELAY_SECONDS=2
# Placeholders of the identifiers that the API would give, printed with --dry-run.
readonly DRY_RUN_PARENT_ID=PARENT_BRANCH_ID
readonly DRY_RUN_BRANCH_ID=BRANCH_ID

# Only the branch of a pull request: the script can never reset or delete the one of production.
if ! [[ "$PULL_REQUEST_NUMBER" =~ ^[1-9][0-9]*$ ]]; then
  echo "PULL_REQUEST must be the number of a pull request, such as 125." >&2
  exit 2
fi
readonly BRANCH="pr-${PULL_REQUEST_NUMBER}"

if [ "$DRY_RUN" = false ]; then
  : "${NEON_API_KEY:?Set NEON_API_KEY, an API key of Neon.}"
fi

# Answer of the last request to the API.
answer_file="$(mktemp)"
trap 'rm -f "$answer_file"' EXIT

# Sends a request to the API of Neon and prints its JSON answer: <method> <route> [<body>]. Retries
# while the branch is locked by an operation, and fails on any other error. With --dry-run, prints
# the request on stderr and answers an empty object.
neon_request() {
  local method="$1" route="$2" body="${3:-}"
  local attempt status message
  local options=(--silent --show-error --request "$method" --output "$answer_file"
    --write-out '%{http_code}' --header 'Accept: application/json')
  if [ "$DRY_RUN" = true ]; then
    printf '+ %s %s%s %s\n' "$method" "$NEON_API_URL" "$route" "$body" >&2
    echo '{}'
    return
  fi
  if [ -n "$body" ]; then
    options+=(--header 'Content-Type: application/json' --data "$body")
  fi
  for ((attempt = 1; attempt <= REQUEST_ATTEMPTS; attempt++)); do
    status="$(curl "${options[@]}" --header "Authorization: Bearer ${NEON_API_KEY}" \
      "${NEON_API_URL}${route}")"
    case "$status" in
      2??)
        cat "$answer_file"
        return
        ;;
      423 | 503) sleep "$REQUEST_RETRY_DELAY_SECONDS" ;;
      *)
        message="$(jq -r '.message // empty' "$answer_file" 2>/dev/null || true)"
        echo "Neon answered ${status} to ${method} ${route}: ${message:-no message}" >&2
        return 1
        ;;
    esac
  done
  echo "Neon still answered ${status} to ${method} ${route} after ${REQUEST_ATTEMPTS} attempts." >&2
  return 1
}

# Prints the id of a branch of the project from its name, or nothing when it does not exist.
branch_id_of() {
  local name="$1" answer
  answer="$(neon_request GET "/projects/${PROJECT_ID}/branches?search=${name}")"
  jq -r --arg name "$name" '[.branches[]? | select(.name == $name) | .id][0] // empty' \
    <<<"$answer"
}

# Waits for the operations listed in an answer of the API to finish, such as the start of the
# compute of a new branch. Fails when one fails, or still runs after OPERATION_POLLS polls.
wait_for_operations() {
  local answer="$1" operation_id status poll
  while IFS= read -r operation_id; do
    for ((poll = 1; ; poll++)); do
      status="$(neon_request GET "/projects/${PROJECT_ID}/operations/${operation_id}" |
        jq -r '.operation.status // "finished"')"
      case "$status" in
        finished | skipped) break ;;
        failed | error | cancelled)
          echo "The operation ${operation_id} of Neon ended as ${status}." >&2
          return 1
          ;;
      esac
      if ((poll >= OPERATION_POLLS)); then
        echo "The operation ${operation_id} of Neon is still ${status}." >&2
        return 1
      fi
      sleep "$OPERATION_POLL_DELAY_SECONDS"
    done
  done < <(jq -r '.operations[]?.id' <<<"$answer")
}

# Prints the database of the migrations and its owner, separated by a tab: NEON_DATABASE, or the
# only database of the branch.
database_and_owner() {
  local branch_id="$1" answer
  if [ "$DRY_RUN" = true ]; then
    neon_request GET "/projects/${PROJECT_ID}/branches/${branch_id}/databases" >/dev/null
    printf '%s\t%s\n' "${DATABASE_NAME:-DATABASE}" ROLE
    return
  fi
  answer="$(neon_request GET "/projects/${PROJECT_ID}/branches/${branch_id}/databases")"
  jq -r --arg name "$DATABASE_NAME" '
    [.databases[] | select($name == "" or .name == $name)]
    | if length == 1 then "\(.[0].name)\t\(.[0].owner_name)"
      else error("set NEON_DATABASE to one of the databases of the branch") end
  ' <<<"$answer"
}

# Creates the branch of the pull request from its parent, or resets it to its parent, then gives
# its address to the next steps of the job.
prepare_branch() {
  local parent_id branch_id answer body pair database role query uri password database_url
  parent_id="$(branch_id_of "$PARENT_BRANCH")"
  if [ -z "$parent_id" ] && [ "$DRY_RUN" = true ]; then
    parent_id="$DRY_RUN_PARENT_ID"
  elif [ -z "$parent_id" ]; then
    echo "The project of Neon has no branch ${PARENT_BRANCH}." >&2
    return 1
  fi

  branch_id="$(branch_id_of "$BRANCH")"
  if [ -z "$branch_id" ]; then
    body="$(jq -cn --arg name "$BRANCH" --arg parent "$parent_id" \
      '{branch: {name: $name, parent_id: $parent}, endpoints: [{type: "read_write"}]}')"
    answer="$(neon_request POST "/projects/${PROJECT_ID}/branches" "$body")"
    branch_id="$(jq -r '.branch.id // empty' <<<"$answer")"
    echo "Created ${BRANCH} from ${PARENT_BRANCH}."
  else
    body="$(jq -cn --arg parent "$parent_id" '{source_branch_id: $parent}')"
    answer="$(neon_request POST "/projects/${PROJECT_ID}/branches/${branch_id}/restore" "$body")"
    echo "Reset ${BRANCH} to ${PARENT_BRANCH}."
  fi
  if [ -z "$branch_id" ] && [ "$DRY_RUN" = true ]; then
    branch_id="$DRY_RUN_BRANCH_ID"
  fi
  wait_for_operations "$answer"

  pair="$(database_and_owner "$branch_id")"
  database="${pair%%$'\t'*}"
  role="${pair#*$'\t'}"
  # A direct connection, as Neon advises for the migrations, rather than through its pooler.
  query="$(jq -rn --arg branch "$branch_id" --arg database "$database" --arg role "$role" \
    '"branch_id=\($branch | @uri)&database_name=\($database | @uri)&role_name=\($role | @uri)"
      + "&pooled=false"')"
  answer="$(neon_request GET "/projects/${PROJECT_ID}/connection_uri?${query}")"
  uri="$(jq -r '.uri // empty' <<<"$answer")"
  if [ -z "$uri" ] && [ "$DRY_RUN" = false ]; then
    echo "Neon gave no address for ${BRANCH}." >&2
    return 1
  fi

  echo "${BRANCH} is ready: database ${database}, role ${role}."
  # The API reaches Postgres through the psycopg driver of SQLAlchemy.
  database_url="postgresql+psycopg://${uri#*://}"
  if [ "${GITHUB_ACTIONS:-}" = true ] && [ -n "$uri" ]; then
    # postgresql://<role>:<password>@<host>/<database>?<options>
    password="${uri#*://*:}"
    password="${password%%@*}"
    echo "::add-mask::${password}"
    echo "::add-mask::${uri}"
    echo "::add-mask::${database_url}"
  fi
  if [ -n "${GITHUB_ENV:-}" ] && [ -n "$uri" ]; then
    echo "DATABASE_URL=${database_url}" >>"$GITHUB_ENV"
  fi
}

# Deletes the branch of the pull request, when it exists.
delete_branch() {
  local branch_id
  branch_id="$(branch_id_of "$BRANCH")"
  if [ -z "$branch_id" ] && [ "$DRY_RUN" = true ]; then
    branch_id="$DRY_RUN_BRANCH_ID"
  elif [ -z "$branch_id" ]; then
    echo "${BRANCH} does not exist: nothing to delete."
    return
  fi
  neon_request DELETE "/projects/${PROJECT_ID}/branches/${branch_id}" >/dev/null
  echo "Deleted ${BRANCH}."
}

case "$action" in
  prepare) prepare_branch ;;
  delete) delete_branch ;;
esac
