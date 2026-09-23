# `.claude/git-flow.json`

Resolution order, each layer deep-merged over the previous (arrays replace wholesale):

1. built-in defaults (below)
2. `~/.claude/git-flow.json` — your cross-project defaults
3. `<repo>/.claude/git-flow.json`, or `<repo>/.claude/git-commit-flow.json` if that is the
   name already in use

Every field is optional; omit anything you want inherited. `bash scripts/gitflow.sh init`
writes a starter file seeded from the repo's own git config, `bash scripts/gitflow.sh config`
prints the resolved result.

## Full file with defaults

```jsonc
{
  "identity": {
    "name":  null,              // null → whatever git config says
    "email": null               // applied per-commit via `git -c`, repo config untouched
  },

  "commitlint": {
    "enforce": true,            // false → header shape is not checked at all
    "types": ["feat","fix","docs","style","refactor","perf","test","chore"],
    "scopeRequired": true,      // false → `feat: subject` and `feat!: subject` also pass
    "headerMaxLength": 100
  },

  "message": {
    "body": "auto",             // "auto" | true (always write a why-first body) | false (header only)
    "coAuthorClaude": false     // true → append Co-Authored-By: Claude; false → strip it if present
  },

  "branch": {
    "default": "main",          // the integration branch: merge target, never committed to directly
    "protect": true             // true → `commit` refuses to run while on `default`
  },

  "remote": {
    "name": "origin",
    "autoPush": false           // true → `finish` pushes the branch (and tags, if tag.push)
  },

  "merge": {
    "auto": false,              // true → `finish` merges the current branch into branch.default
    "strategy": "no-ff",        // "no-ff" | "ff" | "squash"
    "deleteBranch": false       // true → delete the merged branch locally
  },

  "tag": { /* see below */ },

  "production": { /* sanitized mirror branch — see references/production.md */
    "enabled": false
  },

  "gates": {
    "commands": [],             // e.g. ["npm run typecheck", "npm run lint"] — run by `finish`
    "runBeforeEachCommit": false // true → also run them before every commit (expensive)
  }
}
```

`gates.commands` are shell strings run from the repo root. Output is swallowed unless a
command fails, in which case its last 40 lines are shown and the flow stops. Leaving the
array empty (the default) is the deliberate cheap path: commitlint is the enforcement,
CI is the gate.

## Tag convention

```jsonc
"tag": {
  "enabled": false,                 // master switch; nothing is ever tagged while false
  "pattern": "v{major}.{minor}",    // the convention — see grammar below
  "bump":    "minor",               // which component `finish` increments
  "start":   "v0.1",                // used when no existing tag matches `pattern`
  "next":    null,                  // one-shot override: use this exact tag, then self-clear
  "annotated": true,                // true → `git tag -a`; false → lightweight
  "message": "{tag}",               // annotation message; {tag} is substituted
  "push":    true                   // push tags when remote.autoPush is on
}
```

### Pattern grammar

A pattern is literal text with `{component}` placeholders. Components are named
`major`, `minor`, `patch` (any subset, in any order, with any literals around them),
and `{name:N}` zero-pads to N digits.

| Pattern | `bump` | Produces |
|---|---|---|
| `v{major}.{minor}` | `minor` | `v0.1` → `v0.2` → … → `v0.10` → `v0.11` |
| `v{major}.{minor}` | `major` | `v0.7` → `v1.0` |
| `v{major}.{minor}.{patch}` | `patch` | `v1.4.2` → `v1.4.3` |
| `release-v{major}.{minor}.{patch}` | `patch` | `release-v1.1.1` → `release-v1.1.2` |
| `{major}.{minor:2}` | `minor` | `2.08` → `2.09` |
| `sprint-{minor}` | `minor` | `sprint-14` → `sprint-15` |

### How the next tag is computed

1. If `tag.next` is set, that string is used verbatim, then written back to `null` in the
   project config file (the file becomes dirty — commit that change).
2. Otherwise every existing tag matching `pattern` is parsed, the numerically highest one
   wins, the `bump` component is incremented and every component to its **right** resets
   to `0` (leading zeros are read as decimal, never octal).
3. If no tag matches the pattern, `tag.start` is used.

Because matching is by pattern, tags in a *different* convention are invisible — that is
what makes convention changes clean.

### Changing convention mid-life

- **Same pattern, jump the number** (`v0.9` → `v1.0` for the production release): set
  `"next": "v1.0"` once. The next `finish` uses it, clears it, and `v1.1`, `v1.2` follow
  from the normal `minor` bump.
- **New pattern** (`v{major}.{minor}` → `release-v{major}.{minor}.{patch}`): change
  `pattern`, `bump` and `start` together. Old `v*` tags no longer match, so `start` seeds
  the new series — e.g. `"start": "release-v1.1.0"`.
- **Stop tagging for a while**: `"enabled": false`. History is untouched; re-enabling picks
  up from the highest matching tag.

`finish` never tags twice: if HEAD already carries a tag matching the pattern, or the
computed tag name already exists, it says so and moves on.

## Per-project examples

Solo project, tags every release, pushes itself:

```json
{
  "identity": {"name": "Amirhossein", "email": "amirclashroyal09@gmail.com"},
  "message": {"body": "auto", "coAuthorClaude": false},
  "branch": {"default": "main"},
  "remote": {"autoPush": true},
  "merge": {"auto": true, "strategy": "no-ff", "deleteBranch": true},
  "tag": {"enabled": true, "pattern": "v{major}.{minor}", "bump": "minor", "start": "v0.1"}
}
```

Same project, also mirrored to the company GitLab without `.claude`, `prompts` or comments
(see [`production.md`](production.md) for every field):

```json
{
  "production": {
    "enabled": true,
    "onFinish": true,
    "remote": {"name": "gitlab", "branch": "main"},
    "exclude": [".claude", "prompts", "CLAUDE.md"],
    "comments": {"mode": "all"},
    "verifyWith": ["npm run typecheck", "npm run build"],
    "push": true
  }
}
```

Team repo with no commitlint and no tagging — messages stay free-form, nothing is pushed:

```json
{
  "commitlint": {"enforce": false},
  "branch": {"default": "develop"},
  "remote": {"name": "upstream", "autoPush": false},
  "merge": {"auto": false},
  "tag": {"enabled": false}
}
```
