#!/usr/bin/env bash
# One-time setup of Google Cloud for the deployments, to review then run by Adam once the
# project exists (docs/online-accounts.md, step 7). It creates, when missing:
#   - the Docker repository of Artifact Registry, which keeps the last images only;
#   - fanal-api-runtime, the identity of the Cloud Run service, which reads Secret Manager;
#   - fanal-deployer, the identity of the deployment workflow, which deploys the service and
#     reads the address of the database to migrate it;
#   - the Workload Identity Federation pool and provider that let GitHub Actions of the
#     repository act as fanal-deployer, with no key stored anywhere.
# It ends with the values of the GCP_WIF_PROVIDER and GCP_SERVICE_ACCOUNT secrets of GitHub. A
# second run changes nothing but the role bindings, which gcloud adds only once.
set -euo pipefail

readonly USAGE="Usage: GCP_PROJECT_ID=<project> infra/setup-wif.sh [--dry-run]

Environment:
  GCP_PROJECT_ID       Google Cloud project, such as fanal-demo (required)
  GCP_REGION           Region of Artifact Registry (default: europe-west1)
  GITHUB_REPOSITORY    Repository allowed to deploy (default: AIssoufi/fanal)
  ARTIFACT_REPOSITORY  Docker repository of Artifact Registry (default: fanal)

--dry-run prints the commands without running them."

# shellcheck source=infra/lib.sh
source "$(dirname "$0")/lib.sh"
parse_common_options "$USAGE" "$@"

readonly PROJECT_ID="${GCP_PROJECT_ID:?Set GCP_PROJECT_ID, such as fanal-demo. See --help.}"
readonly REGION="${GCP_REGION:-europe-west1}"
readonly REPOSITORY="${ARTIFACT_REPOSITORY:-fanal}"
readonly GITHUB_REPO="${GITHUB_REPOSITORY:-AIssoufi/fanal}"
readonly POOL=github
readonly PROVIDER=fanal
readonly RUNTIME_NAME="$RUNTIME_ACCOUNT_NAME"
readonly DEPLOYER_NAME=fanal-deployer
readonly RUNTIME_ACCOUNT="${RUNTIME_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
readonly DEPLOYER_ACCOUNT="${DEPLOYER_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
# Secret of Secret Manager that holds the address of the database (docs/online-accounts.md).
readonly DATABASE_URL_SECRET=DATABASE_URL
# Images kept in Artifact Registry: its free tier holds 0.5 GB, a few images of the API.
readonly KEPT_IMAGE_COUNT=5

readonly APIS=(
  run.googleapis.com
  artifactregistry.googleapis.com
  iamcredentials.googleapis.com
  sts.googleapis.com
  secretmanager.googleapis.com
  cloudscheduler.googleapis.com
)

if [ "$DRY_RUN" = true ]; then
  project_number=PROJECT_NUMBER
else
  project_number="$(gcloud projects describe "$PROJECT_ID" --format 'value(projectNumber)')"
fi
readonly PROJECT_NUMBER="$project_number"
readonly POOL_PATH="projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL}"
readonly PROVIDER_PATH="${POOL_PATH}/providers/${PROVIDER}"

echo "Services"
run gcloud services enable "${APIS[@]}" --project "$PROJECT_ID"

echo "Artifact Registry"
exists gcloud artifacts repositories describe "$REPOSITORY" \
  --project "$PROJECT_ID" --location "$REGION" ||
  run gcloud artifacts repositories create "$REPOSITORY" \
    --project "$PROJECT_ID" \
    --location "$REGION" \
    --repository-format docker \
    --description "Images of the Fanal API"
policy_file="$(mktemp)"
trap 'rm -f "$policy_file"' EXIT
cat >"$policy_file" <<EOF
[
  {"name": "keep-latest", "action": {"type": "Keep"},
   "mostRecentVersions": {"keepCount": ${KEPT_IMAGE_COUNT}}},
  {"name": "delete-older", "action": {"type": "Delete"}, "condition": {"tagState": "any"}}
]
EOF
run gcloud artifacts repositories set-cleanup-policies "$REPOSITORY" \
  --project "$PROJECT_ID" --location "$REGION" --policy "$policy_file" --no-dry-run

