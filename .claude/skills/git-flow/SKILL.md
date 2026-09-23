---
name: git-flow
description: 'Per-project git flow driven by .claude/git-flow.json: commitlint-shaped conventional messages, one logical change per commit, then optional tag / push / merge / sanitized production mirror, plus model-free branch housekeeping scripts. Use when committing, writing or fixing a commit message, splitting a diff into commits, tagging a release, setting up commit conventions, publishing a cleaned branch to a second remote (company GitLab) with .claude, prompts and AI comments stripped, or when finishing a branch: merging the current branch into main and deleting it, listing which branches are merged into main and which are not, or bulk-deleting branches locally and on the remote.'
version: 1.1.0
disable-model-invocation: false
---

# git-flow

`scripts/gitflow.sh` does every deterministic step (config, validation, identity, trailer,
tag math, merge, push). You only decide **what goes in each commit** and **what the message
says**. Never re-implement its work with raw git commands. Set `S` once to this skill's
`scripts/gitflow.sh` (`.claude/skills/git-flow/scripts/gitflow.sh` in a project that
copied it, or the path this file was loaded from) and reuse it:

    S=<skill-dir>/scripts/gitflow.sh

## Loop

**1. Preflight — one call, always first.**

    bash $S preflight

Prints branch, protected-branch warning, `git status --porcelain`, staged/unstaged
`--stat`, recent subjects, the resolved config, and the next tag. That is the whole
situational picture; do not follow it with more `git status` / `git log` / `git branch`.

**2. Stage one logical change.** `git add <paths>` — never a reflexive `git add -A` that
sweeps in secrets, local config or unrelated WIP. Split a big diff into a *series* of
commits: moves/renames separate from logic, contract/docs before the change implementing
them. If the preflight warned you are on the default branch, `git switch -c <type>/<topic>`.

**3. Write the message to a file**, then:

    bash $S commit -F /tmp/msg.txt

It refuses bad headers, refuses the protected branch, applies `identity`, adds or strips
the Claude trailer per config, runs the project's real commitlint when installed, and
prints how many paths are still uncommitted. Repeat 2–3 per logical change.

**4. Finish** — only when the work is complete:

    bash $S finish

Runs gates, merges to the default branch, creates the next tag, syncs the production mirror,
pushes — each step only if its config flag is on. With everything off it prints the manual push line and changes nothing.

## Message format

```
type(scope): subject

why-first prose: the problem or intent, not a restatement of the diff

- what changed, grouped by area
- ripple effects on consumers, named explicitly
```

| Part | Rule |
|---|---|
| type | from `commitlint.types` (default `feat fix docs style refactor perf test chore`) |
| scope | required by default, kebab-case, the feature area/module — not a filename |
| subject | lower-case, imperative, no trailing period, header ≤ `headerMaxLength` |
| body | per `message.body`: `auto` = only when the diff is not self-evident, `true` = always, `false` = header only |

Subjects read as a sentence fragment (`read tokens from the new data envelope`), never
`update code` and never a file list. Body lines wrap at ~72–80.

## Token budget — this skill is cheap on purpose

- `preflight` once per session, `commit` once per commit. Nothing else routine.
- Read diffs at the smallest level that answers the question: `--stat` → `--name-status`
  → `git diff --cached -- <path> | head -200`. Never a bare `git diff` of a large change,
  never `git log -p`, never `git show`.
- Never re-read a file you just wrote; never re-run `status` after a commit — `commit`
  already reports what is left.
- Batch git calls into one Bash invocation.
- Do **not** run typecheck/lint/build/test unless `gates.commands` lists them; enforcement
  is commitlint's job. Their output is the single largest token sink in a commit session.
- Detail lives in `references/`. Read a reference file only when the task is actually about
  it — never as background.

## Branch housekeeping — scripts the user runs, not you

Four scripts in `scripts/` that need no model at all. They only need git and bash (`jq`
optional, honoured when a config exists), so they run in any project on any stack.

| Command | What it does |
|---|---|
| `bash $SD/merge-to-main.sh` | merge the current branch into the default branch, push it, delete the branch locally and on the remote — each step confirmed, `-y` to skip the questions, `--dry-run` to preview |
| `bash $SD/branch-status.sh` | read-only table of every branch except the default, each marked `merged`, `squashed` or `unmerged` against it |
| `bash $SD/delete-branches.py` | an interactive checklist of branches — space toggles, `a` selects all, `m` selects the finished ones — then deletes them locally and, after a second yes/no, on the remote |
| `bash $SD/install-branch-tools.sh` | links the three onto PATH as `git merge-to-main`, `git branch-status`, `git delete-branches` |

`SD` is this skill's `scripts/` directory. Unlike `git branch --merged`, these treat a
squash-merged branch as finished; the detection is explained in `references/branches.md`.

When the user asks to merge and delete a branch, to see which branches are merged, or to
clean up branches: **run the script, or tell them the command**. Do not reimplement it
with raw git, and do not read `git branch` output back into the conversation — that is
the token cost these scripts exist to remove. Flags and semantics:
**`references/branches.md`**.

## Production mirror

When `production.enabled` is true, `bash $S production` rebuilds a sanitized mirror branch
for an external (e.g. company GitLab) remote: exports the source branch's tracked tree,
deletes `production.exclude` paths (`.claude`, `prompts`, `CLAUDE.md` …), strips comments
per `production.comments.mode`, runs the verify commands **in the sanitized tree**, audits
it for leftover terms, then commits it as one orphan-history snapshot and pushes.

- It uses git plumbing only: your working tree, HEAD, index and source branch are never
  touched, and production history carries no internal commit messages or trailers.
- **Always `bash $S production --dry-run` first** and show the user the summary. It reports
  exactly what would be removed and what the audit still finds.
- Never push unless `production.push` is true or the user asks in this turn; without it the
  script prints the push command instead.
- Do not read the sanitized tree file by file to check the strip — the audit lines and the
  verify step are the check.

Semantics, comment modes and what the mirror does *not* hide: **`references/production.md`**.

## Config

`.claude/git-flow.json` in the repo (falls back to `.claude/git-commit-flow.json`), layered
over `~/.claude/git-flow.json`, layered over built-in defaults. `bash $S init` writes a
starter file. Full field list, semantics and the tag-convention grammar
(`v{major}.{minor}`, `release-v{major}.{minor}.{patch}`, `{minor:2}` padding, `tag.next`
one-shot override): **`references/config.md`** — read it when editing config or when a tag
convention needs changing.

When asked to install enforcement in a repo (commitlint + a `commit-msg` hook, nothing
else): **`references/setup.md`**.
