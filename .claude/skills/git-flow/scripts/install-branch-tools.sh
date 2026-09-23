#!/usr/bin/env bash
# install-branch-tools.sh — put the branch scripts on PATH so they work in every
# repo, whatever the stack, without typing the skill's path.
#
# The links are named git-* on purpose: git treats any `git-foo` on PATH as the
# subcommand `git foo`, so after installing you get
#
#     git branch-status        git merge-to-main        git delete-branches
#
#   install-branch-tools.sh                 link into ~/.local/bin
#   install-branch-tools.sh --dir /usr/local/bin
#   install-branch-tools.sh --uninstall
set -uo pipefail
SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

DIR="${HOME}/.local/bin"; MODE=install
while [ $# -gt 0 ]; do
  case "$1" in
    --dir)       DIR="${2:-}"; shift ;;
    --uninstall) MODE=uninstall ;;
    -h|--help)   awk 'NR>1 && /^#/ {sub(/^# ?/, ""); print; next} NR>1 {exit}' "$0"; exit 0 ;;
    *) echo "unknown flag '$1'" >&2; exit 1 ;;
  esac; shift
done

link() { # $1 = script, $2 = command name
  local dest="$DIR/$2"
  if [ "$MODE" = uninstall ]; then
    [ -L "$dest" ] && { rm -f "$dest"; echo "removed $dest"; } || echo "not installed: $dest"
    return
  fi
  ln -sfn "$SELF_DIR/$1" "$dest" || { echo "could not link $dest" >&2; return 1; }
  chmod +x "$SELF_DIR/$1"
  echo "$dest -> $1"
}

[ "$MODE" = install ] && { mkdir -p "$DIR" || exit 1; }
link merge-to-main.sh   git-merge-to-main
link branch-status.sh   git-branch-status
link delete-branches.py git-delete-branches

[ "$MODE" = uninstall ] && exit 0
case ":$PATH:" in
  *":$DIR:"*) echo; echo "ready — try 'git branch-status' in any repository" ;;
  *) echo; echo "$DIR is not on PATH. add to ~/.zshrc:"; echo "  export PATH=\"$DIR:\$PATH\"" ;;
esac
