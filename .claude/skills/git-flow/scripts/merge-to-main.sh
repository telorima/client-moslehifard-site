#!/usr/bin/env bash
# merge-to-main.sh — merge the current branch into the default branch, push it,
# then delete the branch locally and on the remote. The whole end-of-feature
# ritual in one command, with no model in the loop.
#
#   merge-to-main.sh                 merge, then ask about push and deletions
#   merge-to-main.sh -y              answer yes to every question
#   merge-to-main.sh --dry-run       print the plan, change nothing
#   merge-to-main.sh --squash        squash merge instead of --no-ff
#   merge-to-main.sh --ff            fast-forward only
#   merge-to-main.sh --keep          keep the branch after merging
#   merge-to-main.sh --keep-remote   delete locally, leave the remote branch
#   merge-to-main.sh --no-push       do not push the default branch
#   merge-to-main.sh --into dev      merge into something other than the default
#   merge-to-main.sh -m "msg"        message for the squash commit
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

STRATEGY=""; DRY=0; KEEP=0; KEEP_REMOTE=0; PUSH=ask; INTO=""; MSG=""; ASSUME_YES=0
while [ $# -gt 0 ]; do
  case "$1" in
    -y|--yes)      ASSUME_YES=1 ;;
    -n|--dry-run)  DRY=1 ;;
    --squash)      STRATEGY=squash ;;
    --ff)          STRATEGY=ff ;;
    --no-ff)       STRATEGY=no-ff ;;
    --keep)        KEEP=1 ;;
    --keep-remote) KEEP_REMOTE=1 ;;
    --no-push)     PUSH=no ;;
    --push)        PUSH=yes ;;
    --into)        INTO="${2:-}"; shift ;;
    -m|--message)  MSG="${2:-}"; shift ;;
    -h|--help)     helptext; exit 0 ;;
    *) die "unknown flag '$1' — run with --help" ;;
  esac; shift
done

REMOTE="$(remote_name)"
DEF="${INTO:-$(default_branch)}"
BR="$(git branch --show-current)"
[ -n "$STRATEGY" ] || STRATEGY="$(cfg .merge.strategy no-ff)"
if [ -z "$MSG" ]; then
  # conventional-commit shaped, because the project may have a commit-msg hook:
  # the scope is the branch's last segment, kebab-cased
  SCOPE="$(printf '%s' "${BR##*/}" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]\+/-/g; s/^-//; s/-$//')"
  [ -n "$SCOPE" ] || SCOPE=merge
  MSG="chore($SCOPE): squash merge $BR into $DEF"
fi

[ -n "$BR" ] || die "HEAD is detached — check out a branch first"
[ "$BR" = "$DEF" ] && die "already on $DEF — there is nothing to merge"
has_local "$DEF" || has_remote "$DEF" "$REMOTE" || die "no branch '$DEF' locally or on $REMOTE"
tree_clean || { git status --short; die "working tree is dirty — commit or stash first"; }

HAS_REMOTE_BR=0; has_remote "$BR" "$REMOTE" && HAS_REMOTE_BR=1
DEF_HAS_REMOTE=0; has_remote "$DEF" "$REMOTE" && DEF_HAS_REMOTE=1

rdesc="$REMOTE"; git remote get-url "$REMOTE" >/dev/null 2>&1 || rdesc="$REMOTE (not configured — local only)"
echo "${C_B}$BR${C_0} -> ${C_B}$DEF${C_0}   strategy: $STRATEGY   remote: $rdesc"
if has_local "$DEF"; then
  ab="$(ahead_behind "$BR" "$DEF")"
  echo "${C_DIM}$BR is ${ab% *} ahead / ${ab#* } behind $DEF${C_0}"
  git --no-pager log --oneline --no-decorate "$DEF..$BR" 2>/dev/null | head -20
fi

if [ "$DRY" = 1 ]; then
  echo
  echo "${C_B}dry run — nothing will change${C_0}"
  echo "  git checkout $DEF"
  [ "$DEF_HAS_REMOTE" = 1 ] && echo "  git pull --ff-only $REMOTE $DEF"
  case "$STRATEGY" in
    ff)     echo "  git merge --ff-only $BR" ;;
    squash) echo "  git merge --squash $BR && git commit -m \"$MSG\"" ;;
    *)      echo "  git merge --no-ff --no-edit $BR" ;;
  esac
  [ "$PUSH" != no ] && [ "$DEF_HAS_REMOTE" = 1 ] && echo "  git push $REMOTE $DEF"
  if [ "$KEEP" = 0 ]; then
    echo "  git branch -d $BR   ($(branch_state "$BR" "$DEF" 2>/dev/null))"
    [ "$HAS_REMOTE_BR" = 1 ] && [ "$KEEP_REMOTE" = 0 ] && echo "  git push $REMOTE --delete $BR"
  fi
  exit 0
fi

echo
confirm "merge $BR into $DEF?" y || { echo "aborted"; exit 1; }

git checkout "$DEF" || die "could not check out $DEF"
# Anything that fails from here leaves you on $DEF, so say so rather than
# letting the next command run somewhere unexpected.
restore() { git checkout "$BR" >/dev/null 2>&1 && echo "back on $BR"; }

if [ "$DEF_HAS_REMOTE" = 1 ]; then
  git pull --ff-only "$REMOTE" "$DEF" || { warn "could not fast-forward $DEF from $REMOTE — merging the local $DEF as it is"; }
fi

case "$STRATEGY" in
  ff)     git merge --ff-only "$BR" || { restore; die "not a fast-forward — rebase $BR or use --no-ff"; } ;;
  squash) git merge --squash "$BR" || { git merge --abort 2>/dev/null; restore; die "squash merge failed"; }
          # the squash is already staged on $DEF here, so a failed commit must not
          # be followed by a checkout that would carry it back to the branch
          git commit -m "$MSG" \
            || die "squash commit failed — the squash is staged on $DEF: commit it, or 'git reset --hard $DEF@{1}'" ;;
  *)      git merge --no-ff --no-edit "$BR" || { git merge --abort 2>/dev/null; restore; die "merge conflicted — resolve on $DEF, or 'git checkout $BR' and rebase"; } ;;
esac
echo "${C_GRN}merged $BR into $DEF ($STRATEGY)${C_0}"
git --no-pager log -1 --oneline --no-decorate

if [ "$PUSH" != no ] && [ "$DEF_HAS_REMOTE" = 1 ]; then
  if [ "$PUSH" = yes ] || confirm "push $DEF to $REMOTE?" y; then
    git push "$REMOTE" "$DEF" || warn "push failed — $DEF is merged locally, push it yourself"
  fi
fi

[ "$KEEP" = 1 ] && { echo "keeping $BR (--keep)"; exit 0; }

# A squash merge leaves no ancestry, so -d refuses; -D is correct there and only
# there, which is why the state is recomputed instead of always forcing.
case "$(branch_state "$BR" "$DEF")" in
  merged)   git branch -d "$BR" && echo "${C_GRN}deleted local $BR${C_0}" ;;
  squashed) git branch -D "$BR" && echo "${C_GRN}deleted local $BR (squashed)${C_0}" ;;
  *)        warn "$BR still has commits that are not in $DEF — not deleting it"; exit 1 ;;
esac

if [ "$HAS_REMOTE_BR" = 1 ] && [ "$KEEP_REMOTE" = 0 ]; then
  if confirm "delete $REMOTE/$BR as well?" y; then
    git push "$REMOTE" --delete "$BR" && echo "${C_GRN}deleted $REMOTE/$BR${C_0}"
  fi
fi
exit 0
