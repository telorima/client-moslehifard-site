#!/usr/bin/env bash
# branch-status.sh — which branches are already in the default branch, and which
# still carry work. Read-only: it never writes a ref.
#
#   branch-status.sh                 table of every local branch except the default
#   branch-status.sh --remote        include remote branches with no local copy
#   branch-status.sh --merged        only the ones already in the default branch
#   branch-status.sh --unmerged      only the ones that still carry work
#   branch-status.sh --against dev   compare against another ref
#   branch-status.sh --porcelain     tab-separated, for scripts. One line per branch:
#     name  state  ahead  behind  remote  current  when  author  subject
#   state is merged | squashed | unmerged. 'squashed' means the content is
#   already in the base through a squash or rebase merge, which `git branch
#   --merged` reports as unmerged.
set -uo pipefail
# resolved before sourcing (the library cd's to the repo root), and through any
# symlink, because install-branch-tools.sh links these onto PATH
SELF="${BASH_SOURCE[0]}"
while [ -L "$SELF" ]; do
  _d="$(cd "$(dirname "$SELF")" && pwd)"; SELF="$(readlink "$SELF")"
  case "$SELF" in /*) ;; *) SELF="$_d/$SELF" ;; esac
done
SELF_DIR="$(cd "$(dirname "$SELF")" && pwd)"
SELF="$SELF_DIR/$(basename "$SELF")"
. "$SELF_DIR/branch-lib.sh"

helptext() { awk 'NR>1 && /^#/ {sub(/^# ?/, ""); print; next} NR>1 {exit}' "$SELF"; }

BASE=""; WANT_REMOTE=0; FILTER=all; PORCELAIN=0
while [ $# -gt 0 ]; do
  case "$1" in
    --against|-a) BASE="${2:-}"; shift ;;
    --remote|-r)  WANT_REMOTE=1 ;;
    --merged)     FILTER=merged ;;
    --unmerged)   FILTER=unmerged ;;
    --porcelain)  PORCELAIN=1 ;;
    -h|--help)    helptext; exit 0 ;;
    *) die "unknown flag '$1' (--remote|--merged|--unmerged|--against <ref>|--porcelain)" ;;
  esac; shift
done

REMOTE="$(remote_name)"
DEF="$(default_branch)"
[ -n "$BASE" ] || BASE="$DEF"
if ! git rev-parse -q --verify "$BASE^{commit}" >/dev/null; then
  has_remote "$BASE" "$REMOTE" && BASE="$REMOTE/$BASE" || die "base ref '$BASE' does not exist"
fi
CURRENT="$(git branch --show-current)"

# name<TAB>state<TAB>ahead<TAB>behind<TAB>remote<TAB>current<TAB>when<TAB>author<TAB>subject
rows=""
collect() { # $1 = branch ref to report, $2 = display name, $3 = "local"|"remote-only"
  local state ab ahead behind rem cur meta
  state="$(branch_state "$1" "$BASE")"
  case "$FILTER" in
    merged)   [ "$state" = unmerged ] && return ;;
    unmerged) [ "$state" = unmerged ] || return ;;
  esac
  ab="$(ahead_behind "$1" "$BASE")"; ahead="${ab% *}"; behind="${ab#* }"
  rem="-"
  if [ "$3" = "remote-only" ]; then rem="$1"
  elif has_remote "$2" "$REMOTE"; then rem="$REMOTE/$2"; fi
  cur="-"; [ "$2" = "$CURRENT" ] && [ "$3" = "local" ] && cur="*"
  meta="$(git log -1 --format='%cr%x09%an%x09%s' "$1" 2>/dev/null)"
  rows+="$2	$state	$ahead	$behind	$rem	$cur	$meta"$'\n'
}

while IFS= read -r b; do
  [ -n "$b" ] || continue
  [ "$b" = "$DEF" ] && continue
  [ "$REMOTE/$b" = "$BASE" ] && continue
  collect "$b" "$b" local
done < <(git for-each-ref --format='%(refname:short)' --sort=-committerdate refs/heads/)

if [ "$WANT_REMOTE" = 1 ]; then
  while IFS= read -r r; do
    b="${r#$REMOTE/}"
    [ "$b" = HEAD ] && continue
    [ "$b" = "$DEF" ] && continue
    has_local "$b" && continue
    collect "$r" "$r" remote-only
  done < <(git for-each-ref --format='%(refname:short)' --sort=-committerdate "refs/remotes/$REMOTE/")
fi

if [ "$PORCELAIN" = 1 ]; then printf '%s' "$rows"; exit 0; fi

if [ -z "$rows" ]; then
  echo "no branches to report (base: $BASE)"
  exit 0
fi

w=6
while IFS=$'\t' read -r name _ _ _ _ _ _ _ _; do
  [ ${#name} -gt $w ] && w=${#name}
done <<< "$(printf '%s' "$rows")"

echo "${C_B}base:${C_0} $BASE   ${C_DIM}(ahead/behind are counted against it)${C_0}"
echo
printf "  %-${w}s  %-9s  %-7s  %-18s  %s\n" BRANCH STATE "A/B" LAST AUTHOR
m=0; s=0; u=0
while IFS=$'\t' read -r name state ahead behind rem cur when author subject; do
  [ -n "$name" ] || continue
  case "$state" in
    merged)   col="$C_GRN"; label="merged";   m=$((m+1)) ;;
    squashed) col="$C_BLU"; label="squashed"; s=$((s+1)) ;;
    *)        col="$C_YEL"; label="UNMERGED"; u=$((u+1)) ;;
  esac
  mark=" "; [ "$cur" = "*" ] && mark="*"
  printf "%s %s%-${w}s%s  %s%-9s%s  %-7s  %-18s  %s\n" \
    "$mark" "$C_B" "$name" "$C_0" "$col" "$label" "$C_0" "$ahead/$behind" "${when:0:18}" "${author:0:20}"
  rtxt="$rem"; [ "$rem" = "-" ] && rtxt="local only"
  # pad the plain text, then colour it — padding a coloured string counts the escapes
  printf "  %-${w}s  %s%-24s%s%s\n" "" "$C_DIM" "$rtxt" "${subject:0:58}" "$C_0"
done <<< "$(printf '%s' "$rows")"
echo
echo "${C_GRN}$m merged${C_0}   ${C_BLU}$s squashed into $BASE${C_0}   ${C_YEL}$u unmerged${C_0}"
[ $((m+s)) -gt 0 ] && info "delete the finished ones with: $SELF_DIR/delete-branches.py"
exit 0
