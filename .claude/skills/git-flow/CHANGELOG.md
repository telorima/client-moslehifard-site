# Changelog — git-flow

Per-project git flow driven by .claude/git-flow.json: commitlint-shaped conventional messages, one logical change per commit, then optional tag / push / merge / sanitized production mirror, plus model-free branch housekeeping scripts. Use when committing, writing or fixing a commit message, splitting a diff into commits, tagging a release, setting up commit conventions, publishing a cleaned branch to a second remote (company GitLab) with .claude, prompts and AI comments stripped, or when finishing a branch: merging the current branch into main and deleting it, listing which branches are merged into main and which are not, or bulk-deleting branches locally and on the remote.

All notable changes to this skill are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); the meaning of each
number is defined in [docs/custom/skills/VERSIONING.md](../../../docs/custom/skills/VERSIONING.md).

## [Unreleased]

_Nothing yet._

## [1.1.0] — 2026-09-20

Branch housekeeping, taken away from the model. Merging a finished branch, seeing which
branches are already in `main`, and deleting the leftovers are all deterministic — paying
a model to do them is paying for nothing. They are now four scripts you run in a terminal,
in any repo, on any stack, needing only git and bash.

### Added

- `scripts/merge-to-main.sh` — merge the current branch into the default branch, push it,
  delete the branch locally and on the remote. Confirms each step; `-y` skips the
  questions, `--dry-run` prints the plan. Refuses a dirty tree, the default branch and a
  detached HEAD; aborts a conflicted merge and puts you back on your branch. `--squash`,
  `--ff`, `--keep`, `--keep-remote`, `--no-push`, `--into <ref>`, `-m <msg>`.
- `scripts/branch-status.sh` — read-only table of every branch except the default, each
  marked `merged`, `squashed` or `unmerged`, with ahead/behind counts, remote counterpart,
  and last-commit age and author. `--merged`, `--unmerged`, `--remote`, `--against <ref>`,
  `--porcelain`.
- `scripts/delete-branches.py` — an interactive checklist of branches: space toggles, `a`
  selects all, `m` selects the finished ones, enter confirms. Deletes them locally, then
  asks separately before `git push --delete`. Force-deleting unmerged work needs a typed
  confirmation; the checked-out branch is handled by switching to the base first. Standard
  library only. `--all`, `--merged`, `-y`, `--dry-run`, `--remote`/`--no-remote`.
- `scripts/install-branch-tools.sh` — symlinks the three onto PATH as `git-*`, so they
  become the git subcommands `git merge-to-main`, `git branch-status`,
  `git delete-branches`. `--dir`, `--uninstall`.
- `scripts/branch-lib.sh` — shared helpers, including the merge detection that treats a
  squash- or rebase-merged branch as finished, which `git branch --merged` does not.
- `references/branches.md` — flags, semantics and the merge-detection rationale.

### Changed

- `SKILL.md` gained a "branch housekeeping" section telling the model to run these scripts
  rather than reimplement them with raw git.
- `description` broadened so the skill fires on branch cleanup requests too.

## [1.0.0] — 2026-09-12

Baseline. The skill was already in use before per-skill versioning existed; this
entry records the shape it had when it first carried a version number, not the
history that led there — for that, read `git log -- .claude/skills/git-flow`.

### Added

- `SKILL.md` — the skill contract itself.
- `references/` — 3 files, reference documents loaded on demand.
- `scripts/` — 2 files, executable helpers.
