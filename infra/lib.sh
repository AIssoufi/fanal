# shellcheck shell=bash
# Helpers shared by the scripts of infra/. Source it, never run it:
#   source "$(dirname "$0")/lib.sh"
# The scripts set DRY_RUN=true with --dry-run: the commands are then printed, never run.

DRY_RUN=false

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
