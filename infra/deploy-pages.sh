#!/usr/bin/env bash
# Uploads a built site to a project of Cloudflare Pages with Wrangler. On the production branch of
# the project, main, it replaces the site of its domain; on any other branch, it makes a preview at
# https://<branch>.<project>.pages.dev. The workflows deploy.yml and preview.yml run it; it also
# runs by hand, with a token of Cloudflare limited to Pages.
set -euo pipefail

readonly USAGE="Usage: PAGES_PROJECT=<project> PAGES_DIRECTORY=<folder> infra/deploy-pages.sh [--dry-run]

Environment:
  PAGES_PROJECT          Project of Cloudflare Pages, such as fanal-web (required)
  PAGES_DIRECTORY        Folder of the built site, such as apps/web/dist (required)
  PAGES_BRANCH           Branch of the deployment: main for production, another for a preview
                         (default: main)
  CLOUDFLARE_API_TOKEN   Token of Cloudflare limited to Pages (required, except with --dry-run)
  CLOUDFLARE_ACCOUNT_ID  Account of the project (required, except with --dry-run)
  GITHUB_OUTPUT          File of GitHub Actions that receives url and alias (optional)

--dry-run prints the command without running it."

# shellcheck source=infra/lib.sh
source "$(dirname "$0")/lib.sh"
parse_common_options "$USAGE" "$@"

readonly PROJECT="${PAGES_PROJECT:?Set PAGES_PROJECT, such as fanal-web. See --help.}"
readonly DIRECTORY="${PAGES_DIRECTORY:?Set PAGES_DIRECTORY, such as apps/web/dist. See --help.}"
# Branch whose deployments go to the domains of the projects, fanal.issoufi.fr and
# storybook.issoufi.fr.
readonly PRODUCTION_BRANCH=main
readonly BRANCH="${PAGES_BRANCH:-$PRODUCTION_BRANCH}"
# Version of Wrangler, pinned so that a new release never changes a deployment unseen.
readonly WRANGLER_VERSION=4.170.0

if [ "$DRY_RUN" = false ]; then
  : "${CLOUDFLARE_API_TOKEN:?Set CLOUDFLARE_API_TOKEN, a token of Cloudflare limited to Pages.}"
  : "${CLOUDFLARE_ACCOUNT_ID:?Set CLOUDFLARE_ACCOUNT_ID, the account of the project.}"
  if [ ! -f "${DIRECTORY}/index.html" ]; then
    echo "${DIRECTORY} holds no index.html: build the site first." >&2
    exit 1
  fi
fi

# Wrangler writes what it did in this file, one JSON object per line: the addresses come from it.
output_file="$(mktemp)"
trap 'rm -f "$output_file"' EXIT
export WRANGLER_OUTPUT_FILE_PATH="$output_file"

run pnpm dlx "wrangler@${WRANGLER_VERSION}" \
  pages deploy "$DIRECTORY" --project-name "$PROJECT" --branch "$BRANCH"

if [ "$DRY_RUN" = false ]; then
  details='select(.type == "pages-deploy-detailed")'
  url="$(jq -r "${details} | .url // empty" "$output_file")"
  alias="$(jq -r "${details} | .alias // empty" "$output_file")"
  environment="$(jq -r "${details} | .environment // empty" "$output_file")"
  echo "Deployed ${DIRECTORY} to ${PROJECT} (${environment:-unknown environment}): ${url}"
  if [ "$BRANCH" = "$PRODUCTION_BRANCH" ] && [ "$environment" != production ]; then
    echo "${PRODUCTION_BRANCH} is not the production branch of ${PROJECT}: set it in the" \
      "settings of the project on Cloudflare, then deploy again." >&2
    exit 1
  fi
  if [ -n "${GITHUB_OUTPUT:-}" ]; then
    {
      echo "url=${url}"
      echo "alias=${alias:-$url}"
    } >>"$GITHUB_OUTPUT"
  fi
fi
