# Installing enforcement in a repo

Only on request. Install **commitlint plus a `commit-msg` hook** — nothing else. No
lint-staged, no pre-commit formatting, no pre-push gate: those belong to CI, and running
them locally per commit is what makes a commit session expensive.

## Node projects

```bash
npm i -D husky @commitlint/cli @commitlint/config-conventional
npx husky init                      # creates .husky/ and the prepare script
rm -f .husky/pre-commit             # husky init writes a test hook; we don't want it
printf 'npx --no-install commitlint --edit "$1"\n' > .husky/commit-msg
```

`commitlint.config.js`, mirroring `.claude/git-flow.json` so the hook and the skill agree:

```js
module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'header-max-length': [2, 'always', 100],
    'type-enum': [2, 'always', ['feat','fix','docs','style','refactor','perf','test','chore']],
    'scope-empty': [2, 'never'],        // the deliberate, non-default rule
    'scope-case': [2, 'always', 'kebab-case'],
    'subject-case': [2, 'always', ['sentence-case', 'lower-case']],
  },
};
```

`"prepare": "husky"` in `package.json` makes the hook self-install on every clone.

Verify, then delete the empty commits (or fold the setup into the passing one):

```bash
git commit -m "bad message" --allow-empty                       # must be REJECTED
git commit -m "chore(repo): add commit tooling" --allow-empty   # must pass
```

## Non-Node projects

No dependency needed — a hook that mirrors the same rules:

```bash
mkdir -p .githooks && cat > .githooks/commit-msg <<'SH'
#!/bin/sh
grep -qE '^(feat|fix|docs|style|refactor|perf|test|chore)\([a-z0-9-]+\): .{1,90}$' "$1" && exit 0
echo "commit message must be: type(scope): subject" >&2; exit 1
SH
chmod +x .githooks/commit-msg
git config core.hooksPath .githooks
```

Python repos that already use the pre-commit framework can add `commitizen`'s
`commit-msg` hook instead.

## Keeping the two in sync

`commitlint.types`, `scopeRequired` and `headerMaxLength` in `.claude/git-flow.json` must
match the commitlint config. `gitflow.sh commit` checks its own copy first (cheap, no
subprocess) and then defers to real commitlint when `node_modules/@commitlint` exists, so a
mismatch shows up as a message the script accepts and the hook rejects.
