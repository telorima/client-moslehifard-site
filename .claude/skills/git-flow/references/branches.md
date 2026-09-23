# Branch housekeeping scripts

Three scripts for the end of a feature and the cleanup that follows. They are written
for **you to run in a terminal**, not for a model to drive: every one of them is
deterministic, so paying a model to do the same work is paying for nothing.

They depend on `git` and `bash` only. `jq` is optional — it is used to honour
`.claude/git-flow.json` when present, and skipped silently when it is not, so the same
scripts work in a Node repo, a Django repo, a Go repo or an empty one.

## Installing them on PATH

```bash
bash .claude/skills/git-flow/scripts/install-branch-tools.sh        # → ~/.local/bin
bash .claude/skills/git-flow/scripts/install-branch-tools.sh --dir /usr/local/bin
bash .claude/skills/git-flow/scripts/install-branch-tools.sh --uninstall
```

The symlinks are named `git-merge-to-main`, `git-branch-status` and
`git-delete-branches`. Git runs any `git-foo` found on PATH as the subcommand `git foo`,
so after installing:

```bash
git branch-status
git merge-to-main
git delete-branches
```

They are symlinks, so editing a script in the skill folder updates the installed command
with no reinstall. Without installing, call them by path from anywhere inside any repo —
each one locates the repository root itself.

## What "merged" means here

`git branch --merged` answers one question: is the branch tip an ancestor of the base.
That is false for every branch that was squash-merged or rebase-merged, which is how most
PRs land, so it reports finished branches as unfinished and you keep them forever.

These scripts answer three ways instead:

| State | Meaning | How it is decided |
| :--- | :--- | :--- |
| `merged` | the tip is an ancestor of the base | `git merge-base --is-ancestor` |
| `squashed` | the *content* is in the base already, through a squash or rebase merge | the branch's whole tree is replayed as one commit on the merge base, then `git cherry` asks whether the base already has an equivalent patch |
| `unmerged` | carries work the base does not have | neither of the above |

`merged` and `squashed` are both safe to delete; `unmerged` is not, and every script says
so before touching it. The replay creates one dangling commit object, which git garbage
collects — nothing is written to a ref.

## `branch-status.sh` — what is finished and what is not

Read-only. It never writes a ref, so it is safe to run anywhere at any time.

```bash
git branch-status                  # every local branch except the default
git branch-status --unmerged       # only what still carries work
git branch-status --merged         # only what is safe to delete
git branch-status --remote         # include remote branches with no local copy
git branch-status --against dev    # judge against something other than the default
git branch-status --porcelain      # tab-separated, for scripts
```

Each branch gets its state, ahead/behind counts against the base, its remote counterpart
(or `local only`), the age and author of its last commit, and that commit's subject. The
summary line counts the three states.

`--porcelain` emits one tab-separated line per branch:
`name · state · ahead · behind · remote · current · when · author · subject`.
`delete-branches.py` consumes exactly this, which is why the merge detection lives in one
place and not in two.

## `merge-to-main.sh` — finish a branch in one command

Merges the current branch into the default branch, pushes it, deletes the branch locally,
and deletes it on the remote — asking before each of the last three.

```bash
git merge-to-main                  # ask at every step
git merge-to-main -y               # answer yes to all of them
git merge-to-main --dry-run        # print the plan, change nothing
git merge-to-main --squash         # squash instead of --no-ff
git merge-to-main --ff             # fast-forward only, refuse otherwise
git merge-to-main --keep           # merge but keep the branch
git merge-to-main --keep-remote    # delete locally, leave the remote branch alone
git merge-to-main --no-push        # merge locally, push nothing
git merge-to-main --into dev       # merge somewhere other than the default branch
```

The default branch comes from `branch.default` in `.claude/git-flow.json`, else
`origin/HEAD`, else the first of `main`, `master`, `trunk` that exists. The strategy
comes from `merge.strategy`, default `--no-ff`.

What it refuses to do:

- run on the default branch, or with a detached HEAD
- run with a dirty working tree — it prints `git status --short` and stops
- delete a branch whose work is not in the base; if the merge somehow left it `unmerged`
  it keeps the branch and exits non-zero
- continue after a conflict: the merge is aborted, you are put back on your branch, and
  the message tells you to rebase

A squash merge is committed as `chore(<branch-tail>): squash merge <branch> into <base>`,
which is conventional-commit shaped so a `commit-msg` hook accepts it; `-m "…"` overrides.
Because a squash leaves no ancestry, the branch is deleted with `-D` — the state is
recomputed after the merge so `-D` is used only where `-d` legitimately cannot work.

## `delete-branches.py` — a checklist of branches to delete

```bash
git delete-branches                # interactive checklist
git delete-branches --merged       # start with every finished branch ticked
git delete-branches --all          # start with everything ticked
git delete-branches --dry-run      # print the git commands, run none of them
git delete-branches -y --merged    # no questions: delete every finished branch
git delete-branches --remote       # delete on the remote too, without asking
git delete-branches --no-remote    # never touch the remote
git delete-branches --against dev  # judge merged/unmerged against another ref
```

The checklist runs on the alternate screen, so your scrollback comes back untouched:

| Key | Does |
| :--- | :--- |
| `↑` `↓` / `k` `j` | move |
| `space` | tick or untick the branch under the cursor |
| `a` | tick all, or untick all when everything is ticked |
| `m` | tick exactly the merged and squashed ones |
| `enter` | confirm the selection |
| `q` / `esc` | abort — nothing is deleted |

Every row shows the branch's state, its ahead/behind counts and whether it has a remote
counterpart, so you are never ticking a name with no context.

After confirming, it prints what it is about to do, then asks twice: once to delete the
local branches, and — only if any of them exists on the remote — once more before
`git push --delete`. Selecting anything unmerged adds a third gate: you must type
`delete`, because force-deleting is the one step here that can lose work.

Ticking the branch you are standing on is allowed: it checks out the base branch first,
and refuses if the working tree is dirty. The default branch itself is never listed.

Only the Python standard library is used — no pip install, no virtualenv, nothing to add
to a project that has its own stack.

## Non-interactive use

Everything works in a script or a CI job. With no terminal attached, the checklist is
skipped and the flags decide; with no preselection flag and no terminal, the script exits
rather than guessing. The usual weekly sweep:

```bash
git fetch --prune && git delete-branches -y --merged --remote
```
