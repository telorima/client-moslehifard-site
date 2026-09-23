#!/usr/bin/env bash
# Shared helpers for the branch scripts (branch-status.sh, merge-to-main.sh).
# Sourced, never executed. Only git + coreutils are required; jq is optional and
# used solely to honour .claude/git-flow.json when it happens to be there.

# ------------------------------------------------------------------ output --
if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
  C_RED=$'\033[31m'; C_GRN=$'\033[32m'; C_YEL=$'\033[33m'; C_BLU=$'\033[34m'
  C_DIM=$'\033[2m'; C_B=$'\033[1m'; C_0=$'\033[0m'
else
  C_RED=""; C_GRN=""; C_YEL=""; C_BLU=""; C_DIM=""; C_B=""; C_0=""
fi

PROG="$(basename "${0:-branch}")"
die()  { echo "${C_RED}$PROG: $*${C_0}" >&2; exit 1; }
warn() { echo "${C_YEL}$PROG: $*${C_0}" >&2; }
info() { echo "${C_DIM}$*${C_0}"; }

# -------------------------------------------------------------------- repo --
ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || die "not a git repository"
cd "$ROOT" || exit 1

# ------------------------------------------------------------------ config --
# Same precedence as gitflow.sh: ~/.claude < project .claude. Absent jq or
# absent config is not an error — every caller passes a usable fallback.
cfg() { # $1 = jq path, $2 = fallback
  local f v out=""
  if command -v jq >/dev/null 2>&1; then
    for f in "$HOME/.claude/git-flow.json" "$ROOT/.claude/git-commit-flow.json" "$ROOT/.claude/git-flow.json"; do
      [ -f "$f" ] || continue
      v="$(jq -r "$1 // empty" "$f" 2>/dev/null)" && [ -n "$v" ] && out="$v"
    done
  fi
  printf '%s' "${out:-$2}"
}

default_branch() {
  local d c
  d="$(cfg .branch.default "")"
  [ -n "$d" ] && { printf '%s' "$d"; return; }
  d="$(git symbolic-ref -q --short refs/remotes/origin/HEAD 2>/dev/null)" \
    && { printf '%s' "${d#origin/}"; return; }
  for c in main master trunk; do
    git show-ref -q --verify "refs/heads/$c" && { printf '%s' "$c"; return; }
  done
  printf 'main'
}

remote_name() { cfg .remote.name origin; }

has_local()  { git show-ref -q --verify "refs/heads/$1"; }
has_remote() { git show-ref -q --verify "refs/remotes/$2/$1"; }

tree_clean() { git diff --quiet && git diff --cached --quiet; }

# ------------------------------------------------------------ merge state --
# Three answers, because `git branch --merged` only knows the first one and
# quietly calls every squash-merged branch unmerged.
#   merged   - the branch tip is an ancestor of the base
#   squashed - its content is already in the base (squash or rebase merge)
#   unmerged - it carries work the base does not have
branch_state() { # $1 = branch, $2 = base
  local base_sha tmp
  git merge-base --is-ancestor "$1" "$2" 2>/dev/null && { printf 'merged'; return; }
  base_sha="$(git merge-base "$2" "$1" 2>/dev/null)" || { printf 'unmerged'; return; }
  # Replay the branch's whole tree as one commit on the merge base, then ask
  # whether the base already contains an equivalent patch. `git cherry` marks
  # such a commit with '-'; an empty answer means the trees are identical.
  tmp="$(git commit-tree "$1^{tree}" -p "$base_sha" -m _ 2>/dev/null)" \
    || { printf 'unmerged'; return; }
  case "$(git cherry "$2" "$tmp" 2>/dev/null)" in
    "") printf 'merged' ;;
    -*) printf 'squashed' ;;
    *)  printf 'unmerged' ;;
  esac
}

ahead_behind() { # $1 = branch, $2 = base -> "<ahead> <behind>"
  local lr
  lr="$(git rev-list --left-right --count "$2...$1" 2>/dev/null)" || { printf '0 0'; return; }
  printf '%s %s' "$(printf '%s' "$lr" | cut -f2)" "$(printf '%s' "$lr" | cut -f1)"
}

# ------------------------------------------------------------------ prompt --
# ASSUME_YES=1 (the --yes flag) answers every question affirmatively; with no
# terminal attached the declared default decides, so nothing ever hangs in CI.
confirm() { # $1 = question, $2 = default y|n
  local ans def="${2:-n}" hint
  [ "$def" = y ] && hint="[Y/n]" || hint="[y/N]"
  if [ "${ASSUME_YES:-0}" = 1 ]; then echo "$1 $hint ${C_GRN}y${C_0} (--yes)"; return 0; fi
  if [ ! -t 0 ] && [ ! -r /dev/tty ]; then [ "$def" = y ]; return; fi
  printf '%s %s ' "$1" "$hint" > /dev/tty
  read -r ans < /dev/tty || ans=""
  [ -z "$ans" ] && ans="$def"
  [ "$(printf '%s' "$ans" | tr '[:upper:]' '[:lower:]')" = "y" ] ||
  [ "$(printf '%s' "$ans" | tr '[:upper:]' '[:lower:]')" = "yes" ]
}
