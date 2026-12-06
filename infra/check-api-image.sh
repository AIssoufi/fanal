#!/usr/bin/env bash
# Starts the image of the API as Cloud Run does, with PORT set to another port than the default,
# and checks that it answers /health, as a user without rights, and writes its logs as the JSON
# lines of Cloud Logging. The CI runs it on each pull request, after `docker build`; it also runs
# locally, with Docker.
set -euo pipefail

readonly USAGE="Usage: infra/check-api-image.sh <image>"
readonly IMAGE="${1:?$USAGE}"
readonly PORT=9090
readonly MAX_ATTEMPTS=30
readonly EXPECTED_BODY='{"status":"ok"}'
# A log of the API itself, at WARNING since the check sets no JWT_SECRET, as apps/api/logging.json
# writes it for Cloud Logging.
readonly EXPECTED_LOG_LINE='{"severity": "WARNING", "message": "JWT_SECRET is not set: the access tokens last until the API stops.", "logger": "fanal.main"}'
readonly CONTAINER="fanal-api-check-$$"

user_id="$(docker run --rm --entrypoint id "$IMAGE" -u)"
if [ "$user_id" = 0 ]; then
  echo "The image runs as root: it must run as a user without rights." >&2
  exit 1
fi

docker run --detach --name "$CONTAINER" --env "PORT=${PORT}" \
  --publish "127.0.0.1:${PORT}:${PORT}" "$IMAGE" >/dev/null
trap 'docker rm --force "$CONTAINER" >/dev/null' EXIT

for _ in $(seq "$MAX_ATTEMPTS"); do
  if body="$(curl --fail --silent "http://127.0.0.1:${PORT}/health")"; then
    if [ "$body" != "$EXPECTED_BODY" ]; then
      echo "Unexpected answer of /health: ${body}" >&2
      exit 1
    fi
    logs="$(docker logs "$CONTAINER" 2>&1)"
    if ! grep --quiet --fixed-strings "$EXPECTED_LOG_LINE" <<<"$logs"; then
      echo "The API does not write its logs as JSON lines for Cloud Logging. Its logs:" >&2
      echo "$logs" >&2
      exit 1
    fi
    size="$(docker image inspect --format '{{.Size}}' "$IMAGE")"
    echo "The API answers /health on port ${PORT}, as user ${user_id}, and logs JSON lines."
    echo "Image: $((size / 1000000)) MB."
    exit 0
  fi
  sleep 1
done

echo "The API did not answer /health within ${MAX_ATTEMPTS} seconds. Its logs:" >&2
docker logs "$CONTAINER" >&2
exit 1
