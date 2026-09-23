#!/usr/bin/env python3
"""Strip comments from a staged production tree, per `production.comments` config.

Only ever DELETES comment text. Never rewrites code. A file whose scan raises is
left byte-for-byte untouched and reported, so a scanner bug can never silently
corrupt a released file.

    sanitize.py --root DIR --config FILE [--dry-run]
"""
import argparse, json, os, re, sys

# ------------------------------------------------------------------ scanners --
# Each returns [(start, end, kind)] char spans of comments in `src`.

C_KEYWORDS_BEFORE_REGEX = {
    "return", "typeof", "instanceof", "in", "of", "new", "delete", "void",
    "case", "do", "else", "yield", "await", "throw",
}
REGEX_OK_AFTER = set("(,=:[!&|?{};+-*%~^<>\n")


def _skip_quoted(src, i, quote, escapes=True):
    n = len(src)
    i += 1
    while i < n:
        c = src[i]
        if escapes and c == "\\":
            i += 2
            continue
        if c == quote:
            return i + 1
        if quote in "\"'" and c == "\n":  # unterminated single-line string
            return i
        i += 1
    return n


def _skip_template(src, i):
    """Backtick template literal, including nested ${ ... } with its own strings."""
    n = len(src)
    i += 1
    while i < n:
        c = src[i]
        if c == "\\":
            i += 2
            continue
        if c == "`":
            return i + 1
        if c == "$" and i + 1 < n and src[i + 1] == "{":
            depth = 1
            i += 2
            while i < n and depth:
                d = src[i]
                if d in "\"'":
                    i = _skip_quoted(src, i, d)
                    continue
                if d == "`":
                    i = _skip_template(src, i)
                    continue
                if d == "{":
                    depth += 1
                elif d == "}":
                    depth -= 1
                i += 1
            continue
        i += 1
    return n


def _regex_allowed(src, i, prev_sig):
    if prev_sig == "":
        return True
    if prev_sig in REGEX_OK_AFTER:
        return True
    if prev_sig.isalnum() or prev_sig in "_$)]":
        j = i - 1
        while j >= 0 and src[j].isspace():
            j -= 1
        k = j
        while k >= 0 and (src[k].isalnum() or src[k] == "_"):
            k -= 1
        return src[k + 1 : j + 1] in C_KEYWORDS_BEFORE_REGEX
    return False


def _skip_regex(src, i):
    n = len(src)
    i += 1
    in_class = False
    while i < n:
        c = src[i]
        if c == "\\":
            i += 2
            continue
        if c == "\n":
            return -1  # not a regex after all
        if c == "[":
            in_class = True
        elif c == "]":
            in_class = False
        elif c == "/" and not in_class:
            return i + 1
        i += 1
    return -1


def scan_cfam(src, regex_literals=True, line_comments=True):
    spans, i, n, prev = [], 0, len(src), ""
    while i < n:
        c = src[i]
        if line_comments and c == "/" and i + 1 < n and src[i + 1] == "/":
            j = src.find("\n", i)
            j = n if j < 0 else j
            spans.append((i, j, "line"))
            i = j
            continue
        if c == "/" and i + 1 < n and src[i + 1] == "*":
            j = src.find("*/", i + 2)
            j = n if j < 0 else j + 2
            spans.append((i, j, "block"))
            i = j
            continue
        if c in "\"'":
            i = _skip_quoted(src, i, c)
            prev = c
            continue
        if c == "`":
            i = _skip_template(src, i)
            prev = c
            continue
        if c == "/" and regex_literals and _regex_allowed(src, i, prev):
            j = _skip_regex(src, i)
            if j > 0:
                i = j
                prev = "/"
                continue
        if not c.isspace():
            prev = c
        elif c == "\n":
            prev = prev if prev in ",([{=:;+-*&|?" else prev
        i += 1
    return spans


def scan_python(src):
    spans, i, n = [], 0, len(src)
    while i < n:
        c = src[i]
        if c in "\"'":
            if src[i : i + 3] in ('"""', "'''"):
                q = src[i : i + 3]
                j = src.find(q, i + 3)
                i = n if j < 0 else j + 3
                continue
            i = _skip_quoted(src, i, c)
            continue
        if c == "#":
            j = src.find("\n", i)
            j = n if j < 0 else j
            spans.append((i, j, "line"))
            i = j
            continue
        i += 1
    return spans


def scan_hash_lines(src):
    """Shell/YAML/TOML: whole-line `#` comments only. Trailing ones are left
    alone — quoting rules there are too varied to touch safely."""
    spans, pos = [], 0
    for line in src.splitlines(keepends=True):
        stripped = line.lstrip()
        if stripped.startswith("#") and not stripped.startswith("#!"):
            spans.append((pos, pos + len(line.rstrip("\n")), "line"))
        pos += len(line)
    return spans