echo "Service accounts"
exists gcloud iam service-accounts describe "$RUNTIME_ACCOUNT" --project "$PROJECT_ID" ||
  run gcloud iam service-accounts create "$RUNTIME_NAME" \
    --project "$PROJECT_ID" --display-name "Fanal API on Cloud Run"
exists gcloud iam service-accounts describe "$DEPLOYER_ACCOUNT" --project "$PROJECT_ID" ||
  run gcloud iam service-accounts create "$DEPLOYER_NAME" \
    --project "$PROJECT_ID" --display-name "Fanal deployments from GitHub Actions"

echo "Roles"
# The API reads its secrets (database URL, keys) from Secret Manager.
run gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member "serviceAccount:${RUNTIME_ACCOUNT}" --role roles/secretmanager.secretAccessor \
  --condition None --quiet
# The workflow deploys Cloud Run services and pushes images to the repository of Fanal only.
run gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member "serviceAccount:${DEPLOYER_ACCOUNT}" --role roles/run.admin \
  --condition None --quiet
run gcloud artifacts repositories add-iam-policy-binding "$REPOSITORY" \
  --project "$PROJECT_ID" --location "$REGION" \
  --member "serviceAccount:${DEPLOYER_ACCOUNT}" --role roles/artifactregistry.writer --quiet
# Deploying a service that runs as fanal-api-runtime needs to act as that account, and only it.
run gcloud iam service-accounts add-iam-policy-binding "$RUNTIME_ACCOUNT" \
  --project "$PROJECT_ID" \
  --member "serviceAccount:${DEPLOYER_ACCOUNT}" --role roles/iam.serviceAccountUser --quiet
# The workflow migrates the database before each deployment: it reads the address of the
# database, and no other secret. It could already run any code as fanal-api-runtime, which reads
# them all, so this grants nothing new.
run gcloud secrets add-iam-policy-binding "$DATABASE_URL_SECRET" \
  --project "$PROJECT_ID" \
  --member "serviceAccount:${DEPLOYER_ACCOUNT}" --role roles/secretmanager.secretAccessor --quiet

echo "Workload Identity Federation"
exists gcloud iam workload-identity-pools describe "$POOL" \
  --project "$PROJECT_ID" --location global ||
  run gcloud iam workload-identity-pools create "$POOL" \
    --project "$PROJECT_ID" --location global --display-name "GitHub Actions"
# Only the workflows of the repository get a token: the condition rejects every other one.
exists gcloud iam workload-identity-pools providers describe "$PROVIDER" \
  --project "$PROJECT_ID" --location global --workload-identity-pool "$POOL" ||
  run gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" \
    --project "$PROJECT_ID" \
    --location global \
    --workload-identity-pool "$POOL" \
    --display-name "Repository ${GITHUB_REPO}" \
    --issuer-uri https://token.actions.githubusercontent.com \
    --attribute-mapping "google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
    --attribute-condition "assertion.repository == '${GITHUB_REPO}'"
run gcloud iam service-accounts add-iam-policy-binding "$DEPLOYER_ACCOUNT" \
  --project "$PROJECT_ID" \
  --member "principalSet://iam.googleapis.com/${POOL_PATH}/attribute.repository/${GITHUB_REPO}" \
  --role roles/iam.workloadIdentityUser --quiet

echo
echo "Secrets of the GitHub repository (Settings, Secrets and variables, Actions):"
echo "  GCP_PROJECT_ID=${PROJECT_ID}"
echo "  GCP_WIF_PROVIDER=${PROVIDER_PATH}"
echo "  GCP_SERVICE_ACCOUNT=${DEPLOYER_ACCOUNT}"
