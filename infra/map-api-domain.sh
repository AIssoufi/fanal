#!/usr/bin/env bash
# Maps api.fanal.issoufi.fr to the Cloud Run service of the API, once, after its first
# deployment, then prints the DNS record to add on Cloudflare. Google then provisions the
# certificate, within minutes to a day.
#
# It needs the beta commands of gcloud (`gcloud components install beta`), and the domain
# issoufi.fr verified for the account that runs it (`gcloud domains verify issoufi.fr`, a TXT
# record on Cloudflare): domain mappings of Cloud Run exist in beta only.
set -euo pipefail

readonly USAGE="Usage: GCP_PROJECT_ID=<project> infra/map-api-domain.sh [--dry-run]

Environment:
  GCP_PROJECT_ID     Google Cloud project, such as fanal-demo (required)
  GCP_REGION         Region of Cloud Run (default: europe-west1)
  CLOUD_RUN_SERVICE  Name of the Cloud Run service (default: fanal-api)
  API_DOMAIN         Domain of the API (default: api.fanal.issoufi.fr)

--dry-run prints the commands without running them."

# shellcheck source=infra/lib.sh
source "$(dirname "$0")/lib.sh"
parse_common_options "$USAGE" "$@"

readonly PROJECT_ID="${GCP_PROJECT_ID:?Set GCP_PROJECT_ID, such as fanal-demo. See --help.}"
readonly REGION="${GCP_REGION:-europe-west1}"
readonly SERVICE="${CLOUD_RUN_SERVICE:-fanal-api}"
readonly DOMAIN="${API_DOMAIN:-${PRODUCTION_API_URL#https://}}"

exists gcloud beta run domain-mappings describe --domain "$DOMAIN" \
  --project "$PROJECT_ID" --region "$REGION" ||
  run gcloud beta run domain-mappings create \
    --service "$SERVICE" \
    --domain "$DOMAIN" \
    --project "$PROJECT_ID" \
    --region "$REGION"

echo
echo "DNS record to add on Cloudflare, DNS only (grey cloud), so that Google can issue the certificate:"
run gcloud beta run domain-mappings describe --domain "$DOMAIN" \
  --project "$PROJECT_ID" --region "$REGION" \
  --format 'table(status.resourceRecords[].name, status.resourceRecords[].type, status.resourceRecords[].rrdata)'
