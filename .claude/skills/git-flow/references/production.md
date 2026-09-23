# The production mirror

`gitflow.sh production` builds a **sanitized snapshot branch** — the repo as your company's
GitLab should see it — and pushes it to a second remote. It is a mirror, not a rewrite of
history, which is what makes it safe to run repeatedly.

```
main (private)                production (mirrored)
  ├ .claude/                    ─┐  excluded
  ├ prompts/                    ─┤
  ├ CLAUDE.md                   ─┘
  ├ src/**  with comments        ├ src/**  comments stripped
  └ 400 commits, Claude trailers └ N release snapshots, your identity, orphan history
```

## How it runs

1. `git archive <source>` exports the **tracked** tree of the source branch (default
   `branch.default`) into a temp directory. Untracked and gitignored files never appear.
2. Every `production.exclude` entry is deleted. A pattern without `/` matches by name at any
   depth (`.claude`, `prompts`, `CLAUDE.md`); a pattern with `/` is a path glob from the
   root (`docs/internal/*`).
3. `sanitize.py` strips comments per `production.comments`.
4. `production.verifyWith` (falling back to `gates.commands`) runs **inside the sanitized
   tree**, with the repo's `node_modules` symlinked in so `npm run typecheck` works. A
   failure aborts before anything is committed.
5. `production.audit` greps the finished tree for each term and reports what is left.
6. The tree is written with `git write-tree` + `git commit-tree` and the branch ref is
   updated directly. **Your working tree, index, HEAD and source branch are never touched** —
   this is safe to run mid-work, and there is no checkout to get stuck in.
7. It pushes only if `production.push` is true or `--push` was passed.

The first run creates an **orphan** commit, so the mirror shares no history with `main`:
the server sees N release snapshots authored by `identity`, never your internal commit
messages, branch names or `Co-Authored-By` trailers. Later runs commit on top of the
previous production commit, so the remote fast-forwards and never needs a force push. If
the sanitized tree is identical to the last snapshot, it says so and does nothing.

## Comment modes

`production.comments.mode`:

| mode | behaviour |
|---|---|
| `off` | no comment is touched |
| `marked` *(default)* | removes only comments matching a `markers` regex — `claude`, `anthropic`, `ai-generated`, `co-authored-by: claude`, `todo(claude)` |
| `all` | removes every comment **except** those matching a `keep` regex |

`keep` wins over everything, and its defaults protect the comments that are actually
load-bearing: shebangs, `eslint-disable`, `@ts-expect-error`, `prettier-ignore`,
`biome-ignore`, `istanbul ignore`, `sourceMappingURL`, `@license` / `SPDX` / copyright
headers, `# noqa`, `# type: ignore`, `# fmt: off`, `#region`, and any `/** … */` JSDoc block
(a `/** @type {X} */` cast changes the meaning of the code, so removing it is not cosmetic).

`marked` is the default because it cannot damage a comment you wrote yourself. If what you
want is "no comments in the shipped code at all", set `"mode": "all"` — and then keep
`verifyWith` populated, because that is what proves the stripped tree still compiles.

### What the stripper will and will not do

It only ever *deletes* comment text; it never rewrites code. Each language is scanned with a
real state machine, so these are all handled correctly:

- `"https://x.com//y"` — a `//` inside a string is not a comment
- `const re = /https:\/\//g;` — a regex literal is not a comment, and `a / b / c` is division
- `` `a ${b /* x */ + "//y"} c` `` — template literals, including `${}` interpolation
- `{/* comment */}` alone on a JSX line — the whole line goes, not just the comment
- Python docstrings and `"# not a comment"` strings are left alone
- Shell/YAML/TOML: only whole-line `#` comments, never trailing ones (quoting there is too
  varied to touch safely), and never the shebang

A file whose scan raises is left byte-for-byte untouched and reported on stderr, so a
scanner bug cannot silently corrupt a released file. Supported extensions:
`.ts .tsx .mts .cts .js .jsx .mjs .cjs .go .java .kt .swift .cs .c .h .cc .cpp .hpp
.css .scss .less .py .sh .bash .zsh .yml .yaml .toml`. Set `comments.extensions` to a
subset to narrow it; anything else is never opened.

## What it does *not* hide

Worth checking once, by hand, before the first push:

- **Prose you wrote in shipped files.** A README or code comment that mentions the AI
  workflow is only caught if it matches a marker or `audit` term.
- **`package.json` and config leftovers** — a script like `"prompts:build"`, a dependency
  only the private tooling needs, a `.gitignore` line naming `prompts/`.
- **File names and structure.** A directory called `ai-generated/` still ships unless you
  exclude it.
- **The `production` branch itself** is local. Anyone with access to *your* repo sees both.
- **Nothing is retroactive.** If `.claude/` was pushed to GitLab before this existed, it is
  still in that server's history; removing it there is a separate, deliberate operation.

The `production.audit` list (default `claude`, `anthropic`) exists for exactly this: it
greps the finished tree and prints every file still containing each term. Treat a non-empty
audit as a stop sign, and add your own terms — a project codename, an internal hostname.

## Configuration

```jsonc
"production": {
  "enabled": false,
  "branch": "production",              // local branch holding the snapshots
  "source": null,                      // null → branch.default
  "onFinish": false,                   // true → `finish` syncs the mirror after tagging
  "remote": {"name": "gitlab", "branch": "main"},   // pushes production:main
  "exclude": [".claude", "prompts", "CLAUDE.md", ".mcp.json", "AGENTS.md"],
  "comments": {"mode": "marked", "markers": [...], "keep": [...],
               "extensions": null, "skipDirs": [...]},
  "message": "chore(release): {date}", // {date} {tag} {source} {short}
  "verifyWith": null,                  // null → gates.commands
  "audit": ["claude", "anthropic"],
  "push": false                        // false → prints the push command instead
}
```

Set up the remote once:

```bash
git remote add gitlab git@gitlab.company.com:team/app.git
```

Then, for a real project:

```jsonc
"production": {
  "enabled": true, "branch": "production", "onFinish": true,
  "remote": {"name": "gitlab", "branch": "main"},
  "exclude": [".claude", "prompts", "CLAUDE.md"],
  "comments": {"mode": "all"},
  "message": "chore(release): {tag}",
  "verifyWith": ["npm run typecheck", "npm run build"],
  "push": true
}
```

## Usage

```bash
bash scripts/gitflow.sh production --dry-run   # show what would change; commits nothing
bash scripts/gitflow.sh production             # build the snapshot, print the push command
bash scripts/gitflow.sh production --push      # build and push
bash scripts/gitflow.sh production --no-push   # build, even when production.push is true
```

Review a snapshot before it leaves the machine with `git log -1 -p production`, or compare
two with `git diff production~1 production`.