SCANNERS = {
    ".ts": scan_cfam, ".tsx": scan_cfam, ".mts": scan_cfam, ".cts": scan_cfam,
    ".js": scan_cfam, ".jsx": scan_cfam, ".mjs": scan_cfam, ".cjs": scan_cfam,
    ".go": lambda s: scan_cfam(s, regex_literals=False),
    ".java": lambda s: scan_cfam(s, regex_literals=False),
    ".kt": lambda s: scan_cfam(s, regex_literals=False),
    ".swift": lambda s: scan_cfam(s, regex_literals=False),
    ".cs": lambda s: scan_cfam(s, regex_literals=False),
    ".c": lambda s: scan_cfam(s, regex_literals=False),
    ".h": lambda s: scan_cfam(s, regex_literals=False),
    ".cc": lambda s: scan_cfam(s, regex_literals=False),
    ".cpp": lambda s: scan_cfam(s, regex_literals=False),
    ".hpp": lambda s: scan_cfam(s, regex_literals=False),
    ".css": lambda s: scan_cfam(s, regex_literals=False, line_comments=False),
    ".scss": lambda s: scan_cfam(s, regex_literals=False),
    ".less": lambda s: scan_cfam(s, regex_literals=False),
    ".py": scan_python,
    ".sh": scan_hash_lines, ".bash": scan_hash_lines, ".zsh": scan_hash_lines,
    ".yml": scan_hash_lines, ".yaml": scan_hash_lines, ".toml": scan_hash_lines,
}

# -------------------------------------------------------------------- edit --

JSX_EMPTY = re.compile(r"^\s*\{\s*\}\s*$")


def apply_removals(src, spans):
    """Delete the given spans, then drop lines that removal emptied."""
    chars = list(src)
    line_starts = [0]
    for idx, ch in enumerate(src):
        if ch == "\n":
            line_starts.append(idx + 1)

    def line_of(pos):
        lo, hi = 0, len(line_starts) - 1
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if line_starts[mid] <= pos:
                lo = mid
            else:
                hi = mid - 1
        return lo

    touched = set()
    for a, b, _ in spans:
        touched.update(range(line_of(a), line_of(max(a, b - 1)) + 1))
        for k in range(a, b):
            if chars[k] != "\n":
                chars[k] = ""

    out_lines, cur, ln = [], [], 0
    for idx, ch in enumerate(chars):
        cur.append(ch)
        if src[idx] == "\n":
            out_lines.append(("".join(cur), ln))
            cur, ln = [], ln + 1
    if cur:
        out_lines.append(("".join(cur), ln))

    kept = []
    for text, num in out_lines:
        body = text.rstrip("\n")
        if num in touched:
            if body.strip() == "" or JSX_EMPTY.match(body):
                continue
            body = body.rstrip()
            text = body + ("\n" if text.endswith("\n") else "")
        kept.append(text)
    return "".join(kept)


def comment_text(src, span):
    return src[span[0] : span[1]]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", required=True)
    ap.add_argument("--config", required=True)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    cfg = json.load(open(args.config)).get("production", {}).get("comments", {})
    mode = cfg.get("mode", "off")
    if mode == "off":
        print("comments: mode=off, nothing stripped")
        return 0

    markers = [re.compile(p, re.I) for p in cfg.get("markers", [])]
    keeps = [re.compile(p, re.I | re.M) for p in cfg.get("keep", [])]
    exts = set(cfg.get("extensions") or SCANNERS.keys())
    skip_dirs = set(cfg.get("skipDirs") or [".git", "node_modules", "dist", "build", ".next", "vendor", "__pycache__"])

    n_files = n_removed = n_seen = 0
    changed, failed = [], []

    for dirpath, dirnames, filenames in os.walk(args.root):
        dirnames[:] = [d for d in dirnames if d not in skip_dirs]
        for fn in filenames:
            ext = os.path.splitext(fn)[1]
            if ext not in exts or ext not in SCANNERS:
                continue
            path = os.path.join(dirpath, fn)
            rel = os.path.relpath(path, args.root)
            try:
                src = open(path, encoding="utf-8").read()
            except (UnicodeDecodeError, OSError):
                continue
            try:
                spans = SCANNERS[ext](src)
            except Exception as exc:  # scanner bug → leave the file alone
                failed.append(f"{rel}: {exc}")
                continue
            n_seen += len(spans)
            drop = []
            for sp in spans:
                text = comment_text(src, sp)
                if any(k.search(text) for k in keeps):
                    continue
                if mode == "marked" and not any(m.search(text) for m in markers):
                    continue
                drop.append(sp)
            if not drop:
                continue
            try:
                out = apply_removals(src, drop)
            except Exception as exc:
                failed.append(f"{rel}: {exc}")
                continue
            n_files += 1
            n_removed += len(drop)
            changed.append(f"{rel} (-{len(drop)})")
            if not args.dry_run:
                open(path, "w", encoding="utf-8").write(out)

    verb = "would strip" if args.dry_run else "stripped"
    print(f"comments: mode={mode}, {verb} {n_removed} of {n_seen} comments in {n_files} files")
    for line in changed[:25]:
        print(f"  - {line}")
    if len(changed) > 25:
        print(f"  … and {len(changed) - 25} more files")
    for line in failed:
        print(f"  ! left untouched — {line}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
