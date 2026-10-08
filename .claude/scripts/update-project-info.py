#!/usr/bin/env python3
"""update-project-info.py — regenerate project-info.json from a project's manifests.

Usage:
    python3 update-project-info.py [--root DIR] [--init [--force]] [--check]
                                   [--summary] [--stdout] [--quiet]

Reads a project's manifests, lockfiles and config files — never its source imports,
never the network, never a subprocess other than `git rev-parse --show-toplevel` —
and rewrites the script-owned half of `project-info.json`. The `analysis` block and
`summary.description` belong to the model and are copied across untouched.

Modes:
    --init      create the file from scratch; refuses to clobber one without --force
    (default)   refresh: regenerate every script-owned key, preserve the model's
    --check     write nothing; recompute fingerprints and report staleness
    --summary   print summary.stack and the framework list, one per line

Exit codes:
    0   success, or --check found the file current
    1   --check found the file stale, or the run was refused (nothing to refresh, or
        --init over an existing file without --force)
    2   a usage error, or an existing project-info.json that will not parse

Standard library only. Python 3.9+.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

SCRIPT_VERSION = "1.0.0"
SCHEMA_VERSION = 1
SKILL_NAME = "project-analyzer"
OUTPUT_NAME = "project-info.json"

# Ownership is per top-level key and is never negotiated at runtime: on every run the
# script regenerates each SCRIPT_OWNED key from the manifests and copies each
# MODEL_OWNED key across from the existing file without inspecting it. `summary` is
# the one mixed key, which is why it is split into two nested fields (see MIXED_KEYS).
SCRIPT_OWNED_KEYS = {
    "schemaVersion", "generatedAt", "generatedBy", "project", "workspace",
    "ecosystems", "languages", "frameworks", "dependencies", "tooling", "scripts",
    "commands", "entryPoints", "structure", "unresolved", "fingerprints",
}
MODEL_OWNED_KEYS = {"analysis"}
# key -> the nested field names inside it that the model owns
MIXED_KEYS = {"summary": ("description",)}

# Copied verbatim from .claude/skills/generate-api-docs/scripts/discover-endpoints.sh
# (the EXCLUDES array). Copied rather than imported on purpose: this script has to run
# standalone inside any project, with nothing beside it.
EXCLUDES = {
    ".git", ".claude", "node_modules", "venv", ".venv", "dist", "build",
    "__pycache__", "target", "vendor", ".next", "out", "coverage", ".turbo",
    "graphify-out",
}

DEFAULT_MAX_DEPTH = 6

# --------------------------------------------------------------------------------
# Framework table. Package name -> category. This is a lookup, never an inference: a
# dependency that is not in this table is not reported as a framework, it stays an
# ordinary dependency and its name goes into `unresolved`. Adding support for a new
# framework is a one-line edit here.
# --------------------------------------------------------------------------------
FRAMEWORKS = {
    # --- node: meta-frameworks and web frameworks
    "next": "meta-framework", "nuxt": "meta-framework", "astro": "meta-framework",
    "remix": "meta-framework", "@remix-run/react": "meta-framework",
    "react-router": "web-framework", "@sveltejs/kit": "meta-framework",
    "sveltekit": "meta-framework", "gatsby": "meta-framework",
    "@angular/core": "web-framework", "angular": "web-framework",
    # --- node: ui libraries
    "react": "ui-library", "react-dom": "ui-library", "vue": "ui-library",
    "svelte": "ui-library", "solid-js": "ui-library", "preact": "ui-library",
    "lit": "ui-library", "@builder.io/qwik": "ui-library",
    # --- node: backend
    "@nestjs/core": "backend-runtime", "express": "backend-runtime",
    "fastify": "backend-runtime", "hono": "backend-runtime", "koa": "backend-runtime",
    "elysia": "backend-runtime", "@hapi/hapi": "backend-runtime",
    "@adonisjs/core": "backend-runtime", "adonisjs": "backend-runtime",
    "bun": "backend-runtime", "deno": "backend-runtime",
    # --- node: api layer
    "@apollo/server": "api-layer", "graphql": "api-layer", "@trpc/server": "api-layer",
    "socket.io": "api-layer", "axios": "api-layer",
    # --- node: orm / data
    "prisma": "orm", "@prisma/client": "orm", "drizzle-orm": "orm",
    "typeorm": "orm", "mongoose": "orm", "sequelize": "orm", "kysely": "orm",
    "knex": "orm",
    # --- node: state
    "redux": "state", "@reduxjs/toolkit": "state", "zustand": "state",
    "jotai": "state", "recoil": "state", "mobx": "state",
    "@tanstack/react-query": "state", "swr": "state",
    # --- node: styling
    "tailwindcss": "styling", "styled-components": "styling",
    "@emotion/react": "styling", "emotion": "styling", "sass": "styling",
    "@mui/material": "styling", "@chakra-ui/react": "styling",
    "bootstrap": "styling",
    # --- node: build
    "vite": "build", "webpack": "build", "rollup": "build", "esbuild": "build",
    "turbopack": "build", "@rspack/core": "build", "rspack": "build",
    "parcel": "build", "tsup": "build", "turbo": "build", "nx": "build",
    "lerna": "build",
    # --- node: test
    "jest": "test", "vitest": "test", "@playwright/test": "test",
    "playwright": "test", "cypress": "test", "mocha": "test", "jasmine": "test",
    "@testing-library/react": "test", "supertest": "test",
    # --- node: quality
    "eslint": "other", "prettier": "other", "@biomejs/biome": "other",
    "biome": "other", "typescript": "other",
    # --- node: mobile / desktop / cli
    "electron": "mobile", "react-native": "mobile", "expo": "mobile",
    "@ionic/react": "mobile", "@ionic/angular": "mobile", "ionic": "mobile",
    "commander": "cli", "yargs": "cli", "oclif": "cli",

    # --- python
    "django": "web-framework", "djangorestframework": "api-layer",
    "flask": "web-framework", "fastapi": "web-framework",
    "starlette": "web-framework", "sanic": "web-framework",
    "tornado": "web-framework", "litestar": "web-framework",
    "sqlalchemy": "orm", "alembic": "orm", "peewee": "orm", "tortoise-orm": "orm",
    "pydantic": "other", "celery": "backend-runtime", "uvicorn": "backend-runtime",
    "gunicorn": "backend-runtime", "pytest": "test", "ruff": "other",
    "mypy": "other", "black": "other", "flake8": "other", "pylint": "other",
    "poetry": "build", "hatchling": "build", "setuptools": "build",

    # --- go
    "github.com/gin-gonic/gin": "web-framework",
    "github.com/labstack/echo/v4": "web-framework",
    "github.com/gofiber/fiber/v2": "web-framework",
    "github.com/go-chi/chi/v5": "web-framework",
    "gorm.io/gorm": "orm", "github.com/spf13/cobra": "cli",
    "github.com/spf13/viper": "other", "github.com/stretchr/testify": "test",

    # --- rust
    "axum": "web-framework", "actix-web": "web-framework", "rocket": "web-framework",
    "warp": "web-framework", "tokio": "backend-runtime", "serde": "other",
    "diesel": "orm", "sqlx": "orm", "sea-orm": "orm", "tauri": "mobile",
    "clap": "cli", "anyhow": "other", "tracing": "other",

    # --- ruby
    "rails": "meta-framework", "sinatra": "web-framework", "rspec": "test",
    "puma": "backend-runtime", "rubocop": "other",

    # --- php
    "laravel/framework": "meta-framework",
    "symfony/framework-bundle": "web-framework",
    "slim/slim": "web-framework", "doctrine/orm": "orm",
    "phpunit/phpunit": "test",

    # --- elixir
    "phoenix": "meta-framework", "ecto": "orm", "plug": "web-framework",

    # --- dart / flutter
    "flutter": "mobile", "get": "state", "provider": "state", "riverpod": "state",

    # --- java / kotlin
    "org.springframework.boot:spring-boot-starter-web": "web-framework",
    "io.ktor:ktor-server-core": "web-framework",
    "org.junit.jupiter:junit-jupiter": "test",
}

# The frameworks that decide summary.stack, in the order they are preferred.
PRIMARY_FRAMEWORK_ORDER = ["meta-framework", "web-framework", "backend-runtime",
                           "ui-library", "mobile"]

LANGUAGE_BY_EXT = {
    ".ts": "TypeScript", ".tsx": "TypeScript", ".mts": "TypeScript",
    ".cts": "TypeScript",
    ".js": "JavaScript", ".jsx": "JavaScript", ".mjs": "JavaScript",
    ".cjs": "JavaScript",
    ".py": "Python", ".pyi": "Python",
    ".go": "Go", ".rs": "Rust",
    ".java": "Java", ".kt": "Kotlin", ".kts": "Kotlin", ".scala": "Scala",
    ".rb": "Ruby", ".php": "PHP",
    ".cs": "C#", ".fs": "F#",
    ".ex": "Elixir", ".exs": "Elixir",
    ".dart": "Dart", ".swift": "Swift",
    ".c": "C", ".h": "C", ".cpp": "C++", ".cc": "C++", ".hpp": "C++",
    ".sh": "Shell", ".bash": "Shell",
    ".vue": "Vue", ".svelte": "Svelte", ".astro": "Astro",
    ".sql": "SQL", ".css": "CSS", ".scss": "SCSS", ".html": "HTML",
}


# --------------------------------------------------------------------------------
# File helpers
# --------------------------------------------------------------------------------

def read_text(path: Path):
    """File contents, or None when it is missing, binary or unreadable."""
    try:
        return path.read_text(encoding="utf-8", errors="replace")
    except (OSError, UnicodeError):
        return None


def load_json(path: Path):
    raw = read_text(path)
    if raw is None:
        return None
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return None


def load_jsonc(path: Path):
    """JSON with // and /* */ comments and trailing commas (deno.jsonc, bun.lock)."""
    raw = read_text(path)
    if raw is None:
        return None
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        pass
    stripped = re.sub(r"/\*.*?\*/", "", raw, flags=re.S)
    stripped = re.sub(r"(^|\s)//[^\n]*", r"\1", stripped)
    stripped = re.sub(r",(\s*[}\]])", r"\1", stripped)
    try:
        return json.loads(stripped)
    except json.JSONDecodeError:
        return None


def sha256_of(path: Path):
    try:
        h = hashlib.sha256()
        with path.open("rb") as fh:
            for chunk in iter(lambda: fh.read(65536), b""):
                h.update(chunk)
        return h.hexdigest()
    except OSError:
        return None


# --------------------------------------------------------------------------------
# TOML
# --------------------------------------------------------------------------------

try:  # 3.11+
    import tomllib as _tomllib
except ImportError:  # pragma: no cover - 3.9 / 3.10
    _tomllib = None


def _mini_toml(text: str) -> dict:
    """A deliberately small TOML reader for Python 3.9 and 3.10, where tomllib is absent.

    THIS IS NOT A TOML PARSER. It handles exactly what the manifests this script reads
    actually use: `[table]` and `[nested.table]` headers, `[[array.of.tables]]`, dotted
    keys, basic and literal strings, numbers, booleans, arrays (including multi-line),
    and inline tables one level deep. It does not handle multi-line strings, escapes
    beyond the common ones, dates, or heterogeneous nesting inside inline tables.
    Anything it cannot read is dropped rather than guessed, which downstream turns into
    a `resolved: null` and a line in `unresolved` — never a wrong version.
    """
    root: dict = {}
    cur = root
    lines = text.splitlines()
    i = 0

    def descend(container, parts, array=False):
        node = container
        for part in parts[:-1]:
            nxt = node.get(part)
            if isinstance(nxt, list):
                nxt = nxt[-1] if nxt and isinstance(nxt[-1], dict) else {}
            if not isinstance(nxt, dict):
                nxt = {}
                node[part] = nxt
            node = nxt
        last = parts[-1]
        if array:
            arr = node.setdefault(last, [])
            if not isinstance(arr, list):
                arr = node[last] = []
            new: dict = {}
            arr.append(new)
            return new
        nxt = node.get(last)
        if not isinstance(nxt, dict):
            nxt = {}
            node[last] = nxt
        return nxt

    def split_key(raw):
        parts, buf, quote = [], "", None
        for ch in raw:
            if quote:
                if ch == quote:
                    quote = None
                else:
                    buf += ch
            elif ch in "\"'":
                quote = ch
            elif ch == ".":
                parts.append(buf.strip())
                buf = ""
            else:
                buf += ch
        parts.append(buf.strip())
        return [p for p in parts if p != ""]

    def value(raw):
        raw = raw.strip()
        if not raw:
            return ""
        if raw[0] in "\"'":
            q = raw[0]
            end = raw.find(q, 1)
            while end != -1 and raw[end - 1] == "\\" and q == '"':
                end = raw.find(q, end + 1)
            return raw[1:end] if end != -1 else raw[1:]
        if raw.startswith("["):
            inner = raw[1:raw.rfind("]")] if raw.rfind("]") > 0 else raw[1:]
            return [value(p) for p in _split_top(inner) if p.strip()]
        if raw.startswith("{"):
            inner = raw[1:raw.rfind("}")] if raw.rfind("}") > 0 else raw[1:]
            out = {}
            for part in _split_top(inner):
                if "=" in part:
                    k, _, v = part.partition("=")
                    out[split_key(k)[-1] if split_key(k) else k.strip()] = value(v)
            return out
        if raw in ("true", "false"):
            return raw == "true"
        try:
            return int(raw)
        except ValueError:
            pass
        try:
            return float(raw)
        except ValueError:
            return raw

    while i < len(lines):
        line = lines[i]
        i += 1
        stripped = _strip_comment(line).strip()
        if not stripped:
            continue
        if stripped.startswith("[["):
            cur = descend(root, split_key(stripped[2:stripped.rfind("]]")]), array=True)
            continue
        if stripped.startswith("["):
            cur = descend(root, split_key(stripped[1:stripped.rfind("]")]))
            continue
        if "=" not in stripped:
            continue
        key, _, raw = stripped.partition("=")
        raw = raw.strip()
        # multi-line array or inline table: keep pulling lines until it balances
        while _unbalanced(raw) and i < len(lines):
            raw += " " + _strip_comment(lines[i]).strip()
            i += 1
        parts = split_key(key)
        if not parts:
            continue
        target = cur if len(parts) == 1 else descend(cur, parts[:-1])
        target[parts[-1]] = value(raw)
    return root


def _strip_comment(line: str) -> str:
    out, quote = "", None
    for ch in line:
        if quote:
            if ch == quote:
                quote = None
        elif ch in "\"'":
            quote = ch
        elif ch == "#":
            break
        out += ch
    return out


def _unbalanced(raw: str) -> bool:
    depth, quote = 0, None
    for ch in raw:
        if quote:
            if ch == quote:
                quote = None
        elif ch in "\"'":
            quote = ch
        elif ch in "[{":
            depth += 1
        elif ch in "]}":
            depth -= 1
    return depth > 0


def _split_top(raw: str):
    """Split on commas that are not inside quotes, brackets or braces."""
    parts, buf, depth, quote = [], "", 0, None
    for ch in raw:
        if quote:
            if ch == quote:
                quote = None
            buf += ch
            continue
        if ch in "\"'":
            quote = ch
        elif ch in "[{":
            depth += 1
        elif ch in "]}":
            depth -= 1
        elif ch == "," and depth == 0:
            parts.append(buf)
            buf = ""
            continue
        buf += ch
    parts.append(buf)
    return parts


def load_toml(path: Path):
    raw = read_text(path)
    if raw is None:
        return None
    if _tomllib is not None:
        try:
            return _tomllib.loads(raw)
        except Exception:
            return None
    try:
        return _mini_toml(raw)
    except Exception:
        return None


# --------------------------------------------------------------------------------
# Tree walk
# --------------------------------------------------------------------------------

def walk_tree(root: Path, max_depth: int = DEFAULT_MAX_DEPTH):
    """Relative paths of every file under `root`, excluding EXCLUDES.

    Symlinks are never followed and the walk stops descending past `max_depth`, so a
    huge monorepo cannot hang the script.
    """
    files, dirs = [], []
    root_str = str(root)
    for dirpath, dirnames, filenames in os.walk(root, topdown=True, followlinks=False):
        rel_dir = os.path.relpath(dirpath, root_str)
        depth = 0 if rel_dir == "." else rel_dir.count(os.sep) + 1
        if depth >= max_depth:
            dirnames[:] = []
        else:
            dirnames[:] = sorted(
                d for d in dirnames
                if d not in EXCLUDES and not os.path.islink(os.path.join(dirpath, d))
            )
        if rel_dir != ".":
            dirs.append(rel_dir.replace(os.sep, "/"))
        for name in sorted(filenames):
            rel = name if rel_dir == "." else f"{rel_dir}/{name}"
            files.append(rel.replace(os.sep, "/"))
    return files, dirs


class Scan:
    """Everything one pass over the project produced, plus the notes it could not resolve."""

    def __init__(self, root: Path, max_depth: int = DEFAULT_MAX_DEPTH):
        self.root = root
        self.files, self.dirs = walk_tree(root, max_depth)
        self.fileset = set(self.files)
        self.dirset = set(self.dirs)
        self.unresolved: list = []
        self.fingerprint_paths: set = set()

    # -- lookups -----------------------------------------------------------------
    def has(self, rel: str) -> bool:
        return rel in self.fileset

    def has_dir(self, rel: str) -> bool:
        return rel in self.dirset

    def path(self, rel: str) -> Path:
        return self.root / rel

    def glob(self, pattern: str):
        rx = re.compile(pattern)
        return [f for f in self.files if rx.search(f)]

    def top_level(self, name: str) -> bool:
        return name in self.fileset

    # -- bookkeeping -------------------------------------------------------------
    def note(self, message: str):
        if message not in self.unresolved:
            self.unresolved.append(message)

    def fingerprint(self, rel: str):
        if self.has(rel):
            self.fingerprint_paths.add(rel)


def first_existing(scan: Scan, candidates):
    for name in candidates:
        if scan.has(name):
            return name
    return None


# --------------------------------------------------------------------------------
# Lockfile readers
#
# The YAML-shaped lockfiles (pnpm-lock.yaml, pubspec.lock, yarn.lock's own dialect)
# are read with targeted line regexes, never with a general parser — there is no YAML
# in the standard library and a hand-rolled one would be a liability. The contract is
# that a lockfile shape these regexes do not recognise yields `resolved: null` plus a
# line in `unresolved`. It never yields a wrong version.
# --------------------------------------------------------------------------------

def read_pnpm_lock(path: Path):
    """{package: version} from the `importers` block, falling back to `packages` keys."""
    text = read_text(path)
    if text is None:
        return {}
    out = {}
    lines = text.splitlines()
    # importers: <dir>: dependencies: <name>: {specifier, version}
    for idx, line in enumerate(lines):
        m = re.match(r"^\s{4,}(\S+):\s*$", line)
        if not m:
            continue
        name = m.group(1).strip("'\"")
        spec = ver = None
        for nxt in lines[idx + 1: idx + 4]:
            s = re.match(r"^\s+specifier:\s*(.+?)\s*$", nxt)
            v = re.match(r"^\s+version:\s*(.+?)\s*$", nxt)
            if s:
                spec = s.group(1)
            if v:
                ver = v.group(1)
        if spec is not None and ver is not None:
            out[name] = re.sub(r"\(.*\)$", "", ver.strip("'\"")).strip()
    if out:
        return out
    # v5/v6 `packages:` keys — /name/1.2.3: or /name@1.2.3: or name@1.2.3:
    for line in lines:
        m = re.match(r"^\s{2}'?/?((?:@[^/@]+/)?[^/@:'\s]+)[/@]([^:'()\s]+)'?:", line)
        if m:
            out.setdefault(m.group(1), m.group(2))
    return out


def read_package_lock(path: Path):
    data = load_json(path)
    if not isinstance(data, dict):
        return {}
    out = {}
    packages = data.get("packages")
    if isinstance(packages, dict):  # lockfileVersion 2/3
        for key, meta in packages.items():
            if not key or not isinstance(meta, dict):
                continue
            name = meta.get("name") or key.split("node_modules/")[-1]
            version = meta.get("version")
            if name and version:
                out.setdefault(name, version)
    deps = data.get("dependencies")
    if isinstance(deps, dict):  # lockfileVersion 1
        for name, meta in deps.items():
            if isinstance(meta, dict) and meta.get("version"):
                out.setdefault(name, meta["version"])
    return out


def read_yarn_lock(path: Path):
    """Classic (`name@^1.0.0:` / `version "1.2.3"`) and Berry (`version: 1.2.3`)."""
    text = read_text(path)
    if text is None:
        return {}
    out, pending = {}, []
    for line in text.splitlines():
        if line and not line[0].isspace() and line.rstrip().endswith(":"):
            pending = []
            for entry in line.rstrip()[:-1].split(","):
                entry = entry.strip().strip('"')
                entry = entry.split("@npm:")[0]
                name = entry[:entry.rfind("@")] if entry.rfind("@") > 0 else entry
                if name:
                    pending.append(name)
            continue
        m = re.match(r'^\s+version:?\s+"?([^"\s]+)"?\s*$', line)
        if m and pending:
            for name in pending:
                out.setdefault(name, m.group(1))
            pending = []
    return out


def read_bun_lock(path: Path):
    data = load_jsonc(path)
    if not isinstance(data, dict):
        return {}
    out = {}
    packages = data.get("packages")
    if isinstance(packages, dict):
        for name, entry in packages.items():
            spec = entry[0] if isinstance(entry, list) and entry else None
            if isinstance(spec, str) and "@" in spec[1:]:
                out.setdefault(name, spec[spec.rfind("@") + 1:])
    return out


def read_toml_lock_packages(path: Path):
    """[[package]] name/version tables — Cargo.lock, uv.lock, poetry.lock, pdm.lock."""
    data = load_toml(path)
    out = {}
    if isinstance(data, dict):
        for entry in data.get("package", []) or []:
            if isinstance(entry, dict) and entry.get("name") and entry.get("version"):
                out.setdefault(str(entry["name"]), str(entry["version"]))
    if out:
        return out
    # poetry.lock and uv.lock always emit `name = "x"` on the line pair after
    # [[package]]; fall back to that when the TOML reader could not build the array.
    text = read_text(path) or ""
    name = None
    for line in text.splitlines():
        m = re.match(r'^name\s*=\s*"([^"]+)"', line)
        if m:
            name = m.group(1)
            continue
        v = re.match(r'^version\s*=\s*"([^"]+)"', line)
        if v and name:
            out.setdefault(name, v.group(1))
            name = None
    return out


def read_pipfile_lock(path: Path):
    data = load_json(path)
    out = {}
    if isinstance(data, dict):
        for group in ("default", "develop"):
            for name, meta in (data.get(group) or {}).items():
                ver = meta.get("version") if isinstance(meta, dict) else None
                if isinstance(ver, str):
                    out.setdefault(name, ver.lstrip("="))
    return out


def read_gemfile_lock(path: Path):
    text = read_text(path)
    out = {}
    if text is None:
        return out
    in_specs = False
    for line in text.splitlines():
        if re.match(r"^\s{4}specs:\s*$", line):
            in_specs = True
            continue
        if line and not line[0].isspace():
            in_specs = False
        if in_specs:
            m = re.match(r"^\s{6}([A-Za-z0-9_.\-]+) \(([^)]+)\)\s*$", line)
            if m:
                out.setdefault(m.group(1), m.group(2))
    return out


def read_composer_lock(path: Path):
    data = load_json(path)
    out = {}
    if isinstance(data, dict):
        for group in ("packages", "packages-dev"):
            for entry in data.get(group) or []:
                if isinstance(entry, dict) and entry.get("name"):
                    out.setdefault(entry["name"], str(entry.get("version") or "").lstrip("v"))
    return out


def read_mix_lock(path: Path):
    text = read_text(path) or ""
    out = {}
    for m in re.finditer(r'"([a-z0-9_]+)":\s*\{:hex,\s*:[a-z0-9_]+,\s*"([^"]+)"', text):
        out.setdefault(m.group(1), m.group(2))
    return out


def read_pubspec_lock(path: Path):
    """Targeted line scan: a two-space package name, then its `version:` further in."""
    text = read_text(path)
    out = {}
    if text is None:
        return out
    name = None
    for line in text.splitlines():
        m = re.match(r"^  ([A-Za-z0-9_]+):\s*$", line)
        if m:
            name = m.group(1)
            continue
        v = re.match(r'^\s{4}version:\s*"?([^"\s]+)"?\s*$', line)
        if v and name:
            out.setdefault(name, v.group(1))
            name = None
    return out


def read_package_resolved(path: Path):
    data = load_json(path)
    out = {}
    if not isinstance(data, dict):
        return out
    pins = data.get("pins")
    if pins is None:
        pins = (data.get("object") or {}).get("pins", [])
    for entry in pins or []:
        if not isinstance(entry, dict):
            continue
        name = entry.get("identity") or entry.get("package")
        state = entry.get("state") or {}
        ver = state.get("version") if isinstance(state, dict) else None
        if name and ver:
            out.setdefault(str(name), str(ver))
    return out


# --------------------------------------------------------------------------------
# Dependency helpers
# --------------------------------------------------------------------------------

def dep_entry(name, declared, resolved, source):
    return {"name": name, "declared": declared, "resolved": resolved, "source": source}


def empty_groups():
    return {"runtime": [], "dev": [], "peer": [], "optional": []}


def sort_groups(groups):
    for key in groups:
        groups[key].sort(key=lambda d: d["name"])
    return groups


def join(prefix: str, name: str) -> str:
    return f"{prefix}/{name}" if prefix else name


# --------------------------------------------------------------------------------
# Node / Bun / Deno
# --------------------------------------------------------------------------------

NODE_LOCKFILES = ["pnpm-lock.yaml", "package-lock.json", "npm-shrinkwrap.json",
                  "yarn.lock", "bun.lock", "bun.lockb", "deno.lock"]

NODE_LOCK_READERS = {
    "pnpm-lock.yaml": read_pnpm_lock,
    "package-lock.json": read_package_lock,
    "npm-shrinkwrap.json": read_package_lock,
    "yarn.lock": read_yarn_lock,
    "bun.lock": read_bun_lock,
}

PM_BY_LOCKFILE = {
    "pnpm-lock.yaml": "pnpm", "package-lock.json": "npm",
    "npm-shrinkwrap.json": "npm", "yarn.lock": "yarn",
    "bun.lock": "bun", "bun.lockb": "bun", "deno.lock": "deno",
}


def node_runtime(scan: Scan, prefix: str, manifest: dict):
    """Node version, in resolution priority order: pinned files first, engines last."""
    for name, label in ((".nvmrc", ".nvmrc"), (".node-version", ".node-version")):
        rel = join(prefix, name)
        if scan.has(rel):
            raw = (read_text(scan.path(rel)) or "").strip().lstrip("v")
            if raw:
                return {"name": "node", "version": raw, "source": rel}
    for name in (".tool-versions", "mise.toml", ".mise.toml"):
        rel = join(prefix, name)
        text = read_text(scan.path(rel)) if scan.has(rel) else None
        if text:
            m = re.search(r'^\s*(?:node(?:js)?)\s*[= ]\s*"?([\w.\-]+)"?', text, re.M)
            if m:
                return {"name": "node", "version": m.group(1), "source": rel}
    engines = manifest.get("engines") or {}
    if isinstance(engines, dict) and engines.get("node"):
        return {"name": "node", "version": str(engines["node"]),
                "source": f"{join(prefix, 'package.json')}#engines.node"}
    return {"name": "node", "version": None, "source": None}


def detect_node(scan: Scan, prefix: str, eco_id: str, root_lock: str = None):
    manifest_rel = join(prefix, "package.json")
    manifest = load_json(scan.path(manifest_rel))
    if not isinstance(manifest, dict):
        scan.note(f"{manifest_rel} could not be parsed as JSON")
        return None
    scan.fingerprint(manifest_rel)

    lockfile = first_existing(scan, [join(prefix, n) for n in NODE_LOCKFILES])
    if lockfile is None and root_lock:
        lockfile = root_lock
    resolved = {}
    if lockfile:
        scan.fingerprint(lockfile)
        reader = NODE_LOCK_READERS.get(Path(lockfile).name)
        if reader:
            resolved = reader(scan.path(lockfile))
            if not resolved:
                scan.note(f"{lockfile} yielded no resolved versions; its format was not recognised")
        else:
            scan.note(f"{lockfile} is not readable as text ({Path(lockfile).name}); "
                      "resolved versions fall back to node_modules")

    modules_dir = scan.root / prefix / "node_modules" if prefix else scan.root / "node_modules"

    def resolve(name):
        if name in resolved:
            return resolved[name], lockfile
        meta = load_json(modules_dir / name / "package.json")
        if isinstance(meta, dict) and meta.get("version"):
            rel = join(prefix, f"node_modules/{name}/package.json")
            return str(meta["version"]), rel
        return None, None

    groups = empty_groups()
    field_to_group = {"dependencies": "runtime", "devDependencies": "dev",
                      "peerDependencies": "peer", "optionalDependencies": "optional"}
    unresolved_count = 0
    for field, group in field_to_group.items():
        table = manifest.get(field)
        if not isinstance(table, dict):
            continue
        for name, declared in sorted(table.items()):
            version, source = resolve(name)
            if version is None:
                unresolved_count += 1
            groups[group].append(dep_entry(name, str(declared), version,
                                           source or f"{manifest_rel}#{field}"))
    if unresolved_count:
        scan.note(f"{manifest_rel}: {unresolved_count} dependencies have no resolved "
                  "version (no lockfile entry and no node_modules)")

    pm = {"name": None, "version": None, "source": None}
    declared_pm = manifest.get("packageManager")
    if isinstance(declared_pm, str) and declared_pm:
        name, _, version = declared_pm.partition("@")
        pm = {"name": name or None, "version": (version.split("+")[0] or None),
              "source": f"{manifest_rel}#packageManager"}
    elif lockfile:
        pm = {"name": PM_BY_LOCKFILE.get(Path(lockfile).name), "version": None,
              "source": lockfile}

    language = "TypeScript" if scan.has(join(prefix, "tsconfig.json")) else "JavaScript"
    return {
        "id": eco_id,
        "language": language,
        "manifest": manifest_rel,
        "lockfile": lockfile,
        "packageManager": pm,
        "runtime": node_runtime(scan, prefix, manifest),
        "_manifest": manifest,
        "_prefix": prefix,
        "_deps": sort_groups(groups),
        "_scripts": {k: str(v) for k, v in sorted((manifest.get("scripts") or {}).items())}
                    if isinstance(manifest.get("scripts"), dict) else {},
    }


def detect_deno(scan: Scan, prefix: str, eco_id: str):
    manifest_rel = first_existing(scan, [join(prefix, "deno.json"),
                                         join(prefix, "deno.jsonc"),
                                         join(prefix, "jsr.json")])
    if manifest_rel is None:
        return None
    manifest = load_jsonc(scan.path(manifest_rel))
    if not isinstance(manifest, dict):
        scan.note(f"{manifest_rel} could not be parsed")
        return None
    scan.fingerprint(manifest_rel)
    lockfile = join(prefix, "deno.lock") if scan.has(join(prefix, "deno.lock")) else None
    if lockfile:
        scan.fingerprint(lockfile)
    groups = empty_groups()
    imports = manifest.get("imports")
    if isinstance(imports, dict):
        for alias, spec in sorted(imports.items()):
            name = alias.rstrip("/")
            version = None
            m = re.search(r"@([\d][\w.\-+]*)(?:/|$)", str(spec))
            if m:
                version = m.group(1)
            groups["runtime"].append(
                dep_entry(name, str(spec), version, f"{manifest_rel}#imports"))
    return {
        "id": eco_id,
        "language": "TypeScript",
        "manifest": manifest_rel,
        "lockfile": lockfile,
        "packageManager": {"name": "deno", "version": None, "source": manifest_rel},
        "runtime": {"name": "deno", "version": None, "source": None},
        "_manifest": manifest,
        "_prefix": prefix,
        "_deps": sort_groups(groups),
        "_scripts": {k: str(v) for k, v in sorted((manifest.get("tasks") or {}).items())}
                    if isinstance(manifest.get("tasks"), dict) else {},
    }


# --------------------------------------------------------------------------------
# Python
# --------------------------------------------------------------------------------

PY_LOCKFILES = ["uv.lock", "poetry.lock", "pdm.lock", "Pipfile.lock"]
PY_LOCK_READERS = {
    "uv.lock": read_toml_lock_packages,
    "poetry.lock": read_toml_lock_packages,
    "pdm.lock": read_toml_lock_packages,
    "Pipfile.lock": read_pipfile_lock,
}
PM_BY_PY_LOCKFILE = {"uv.lock": "uv", "poetry.lock": "poetry",
                     "pdm.lock": "pdm", "Pipfile.lock": "pipenv"}


def _pep508_name(spec: str):
    m = re.match(r"^\s*([A-Za-z0-9][A-Za-z0-9._\-]*)", str(spec))
    return m.group(1) if m else None


def _normalize_py(name: str) -> str:
    return re.sub(r"[-_.]+", "-", name).lower()


def _requirements_files(scan: Scan, prefix: str):
    pattern = re.compile(r"^" + re.escape(prefix + "/" if prefix else "")
                         + r"requirements[\w.\-]*\.txt$")
    return [f for f in scan.files if pattern.match(f)]


def detect_python(scan: Scan, prefix: str, eco_id: str):
    pyproject_rel = join(prefix, "pyproject.toml")
    pyproject = load_toml(scan.path(pyproject_rel)) if scan.has(pyproject_rel) else None
    req_files = _requirements_files(scan, prefix)
    pipfile_rel = join(prefix, "Pipfile")
    setup_cfg_rel = join(prefix, "setup.cfg")
    setup_py_rel = join(prefix, "setup.py")
    if pyproject is None and not req_files and not scan.has(pipfile_rel) \
            and not scan.has(setup_cfg_rel) and not scan.has(setup_py_rel):
        return None
    if scan.has(pyproject_rel) and pyproject is None:
        scan.note(f"{pyproject_rel} could not be parsed as TOML")
    pyproject = pyproject or {}
    manifest_rel = pyproject_rel if scan.has(pyproject_rel) else (
        req_files[0] if req_files else
        first_existing(scan, [pipfile_rel, setup_cfg_rel, setup_py_rel]))
    for rel in [manifest_rel] + req_files + [pipfile_rel]:
        if rel:
            scan.fingerprint(rel)

    lockfile = first_existing(scan, [join(prefix, n) for n in PY_LOCKFILES])
    resolved = {}
    if lockfile:
        scan.fingerprint(lockfile)
        resolved = PY_LOCK_READERS[Path(lockfile).name](scan.path(lockfile))
        if not resolved:
            scan.note(f"{lockfile} yielded no resolved versions; its format was not recognised")
    resolved_norm = {_normalize_py(k): v for k, v in resolved.items()}

    def resolve(name):
        hit = resolved_norm.get(_normalize_py(name))
        return (hit, lockfile) if hit else (None, None)

    groups = empty_groups()
    seen = set()

    def add(group, name, declared, source, pinned=None):
        key = (group, _normalize_py(name))
        if key in seen:
            return
        seen.add(key)
        version, src = resolve(name)
        if version is None and pinned:
            version, src = pinned, source
        groups[group].append(dep_entry(name, declared, version, src or source))

    project = pyproject.get("project") if isinstance(pyproject.get("project"), dict) else {}
    poetry = ((pyproject.get("tool") or {}).get("poetry")
              if isinstance(pyproject.get("tool"), dict) else None) or {}

    for spec in project.get("dependencies") or []:
        name = _pep508_name(spec)
        if name:
            add("runtime", name, str(spec), f"{pyproject_rel}#project.dependencies")
    for extra, specs in (project.get("optional-dependencies") or {}).items():
        group = "dev" if extra in ("dev", "test", "lint", "typing") else "optional"
        for spec in specs or []:
            name = _pep508_name(spec)
            if name:
                add(group, name, str(spec),
                    f"{pyproject_rel}#project.optional-dependencies.{extra}")
    for gname, gbody in (pyproject.get("dependency-groups") or {}).items():
        group = "dev" if gname in ("dev", "test", "lint", "typing") else "optional"
        for spec in gbody or []:
            if isinstance(spec, str) and _pep508_name(spec):
                add(group, _pep508_name(spec), spec,
                    f"{pyproject_rel}#dependency-groups.{gname}")

    def poetry_table(table, group, source):
        for name, spec in (table or {}).items():
            if name == "python":
                continue
            declared = spec.get("version", "*") if isinstance(spec, dict) else str(spec)
            add(group, name, str(declared), source)

    poetry_table(poetry.get("dependencies"), "runtime",
                 f"{pyproject_rel}#tool.poetry.dependencies")
    poetry_table(poetry.get("dev-dependencies"), "dev",
                 f"{pyproject_rel}#tool.poetry.dev-dependencies")
    for gname, gbody in (poetry.get("group") or {}).items():
        if isinstance(gbody, dict):
            poetry_table(gbody.get("dependencies"),
                         "dev" if gname in ("dev", "test") else "optional",
                         f"{pyproject_rel}#tool.poetry.group.{gname}.dependencies")

    for rel in req_files:
        group = "dev" if re.search(r"(dev|test|lint)", Path(rel).name) else "runtime"
        for line in (read_text(scan.path(rel)) or "").splitlines():
            line = line.split("#")[0].strip()
            if not line or line.startswith("-"):
                continue
            name = _pep508_name(line)
            if not name:
                continue
            # `==x.y.z` in a requirements file is an exact pin, not a range: pip
            # installs precisely that, so it counts as resolved.
            pin = re.search(r"==\s*([\w.\-+!]+)$", line)
            add(group, name, line, rel, pinned=pin.group(1) if pin else None)

    runtime_version, runtime_source = None, None
    for name in (".python-version", "runtime.txt"):
        rel = join(prefix, name)
        if scan.has(rel):
            raw = (read_text(scan.path(rel)) or "").strip()
            m = re.search(r"([\d.]+)", raw)
            if m:
                runtime_version, runtime_source = m.group(1), rel
                break
    if runtime_version is None and project.get("requires-python"):
        runtime_version = str(project["requires-python"])
        runtime_source = f"{pyproject_rel}#project.requires-python"
    if runtime_version is None and isinstance(poetry.get("dependencies"), dict) \
            and poetry["dependencies"].get("python"):
        runtime_version = str(poetry["dependencies"]["python"])
        runtime_source = f"{pyproject_rel}#tool.poetry.dependencies.python"

    pm_name = PM_BY_PY_LOCKFILE.get(Path(lockfile).name) if lockfile else None
    if pm_name is None:
        if poetry:
            pm_name = "poetry"
        elif req_files:
            pm_name = "pip"
    pm_source = lockfile or (pyproject_rel if poetry else (req_files[0] if req_files else None))

    scripts = {}
    for table, label in ((project.get("scripts"), "project.scripts"),
                         (poetry.get("scripts"), "tool.poetry.scripts"),
                         (((pyproject.get("tool") or {}).get("pdm") or {}).get("scripts")
                          if isinstance(pyproject.get("tool"), dict) else None,
                          "tool.pdm.scripts"),
                         (((pyproject.get("tool") or {}).get("taskipy") or {}).get("tasks")
                          if isinstance(pyproject.get("tool"), dict) else None,
                          "tool.taskipy.tasks")):
        if isinstance(table, dict):
            for k, v in table.items():
                scripts.setdefault(str(k), v if isinstance(v, str) else json.dumps(v))

    return {
        "id": eco_id,
        "language": "Python",
        "manifest": manifest_rel,
        "lockfile": lockfile,
        "packageManager": {"name": pm_name, "version": None, "source": pm_source},
        "runtime": {"name": "python", "version": runtime_version, "source": runtime_source},
        "_manifest": pyproject,
        "_prefix": prefix,
        "_deps": sort_groups(groups),
        "_scripts": dict(sorted(scripts.items())),
        "_project": {
            "name": project.get("name") or poetry.get("name"),
            "version": project.get("version") or poetry.get("version"),
            "description": project.get("description") or poetry.get("description"),
            "license": _py_license(project) or poetry.get("license"),
        },
    }


def _py_license(project):
    lic = project.get("license")
    if isinstance(lic, str):
        return lic
    if isinstance(lic, dict):
        return lic.get("text") or lic.get("file")
    return None


# --------------------------------------------------------------------------------
# Go
# --------------------------------------------------------------------------------

def detect_go(scan: Scan, prefix: str, eco_id: str):
    manifest_rel = join(prefix, "go.mod")
    text = read_text(scan.path(manifest_rel))
    if text is None:
        return None
    scan.fingerprint(manifest_rel)
    lockfile = join(prefix, "go.sum") if scan.has(join(prefix, "go.sum")) else None
    if lockfile:
        scan.fingerprint(lockfile)
    sums = set()
    if lockfile:
        for line in (read_text(scan.path(lockfile)) or "").splitlines():
            parts = line.split()
            if len(parts) >= 2:
                sums.add((parts[0], parts[1].replace("/go.mod", "")))

    module = go_version = toolchain = None
    groups = empty_groups()
    in_require = False
    for line in text.splitlines():
        stripped = line.split("//")[0].strip()
        indirect = "// indirect" in line
        if stripped.startswith("module "):
            module = stripped.split(None, 1)[1].strip()
            continue
        if re.match(r"^go\s+[\d.]+", stripped):
            go_version = stripped.split(None, 1)[1].strip()
            continue
        if stripped.startswith("toolchain "):
            toolchain = stripped.split(None, 1)[1].strip()
            continue
        if stripped.startswith("require ("):
            in_require = True
            continue
        if in_require and stripped == ")":
            in_require = False
            continue
        m = None
        if in_require:
            m = re.match(r"^(\S+)\s+(\S+)$", stripped)
        elif stripped.startswith("require "):
            m = re.match(r"^require\s+(\S+)\s+(\S+)$", stripped)
        if not m:
            continue
        if indirect:
            continue
        name, version = m.group(1), m.group(2)
        # go.mod requirements carry exact versions, never ranges — MVS pins them, and
        # go.sum confirms the module was actually fetched at that version.
        resolved = version
        source = lockfile if (name, version) in sums else manifest_rel
        groups["runtime"].append(dep_entry(name, version, resolved, source))

    return {
        "id": eco_id,
        "language": "Go",
        "manifest": manifest_rel,
        "lockfile": lockfile,
        "packageManager": {"name": "go modules", "version": None, "source": manifest_rel},
        "runtime": {"name": "go",
                    "version": toolchain.replace("go", "") if toolchain else go_version,
                    "source": f"{manifest_rel}#{'toolchain' if toolchain else 'go'}"
                              if (toolchain or go_version) else None},
        "_manifest": {"module": module},
        "_prefix": prefix,
        "_deps": sort_groups(groups),
        "_scripts": {},
        "_project": {"name": module.rsplit("/", 1)[-1] if module else None},
    }


# --------------------------------------------------------------------------------
# Rust
# --------------------------------------------------------------------------------

def _cargo_declared(spec):
    if isinstance(spec, str):
        return spec
    if isinstance(spec, dict):
        if spec.get("workspace") is True:
            return "workspace"
        return str(spec.get("version") or spec.get("path") or spec.get("git") or "*")
    return "*"


def _cargo_project(package, workspace):
    """A workspace root has no [package]; its shared values live in
    [workspace.package] and are inherited by every member."""
    shared = workspace.get("package") if isinstance(workspace.get("package"), dict) else {}

    def pick(key):
        value = package.get(key)
        if isinstance(value, dict):  # { workspace = true }
            value = shared.get(key)
        return value if isinstance(value, (str, int, float)) else shared.get(key)

    return {"name": package.get("name"), "version": pick("version"),
            "description": pick("description"), "license": pick("license"),
            "repository": pick("repository")}


def detect_rust(scan: Scan, prefix: str, eco_id: str):
    manifest_rel = join(prefix, "Cargo.toml")
    data = load_toml(scan.path(manifest_rel))
    if not isinstance(data, dict):
        if scan.has(manifest_rel):
            scan.note(f"{manifest_rel} could not be parsed as TOML")
        return None
    scan.fingerprint(manifest_rel)
    lockfile = None
    for candidate in (join(prefix, "Cargo.lock"), "Cargo.lock"):
        if scan.has(candidate):
            lockfile = candidate
            break
    resolved = {}
    if lockfile:
        scan.fingerprint(lockfile)
        resolved = read_toml_lock_packages(scan.path(lockfile))
        if not resolved:
            scan.note(f"{lockfile} yielded no resolved versions; its format was not recognised")

    groups = empty_groups()
    for field, group in (("dependencies", "runtime"), ("dev-dependencies", "dev"),
                         ("build-dependencies", "dev")):
        table = data.get(field)
        if not isinstance(table, dict):
            continue
        for name, spec in sorted(table.items()):
            groups[group].append(dep_entry(
                name, _cargo_declared(spec), resolved.get(name),
                lockfile if resolved.get(name) else f"{manifest_rel}#{field}"))
    workspace = data.get("workspace") if isinstance(data.get("workspace"), dict) else {}
    for name, spec in sorted((workspace.get("dependencies") or {}).items()):
        groups["runtime"].append(dep_entry(
            name, _cargo_declared(spec), resolved.get(name),
            lockfile if resolved.get(name) else f"{manifest_rel}#workspace.dependencies"))

    package = data.get("package") if isinstance(data.get("package"), dict) else {}
    toolchain_rel = first_existing(scan, [join(prefix, "rust-toolchain.toml"),
                                          join(prefix, "rust-toolchain")])
    rust_version, rust_source = None, None
    if toolchain_rel:
        scan.fingerprint(toolchain_rel)
        tdata = load_toml(scan.path(toolchain_rel)) or {}
        channel = (tdata.get("toolchain") or {}).get("channel") if isinstance(
            tdata.get("toolchain"), dict) else None
        if not channel:
            channel = (read_text(scan.path(toolchain_rel)) or "").strip() or None
        if channel:
            rust_version, rust_source = str(channel), toolchain_rel
    if rust_version is None and package.get("rust-version"):
        rust_version = str(package["rust-version"])
        rust_source = f"{manifest_rel}#package.rust-version"

    scripts = {}
    cargo_cfg = first_existing(scan, [join(prefix, ".cargo/config.toml"),
                                      join(prefix, ".cargo/config")])
    if cargo_cfg:
        aliases = (load_toml(scan.path(cargo_cfg)) or {}).get("alias")
        if isinstance(aliases, dict):
            scripts = {k: v if isinstance(v, str) else " ".join(map(str, v))
                       for k, v in sorted(aliases.items())}

    return {
        "id": eco_id,
        "language": "Rust",
        "manifest": manifest_rel,
        "lockfile": lockfile,
        "packageManager": {"name": "cargo", "version": None, "source": manifest_rel},
        "runtime": {"name": "rust", "version": rust_version, "source": rust_source},
        "_manifest": data,
        "_prefix": prefix,
        "_deps": sort_groups(groups),
        "_scripts": scripts,
        "_project": _cargo_project(package, workspace),
    }


# --------------------------------------------------------------------------------
# Java / Kotlin, Ruby, PHP, .NET, Elixir, Dart, Swift
#
# These read the declared table and, where a lockfile exists, the resolved version.
# The Gradle and Maven readers are regex-level on purpose: a Gradle build script is a
# program, and anything computed at configuration time is invisible here. What they
# cannot read becomes `resolved: null` plus a line in `unresolved`.
# --------------------------------------------------------------------------------

def detect_jvm(scan: Scan, prefix: str, eco_id: str):
    manifest_rel = first_existing(scan, [join(prefix, "pom.xml"),
                                         join(prefix, "build.gradle.kts"),
                                         join(prefix, "build.gradle")])
    if manifest_rel is None:
        return None
    scan.fingerprint(manifest_rel)
    text = read_text(scan.path(manifest_rel)) or ""
    groups = empty_groups()
    language = "Kotlin" if manifest_rel.endswith(".kts") else "Java"
    pm = "maven" if manifest_rel.endswith("pom.xml") else "gradle"

    if pm == "maven":
        for block in re.findall(r"<dependency>(.*?)</dependency>", text, re.S):
            gid = re.search(r"<groupId>([^<]+)</groupId>", block)
            aid = re.search(r"<artifactId>([^<]+)</artifactId>", block)
            ver = re.search(r"<version>([^<]+)</version>", block)
            scope = re.search(r"<scope>([^<]+)</scope>", block)
            if not (gid and aid):
                continue
            name = f"{gid.group(1).strip()}:{aid.group(1).strip()}"
            declared = ver.group(1).strip() if ver else "managed"
            resolved = declared if ver and not declared.startswith("${") else None
            group = "dev" if scope and scope.group(1).strip() == "test" else "runtime"
            groups[group].append(dep_entry(name, declared, resolved, manifest_rel))
    else:
        catalog_rel = join(prefix, "gradle/libs.versions.toml")
        catalog = load_toml(scan.path(catalog_rel)) if scan.has(catalog_rel) else None
        if catalog:
            scan.fingerprint(catalog_rel)
            versions = catalog.get("versions") or {}
            for alias, spec in sorted((catalog.get("libraries") or {}).items()):
                if isinstance(spec, str):
                    name, _, ver = spec.rpartition(":")
                    groups["runtime"].append(dep_entry(name or alias, ver, ver, catalog_rel))
                    continue
                if not isinstance(spec, dict):
                    continue
                module = spec.get("module") or ":".join(
                    filter(None, [spec.get("group"), spec.get("name")]))
                ver = spec.get("version")
                if isinstance(ver, dict):
                    ver = versions.get(ver.get("ref")) if ver.get("ref") else None
                groups["runtime"].append(dep_entry(str(module or alias),
                                                   str(ver) if ver else "managed",
                                                   str(ver) if ver else None, catalog_rel))
        for m in re.finditer(
                r'(?m)^\s*(implementation|api|compileOnly|runtimeOnly|testImplementation)'
                r'[\s(]+["\']([^"\':]+):([^"\':]+):?([^"\']*)["\']', text):
            conf, gid, aid, ver = m.groups()
            group = "dev" if conf.startswith("test") else "runtime"
            declared = ver or "managed"
            groups[group].append(dep_entry(f"{gid}:{aid}", declared,
                                           ver if ver and "$" not in ver else None,
                                           manifest_rel))
        if not any(groups.values()):
            scan.note(f"{manifest_rel}: no dependencies could be read from the Gradle "
                      "script by regex; declare them in gradle/libs.versions.toml to be seen")

    runtime_version, runtime_source = None, None
    for m in re.finditer(r"(?:jvmToolchain\(|<maven\.compiler\.release>|"
                         r"<java\.version>|sourceCompatibility\s*=\s*['\"]?)"
                         r"(?:JavaVersion\.VERSION_)?(\d+)", text):
        runtime_version, runtime_source = m.group(1), manifest_rel
        break
    return {
        "id": eco_id, "language": language, "manifest": manifest_rel, "lockfile": None,
        "packageManager": {"name": pm, "version": None, "source": manifest_rel},
        "runtime": {"name": "jvm", "version": runtime_version, "source": runtime_source},
        "_manifest": {}, "_prefix": prefix, "_deps": sort_groups(groups), "_scripts": {},
    }


def detect_ruby(scan: Scan, prefix: str, eco_id: str):
    manifest_rel = join(prefix, "Gemfile")
    text = read_text(scan.path(manifest_rel))
    if text is None:
        return None
    scan.fingerprint(manifest_rel)
    lockfile = join(prefix, "Gemfile.lock") if scan.has(join(prefix, "Gemfile.lock")) else None
    resolved = read_gemfile_lock(scan.path(lockfile)) if lockfile else {}
    if lockfile:
        scan.fingerprint(lockfile)
    groups = empty_groups()
    group_stack = []
    for line in text.splitlines():
        stripped = line.split("#")[0].strip()
        gm = re.match(r"^group\s+(.+?)\s+do$", stripped)
        if gm:
            group_stack.append("dev" if re.search(r":(development|test)", gm.group(1))
                               else "optional")
            continue
        if stripped == "end" and group_stack:
            group_stack.pop()
            continue
        m = re.match(r'^gem\s+["\']([^"\']+)["\'](?:\s*,\s*["\']([^"\']+)["\'])?', stripped)
        if m:
            name, declared = m.group(1), m.group(2) or "*"
            group = group_stack[-1] if group_stack else "runtime"
            groups[group].append(dep_entry(name, declared, resolved.get(name),
                                           lockfile or manifest_rel))
    rv_rel = join(prefix, ".ruby-version")
    version = (read_text(scan.path(rv_rel)) or "").strip() if scan.has(rv_rel) else None
    m = re.search(r"^ruby\s+['\"]([^'\"]+)", text, re.M)
    return {
        "id": eco_id, "language": "Ruby", "manifest": manifest_rel, "lockfile": lockfile,
        "packageManager": {"name": "bundler", "version": None,
                           "source": lockfile or manifest_rel},
        "runtime": {"name": "ruby",
                    "version": version or (m.group(1) if m else None),
                    "source": rv_rel if version else (manifest_rel if m else None)},
        "_manifest": {}, "_prefix": prefix, "_deps": sort_groups(groups), "_scripts": {},
    }


def detect_php(scan: Scan, prefix: str, eco_id: str):
    manifest_rel = join(prefix, "composer.json")
    data = load_json(scan.path(manifest_rel))
    if not isinstance(data, dict):
        return None
    scan.fingerprint(manifest_rel)
    lockfile = join(prefix, "composer.lock") if scan.has(join(prefix, "composer.lock")) else None
    resolved = read_composer_lock(scan.path(lockfile)) if lockfile else {}
    if lockfile:
        scan.fingerprint(lockfile)
    groups = empty_groups()
    runtime_version = None
    for field, group in (("require", "runtime"), ("require-dev", "dev")):
        for name, declared in sorted((data.get(field) or {}).items()):
            if name == "php":
                runtime_version = str(declared)
                continue
            groups[group].append(dep_entry(name, str(declared), resolved.get(name),
                                           lockfile or f"{manifest_rel}#{field}"))
    return {
        "id": eco_id, "language": "PHP", "manifest": manifest_rel, "lockfile": lockfile,
        "packageManager": {"name": "composer", "version": None, "source": manifest_rel},
        "runtime": {"name": "php", "version": runtime_version,
                    "source": f"{manifest_rel}#require.php" if runtime_version else None},
        "_manifest": data, "_prefix": prefix, "_deps": sort_groups(groups),
        "_scripts": {k: (v if isinstance(v, str) else " && ".join(map(str, v)))
                     for k, v in sorted((data.get("scripts") or {}).items())},
        "_project": {"name": data.get("name"), "version": data.get("version"),
                     "description": data.get("description"),
                     "license": data.get("license")},
    }


def detect_dotnet(scan: Scan, prefix: str, eco_id: str):
    projects = [f for f in scan.files
                if f.startswith(prefix + "/" if prefix else "")
                and re.search(r"\.(csproj|fsproj|vbproj)$", f)]
    if not projects:
        return None
    manifest_rel = sorted(projects, key=lambda p: (p.count("/"), p))[0]
    groups = empty_groups()
    central_rel = join(prefix, "Directory.Packages.props")
    central = {}
    if scan.has(central_rel):
        scan.fingerprint(central_rel)
        for m in re.finditer(r'PackageVersion\s+Include="([^"]+)"\s+Version="([^"]+)"',
                             read_text(scan.path(central_rel)) or ""):
            central[m.group(1)] = m.group(2)
    for proj in sorted(projects):
        scan.fingerprint(proj)
        text = read_text(scan.path(proj)) or ""
        for m in re.finditer(r'PackageReference\s+Include="([^"]+)"(?:\s+Version="([^"]+)")?',
                             text):
            name, ver = m.group(1), m.group(2) or central.get(m.group(1))
            groups["runtime"].append(dep_entry(name, ver or "managed", ver,
                                               proj if m.group(2) else central_rel))
    text = read_text(scan.path(manifest_rel)) or ""
    tfm = re.search(r"<TargetFrameworks?>([^<]+)<", text)
    global_rel = join(prefix, "global.json")
    sdk = None
    if scan.has(global_rel):
        scan.fingerprint(global_rel)
        sdk = ((load_json(scan.path(global_rel)) or {}).get("sdk") or {}).get("version")
    lang = "F#" if manifest_rel.endswith(".fsproj") else "C#"
    return {
        "id": eco_id, "language": lang, "manifest": manifest_rel, "lockfile": None,
        "packageManager": {"name": "nuget", "version": None, "source": manifest_rel},
        "runtime": {"name": "dotnet", "version": sdk or (tfm.group(1) if tfm else None),
                    "source": global_rel if sdk else (manifest_rel if tfm else None)},
        "_manifest": {}, "_prefix": prefix, "_deps": sort_groups(groups), "_scripts": {},
    }


def detect_elixir(scan: Scan, prefix: str, eco_id: str):
    manifest_rel = join(prefix, "mix.exs")
    text = read_text(scan.path(manifest_rel))
    if text is None:
        return None
    scan.fingerprint(manifest_rel)
    lockfile = join(prefix, "mix.lock") if scan.has(join(prefix, "mix.lock")) else None
    resolved = read_mix_lock(scan.path(lockfile)) if lockfile else {}
    if lockfile:
        scan.fingerprint(lockfile)
    groups = empty_groups()
    for m in re.finditer(r'\{:([a-z0-9_]+),\s*"([^"]+)"', text):
        groups["runtime"].append(dep_entry(m.group(1), m.group(2),
                                           resolved.get(m.group(1)),
                                           lockfile or manifest_rel))
    app = re.search(r"app:\s*:([a-z0-9_]+)", text)
    ver = re.search(r'version:\s*"([^"]+)"', text)
    elixir = re.search(r'elixir:\s*"([^"]+)"', text)
    aliases = {}
    # mix aliases are Elixir terms; only the simple string form is read.
    for m in re.finditer(r'"([a-z0-9_.]+)":\s*\["([^"]+)"', text):
        aliases[m.group(1)] = m.group(2)
    return {
        "id": eco_id, "language": "Elixir", "manifest": manifest_rel, "lockfile": lockfile,
        "packageManager": {"name": "hex", "version": None, "source": manifest_rel},
        "runtime": {"name": "elixir", "version": elixir.group(1) if elixir else None,
                    "source": manifest_rel if elixir else None},
        "_manifest": {}, "_prefix": prefix, "_deps": sort_groups(groups),
        "_scripts": dict(sorted(aliases.items())),
        "_project": {"name": app.group(1) if app else None,
                     "version": ver.group(1) if ver else None},
    }


def detect_dart(scan: Scan, prefix: str, eco_id: str):
    manifest_rel = join(prefix, "pubspec.yaml")
    text = read_text(scan.path(manifest_rel))
    if text is None:
        return None
    scan.fingerprint(manifest_rel)
    lockfile = join(prefix, "pubspec.lock") if scan.has(join(prefix, "pubspec.lock")) else None
    resolved = read_pubspec_lock(scan.path(lockfile)) if lockfile else {}
    if lockfile:
        scan.fingerprint(lockfile)
    groups = empty_groups()
    section, name, version, sdk = None, None, None, None
    for line in text.splitlines():
        if re.match(r"^dependencies:\s*$", line):
            section = "runtime"
            continue
        if re.match(r"^dev_dependencies:\s*$", line):
            section = "dev"
            continue
        if line and not line[0].isspace():
            m = re.match(r'^name:\s*(\S+)', line)
            if m:
                name = m.group(1)
            m = re.match(r'^version:\s*(\S+)', line)
            if m:
                version = m.group(1)
            section = None
            continue
        if section:
            m = re.match(r"^  ([A-Za-z0-9_]+):\s*(\S*)\s*$", line)
            if m:
                groups[section].append(dep_entry(
                    m.group(1), m.group(2).strip('"\'') or "any",
                    resolved.get(m.group(1)), lockfile or manifest_rel))
    m = re.search(r"sdk:\s*['\"]?([\^>=<\d. ]+)['\"]?", text)
    if m:
        sdk = m.group(1).strip()
    return {
        "id": eco_id, "language": "Dart", "manifest": manifest_rel, "lockfile": lockfile,
        "packageManager": {"name": "pub", "version": None, "source": manifest_rel},
        "runtime": {"name": "dart", "version": sdk,
                    "source": f"{manifest_rel}#environment.sdk" if sdk else None},
        "_manifest": {}, "_prefix": prefix, "_deps": sort_groups(groups), "_scripts": {},
        "_project": {"name": name, "version": version},
    }


def detect_swift(scan: Scan, prefix: str, eco_id: str):
    manifest_rel = join(prefix, "Package.swift")
    text = read_text(scan.path(manifest_rel))
    if text is None:
        return None
    scan.fingerprint(manifest_rel)
    lockfile = join(prefix, "Package.resolved") if scan.has(join(prefix, "Package.resolved")) else None
    resolved = read_package_resolved(scan.path(lockfile)) if lockfile else {}
    if lockfile:
        scan.fingerprint(lockfile)
    groups = empty_groups()
    for m in re.finditer(r'\.package\(\s*url:\s*"([^"]+)"[^)]*?"([\d][^"]*)"', text):
        name = m.group(1).rstrip("/").rsplit("/", 1)[-1]
        name = re.sub(r"\.git$", "", name)
        groups["runtime"].append(dep_entry(
            name, m.group(2), resolved.get(name.lower()) or resolved.get(name),
            lockfile or manifest_rel))
    tools = re.search(r"swift-tools-version:\s*([\d.]+)", text)
    return {
        "id": eco_id, "language": "Swift", "manifest": manifest_rel, "lockfile": lockfile,
        "packageManager": {"name": "swiftpm", "version": None, "source": manifest_rel},
        "runtime": {"name": "swift", "version": tools.group(1) if tools else None,
                    "source": manifest_rel if tools else None},
        "_manifest": {}, "_prefix": prefix, "_deps": sort_groups(groups), "_scripts": {},
    }


# --------------------------------------------------------------------------------
# Ecosystem collection
#
# One family per manifest marker. A marker found below the root becomes its own
# ecosystem entry, its id suffixed with the path, so a monorepo reports each package.
# Adding an ecosystem is a one-line edit here plus its detector above.
# --------------------------------------------------------------------------------

FAMILIES = [
    ("node", {"package.json"}, detect_node),
    ("deno", {"deno.json", "deno.jsonc", "jsr.json"}, detect_deno),
    ("python", {"pyproject.toml", "Pipfile", "setup.py", "setup.cfg"}, detect_python),
    ("go", {"go.mod"}, detect_go),
    ("rust", {"Cargo.toml"}, detect_rust),
    ("java", {"pom.xml", "build.gradle", "build.gradle.kts"}, detect_jvm),
    ("ruby", {"Gemfile"}, detect_ruby),
    ("php", {"composer.json"}, detect_php),
    ("dotnet", {"__csproj__"}, detect_dotnet),
    ("elixir", {"mix.exs"}, detect_elixir),
    ("dart", {"pubspec.yaml"}, detect_dart),
    ("swift", {"Package.swift"}, detect_swift),
]

MAX_ECOSYSTEMS = 40


def _prefixes_for(scan: Scan, markers):
    found = set()
    for rel in scan.files:
        base = rel.rsplit("/", 1)[-1]
        prefix = rel.rsplit("/", 1)[0] if "/" in rel else ""
        if base in markers:
            found.add(prefix)
        elif "__csproj__" in markers and re.search(r"\.(csproj|fsproj|vbproj)$", base):
            found.add(prefix)
        elif "pyproject.toml" in markers and re.match(r"^requirements[\w.\-]*\.txt$", base):
            found.add(prefix)
    return sorted(found, key=lambda p: (p.count("/"), p))


def collect_ecosystems(scan: Scan):
    ecosystems = []
    for base_id, markers, detector in FAMILIES:
        prefixes = _prefixes_for(scan, markers)
        root_lock = None
        if base_id == "node":
            root_lock = first_existing(scan, NODE_LOCKFILES)
        for prefix in prefixes:
            if len(ecosystems) >= MAX_ECOSYSTEMS:
                scan.note(f"more than {MAX_ECOSYSTEMS} manifests were found; the rest "
                          "were not analysed")
                return ecosystems
            eco_id = base_id if prefix == "" else f"{base_id}:{prefix}"
            if base_id == "node":
                eco = detector(scan, prefix, eco_id, root_lock)
            else:
                eco = detector(scan, prefix, eco_id)
            if eco:
                ecosystems.append(eco)
    return ecosystems


# --------------------------------------------------------------------------------
# Workspace
# --------------------------------------------------------------------------------

def _expand_members(scan: Scan, patterns, manifest_name):
    packages = []
    for pattern in patterns or []:
        pattern = str(pattern).strip().rstrip("/")
        if not pattern:
            continue
        if "*" in pattern:
            rx = re.compile("^" + re.escape(pattern).replace(r"\*\*", ".*")
                            .replace(r"\*", "[^/]*") + "$")
            candidates = sorted(d for d in scan.dirs if rx.match(d))
        else:
            candidates = [pattern] if scan.has_dir(pattern) else []
        for path in candidates:
            manifest = f"{path}/{manifest_name}"
            if not scan.has(manifest):
                continue
            name = None
            if manifest_name == "package.json":
                data = load_json(scan.path(manifest))
                name = data.get("name") if isinstance(data, dict) else None
            elif manifest_name == "Cargo.toml":
                data = load_toml(scan.path(manifest)) or {}
                name = (data.get("package") or {}).get("name")
            elif manifest_name == "pyproject.toml":
                data = load_toml(scan.path(manifest)) or {}
                name = (data.get("project") or {}).get("name")
            packages.append({"name": name or path.rsplit("/", 1)[-1],
                             "path": path, "manifest": manifest})
    return sorted(packages, key=lambda p: p["path"])


def build_workspace(scan: Scan, ecosystems):
    tool, packages = None, []
    root_pkg = load_json(scan.path("package.json")) if scan.has("package.json") else None

    if scan.has("pnpm-workspace.yaml"):
        scan.fingerprint("pnpm-workspace.yaml")
        text = read_text(scan.path("pnpm-workspace.yaml")) or ""
        globs = re.findall(r"^\s*-\s*['\"]?([^'\"\n#]+?)['\"]?\s*$", text, re.M)
        found = _expand_members(scan, globs, "package.json")
        if found:
            tool, packages = "pnpm-workspaces", found
    if not packages and isinstance(root_pkg, dict) and root_pkg.get("workspaces"):
        ws = root_pkg["workspaces"]
        globs = ws.get("packages", []) if isinstance(ws, dict) else ws
        found = _expand_members(scan, globs, "package.json")
        if found:
            lock = first_existing(scan, NODE_LOCKFILES)
            tool = "yarn-workspaces" if lock == "yarn.lock" else "npm-workspaces"
            packages = found
    if not packages and scan.has("Cargo.toml"):
        data = load_toml(scan.path("Cargo.toml")) or {}
        members = (data.get("workspace") or {}).get("members") if isinstance(
            data.get("workspace"), dict) else None
        found = _expand_members(scan, members, "Cargo.toml")
        if found:
            tool, packages = "cargo-workspace", found
    if not packages and scan.has("go.work"):
        scan.fingerprint("go.work")
        text = read_text(scan.path("go.work")) or ""
        uses = re.findall(r"^\s*(?:use\s+)?\.?/?([\w./\-]+)\s*$", text, re.M)
        found = _expand_members(scan, [u for u in uses if u not in ("use", "(", ")")],
                                "go.mod")
        if found:
            tool, packages = "go-workspace", found
    if not packages and scan.has("pyproject.toml"):
        data = load_toml(scan.path("pyproject.toml")) or {}
        members = (((data.get("tool") or {}).get("uv") or {}).get("workspace") or {}
                   ).get("members") if isinstance(data.get("tool"), dict) else None
        found = _expand_members(scan, members, "pyproject.toml")
        if found:
            tool, packages = "uv-workspace", found

    # A task runner sitting on top of an existing workspace names the workspace tool.
    for marker, name in (("turbo.json", "turborepo"), ("nx.json", "nx"),
                         ("lerna.json", "lerna")):
        if scan.has(marker):
            scan.fingerprint(marker)
            tool = name
            break
    return {"type": "monorepo" if packages else "single", "tool": tool,
            "packages": packages}


# --------------------------------------------------------------------------------
# Languages
# --------------------------------------------------------------------------------

def build_languages(scan: Scan, ecosystems, source_roots):
    counts = {}
    for rel in scan.files:
        ext = os.path.splitext(rel)[1].lower()
        lang = LANGUAGE_BY_EXT.get(ext)
        if lang:
            counts[lang] = counts.get(lang, 0) + 1

    versions = {}
    for eco in ecosystems:
        rt = eco.get("runtime") or {}
        if eco["language"] in ("Go", "Rust", "Python", "PHP", "Ruby", "Dart", "Swift",
                               "Elixir") and rt.get("version"):
            versions.setdefault(eco["language"], (rt["version"], rt.get("source")))
        if eco["language"] in ("TypeScript", "JavaScript"):
            for group in eco["_deps"].values():
                for dep in group:
                    if dep["name"] == "typescript":
                        versions.setdefault("TypeScript",
                                            (dep["resolved"] or dep["declared"],
                                             dep["source"]))

    languages = []
    for name, count in counts.items():
        version, source = versions.get(name, (None, None))
        languages.append({"name": name, "version": version, "source": source,
                          "primary": False, "fileCount": count})
    languages.sort(key=lambda entry: (-entry["fileCount"], entry["name"]))
    # Markup and stylesheet counts must not out-vote the language the project is
    # written in, so only languages an ecosystem actually declared can be primary.
    declared = {eco["language"] for eco in ecosystems}
    for entry in languages:
        if entry["name"] in declared:
            entry["primary"] = True
            break
    else:
        if languages:
            languages[0]["primary"] = True
    return languages


# --------------------------------------------------------------------------------
# Frameworks
# --------------------------------------------------------------------------------

def build_frameworks(scan: Scan, ecosystems):
    frameworks, seen = [], set()
    for eco in ecosystems:
        unclassified = []
        for group_name, group in eco["_deps"].items():
            for dep in group:
                name = dep["name"]
                category = FRAMEWORKS.get(name)
                if category is None:
                    if group_name in ("runtime", "dev") and name not in unclassified:
                        unclassified.append(name)
                    continue
                key = (eco["id"], name)
                if key in seen:
                    continue
                seen.add(key)
                frameworks.append({
                    "name": name,
                    "version": dep["resolved"] or dep["declared"],
                    "category": category,
                    "ecosystem": eco["id"],
                    "evidence": dep["source"],
                })
        if unclassified:
            scan.note(f"{eco['id']}: {len(unclassified)} dependencies are not in the "
                      "framework table and were left unclassified: "
                      + ", ".join(sorted(unclassified)))
    order = {cat: i for i, cat in enumerate(PRIMARY_FRAMEWORK_ORDER)}
    frameworks.sort(key=lambda f: (order.get(f["category"], 99), f["name"]))
    return frameworks


# --------------------------------------------------------------------------------
# Tooling
#
# A tool is reported only when a config file proves it. `config` is that file.
# --------------------------------------------------------------------------------

TOOLING_MARKERS = {
    "linters": [
        ("eslint", [".eslintrc", ".eslintrc.js", ".eslintrc.cjs", ".eslintrc.json",
                    ".eslintrc.yaml", ".eslintrc.yml", "eslint.config.js",
                    "eslint.config.mjs", "eslint.config.cjs", "eslint.config.ts"]),
        ("biome", ["biome.json", "biome.jsonc"]),
        ("oxlint", [".oxlintrc.json"]),
        ("ruff", ["ruff.toml", ".ruff.toml"]),
        ("flake8", [".flake8"]),
        ("pylint", [".pylintrc", "pylintrc"]),
        ("golangci-lint", [".golangci.yml", ".golangci.yaml", ".golangci.toml"]),
        ("clippy", ["clippy.toml", ".clippy.toml"]),
        ("rubocop", [".rubocop.yml"]),
        ("phpstan", ["phpstan.neon", "phpstan.neon.dist"]),
        ("credo", [".credo.exs"]),
        ("stylelint", [".stylelintrc", ".stylelintrc.json", "stylelint.config.js"]),
    ],
    "formatters": [
        ("prettier", [".prettierrc", ".prettierrc.json", ".prettierrc.js",
                      ".prettierrc.cjs", ".prettierrc.yaml", ".prettierrc.yml",
                      "prettier.config.js", "prettier.config.mjs"]),
        ("biome", ["biome.json", "biome.jsonc"]),
        ("black", []),
        ("rustfmt", ["rustfmt.toml", ".rustfmt.toml"]),
        ("dprint", ["dprint.json"]),
        ("editorconfig", [".editorconfig"]),
    ],
    "testRunners": [
        ("jest", ["jest.config.js", "jest.config.ts", "jest.config.mjs",
                  "jest.config.cjs", "jest.config.json"]),
        ("vitest", ["vitest.config.ts", "vitest.config.js", "vitest.config.mts"]),
        ("playwright", ["playwright.config.ts", "playwright.config.js"]),
        ("cypress", ["cypress.config.ts", "cypress.config.js", "cypress.json"]),
        ("mocha", [".mocharc.json", ".mocharc.yml", ".mocharc.cjs"]),
        ("pytest", ["pytest.ini", "conftest.py", "tests/conftest.py"]),
        ("karma", ["karma.conf.js"]),
    ],
    "typeCheckers": [
        ("typescript", ["tsconfig.json", "tsconfig.base.json", "jsconfig.json"]),
        ("mypy", ["mypy.ini", ".mypy.ini"]),
        ("pyright", ["pyrightconfig.json"]),
        ("flow", [".flowconfig"]),
    ],
    "buildTools": [
        ("vite", ["vite.config.ts", "vite.config.js", "vite.config.mts"]),
        ("webpack", ["webpack.config.js", "webpack.config.ts"]),
        ("rollup", ["rollup.config.js", "rollup.config.mjs", "rollup.config.ts"]),
        ("esbuild", ["esbuild.config.js"]),
        ("rspack", ["rspack.config.js", "rspack.config.ts"]),
        ("tsup", ["tsup.config.ts"]),
        ("next", ["next.config.js", "next.config.mjs", "next.config.ts"]),
        ("nuxt", ["nuxt.config.ts", "nuxt.config.js"]),
        ("astro", ["astro.config.mjs", "astro.config.ts"]),
        ("svelte", ["svelte.config.js"]),
        ("vue", ["vue.config.js"]),
        ("turbo", ["turbo.json"]),
        ("nx", ["nx.json"]),
        ("lerna", ["lerna.json"]),
        ("tailwindcss", ["tailwind.config.js", "tailwind.config.ts",
                         "tailwind.config.cjs", "tailwind.config.mjs"]),
        ("postcss", ["postcss.config.js", "postcss.config.mjs", "postcss.config.cjs"]),
        ("make", ["Makefile", "makefile", "GNUmakefile"]),
        ("task", ["Taskfile.yml", "Taskfile.yaml"]),
        ("just", ["justfile", "Justfile"]),
        ("tox", ["tox.ini"]),
        ("gradle", ["build.gradle", "build.gradle.kts", "settings.gradle",
                    "settings.gradle.kts"]),
        ("maven", ["pom.xml"]),
    ],
    "gitHooks": [
        ("husky", [".husky/pre-commit", ".husky/commit-msg"]),
        ("lefthook", ["lefthook.yml", "lefthook.yaml", "lefthook.toml"]),
        ("pre-commit", [".pre-commit-config.yaml"]),
        ("commitlint", ["commitlint.config.js", "commitlint.config.mjs",
                        "commitlint.config.cjs", ".commitlintrc.json"]),
        ("overcommit", [".overcommit.yml"]),
    ],
    "ci": [
        ("github-actions", []),
        ("gitlab-ci", [".gitlab-ci.yml"]),
        ("circleci", [".circleci/config.yml"]),
        ("jenkins", ["Jenkinsfile"]),
        ("azure-pipelines", ["azure-pipelines.yml"]),
        ("drone", [".drone.yml"]),
        ("bitbucket-pipelines", ["bitbucket-pipelines.yml"]),
        ("travis", [".travis.yml"]),
    ],
    "containers": [
        ("docker", ["Dockerfile", "dockerfile"]),
        ("docker-compose", ["compose.yaml", "compose.yml", "docker-compose.yml",
                            "docker-compose.yaml"]),
        ("devcontainer", [".devcontainer/devcontainer.json"]),
        ("kubernetes", ["k8s/kustomization.yaml", "kustomization.yaml"]),
        ("helm", ["Chart.yaml"]),
    ],
}


def build_tooling(scan: Scan, ecosystems):
    versions = {}
    for eco in ecosystems:
        for group in eco["_deps"].values():
            for dep in group:
                versions.setdefault(dep["name"], dep["resolved"] or dep["declared"])
    alias = {"biome": "@biomejs/biome", "playwright": "@playwright/test",
             "typescript": "typescript", "next": "next", "nuxt": "nuxt",
             "tailwindcss": "tailwindcss", "black": "black", "pytest": "pytest",
             "ruff": "ruff", "mypy": "mypy", "turbo": "turbo", "nx": "nx"}

    tooling = {}
    for category, entries in TOOLING_MARKERS.items():
        found = []
        for name, markers in entries:
            config = first_existing(scan, markers)
            proved = config is not None
            # Two tools are never proved by a config file of their own: GitHub
            # Actions is a directory, and black needs no config at all.
            if not proved and name == "github-actions" and scan.has_dir(".github/workflows"):
                config, proved = ".github/workflows", True
            if not proved and name == "black" and "black" in versions:
                proved = True
            if not proved:
                continue
            key = alias.get(name, name)
            found.append({"name": name, "version": versions.get(key),
                          "config": config})
        tooling[category] = sorted(found, key=lambda t: t["name"])

    # Python tools are usually configured in a [tool.*] table inside pyproject.toml
    # rather than in a config file of their own.
    for eco in ecosystems:
        if not eco["manifest"].endswith("pyproject.toml"):
            continue
        tables = (load_toml(scan.path(eco["manifest"])) or {}).get("tool")
        if not isinstance(tables, dict):
            continue
        for name, category in (("ruff", "linters"), ("flake8", "linters"),
                               ("pylint", "linters"), ("black", "formatters"),
                               ("isort", "formatters"), ("mypy", "typeCheckers"),
                               ("pyright", "typeCheckers"), ("pytest", "testRunners")):
            if name not in tables:
                continue
            if any(t["name"] == name for t in tooling.get(category, [])):
                continue
            tooling.setdefault(category, []).append(
                {"name": name, "version": versions.get(name),
                 "config": f"{eco['manifest']}#tool.{name}"})
    for category in tooling:
        tooling[category] = sorted(tooling[category], key=lambda t: t["name"])

    tooling["packageManagers"] = sorted(
        ({"name": eco["packageManager"]["name"],
          "version": eco["packageManager"]["version"],
          "config": eco["packageManager"]["source"]}
         for eco in ecosystems if eco["packageManager"]["name"]),
        key=lambda t: (t["name"], t["config"] or ""))
    # Fixed key order, summary-first within the block.
    return {key: tooling.get(key, []) for key in
            ("packageManagers", "linters", "formatters", "testRunners",
             "typeCheckers", "buildTools", "gitHooks", "ci", "containers")}


# --------------------------------------------------------------------------------
# Scripts and commands
# --------------------------------------------------------------------------------

def read_makefile_targets(scan: Scan):
    rel = first_existing(scan, ["Makefile", "makefile", "GNUmakefile"])
    if rel is None:
        return {}
    scan.fingerprint(rel)
    targets, current = {}, None
    for line in (read_text(scan.path(rel)) or "").splitlines():
        m = re.match(r"^([A-Za-z0-9_][A-Za-z0-9_.\-]*)\s*:(?!=)\s*(.*)$", line)
        if m:
            current = m.group(1)
            targets.setdefault(current, [])
            continue
        if line.startswith("\t") and current:
            targets[current].append(line.strip())
            continue
        if line.strip() and not line[0].isspace():
            current = None
    return {k: " ; ".join(v)[:400] for k, v in sorted(targets.items())
            if not k.startswith(".")}


def read_taskfile(scan: Scan):
    rel = first_existing(scan, ["Taskfile.yml", "Taskfile.yaml"])
    if rel is None:
        return {}
    scan.fingerprint(rel)
    text = read_text(scan.path(rel)) or ""
    tasks, in_tasks = {}, False
    for line in text.splitlines():
        if re.match(r"^tasks:\s*$", line):
            in_tasks = True
            continue
        if line and not line[0].isspace():
            in_tasks = False
        if in_tasks:
            m = re.match(r"^  ([A-Za-z0-9_:\-]+):\s*$", line)
            if m:
                tasks.setdefault(m.group(1), "")
    return dict(sorted(tasks.items()))


def build_scripts(scan: Scan, ecosystems):
    scripts = {}
    for eco in ecosystems:
        if eco["_scripts"]:
            scripts[eco["id"]] = eco["_scripts"]
    make = read_makefile_targets(scan)
    if make:
        scripts["make"] = make
    task = read_taskfile(scan)
    if task:
        scripts["task"] = task
    return scripts


NODE_RUN = {"npm": "npm run", "pnpm": "pnpm", "yarn": "yarn", "bun": "bun run",
            "deno": "deno task"}
NODE_INSTALL = {"npm": "npm install", "pnpm": "pnpm install", "yarn": "yarn install",
                "bun": "bun install", "deno": "deno install"}

COMMAND_SLOTS = ["install", "dev", "build", "test", "lint", "typecheck", "format"]
SCRIPT_ALIASES = {
    "dev": ["dev", "start:dev", "serve", "start", "watch"],
    "build": ["build", "compile"],
    "test": ["test", "test:unit", "tests"],
    "lint": ["lint", "lint:check", "check"],
    "typecheck": ["typecheck", "type-check", "tsc", "types"],
    "format": ["format", "fmt", "format:check"],
}


def build_commands(scan: Scan, ecosystems, primary_language, tooling):
    commands = {slot: None for slot in COMMAND_SLOTS}
    primary = next((e for e in ecosystems if e["language"] == primary_language
                    and e["_prefix"] == ""), None)
    if primary is None:
        primary = next((e for e in ecosystems if e["_prefix"] == ""), None)
    if primary is None:
        primary = ecosystems[0] if ecosystems else None
    if primary is None:
        return commands

    lang = primary["language"]
    table = primary["_scripts"]
    tool_names = {t["name"] for group in tooling.values() for t in group}

    if lang in ("TypeScript", "JavaScript"):
        pm = primary["packageManager"]["name"] or "npm"
        runner = NODE_RUN.get(pm, "npm run")
        commands["install"] = NODE_INSTALL.get(pm, "npm install")
        for slot in ("dev", "build", "test", "lint", "typecheck", "format"):
            for candidate in SCRIPT_ALIASES[slot]:
                if candidate in table:
                    commands[slot] = f"{runner} {candidate}"
                    break
    elif lang == "Python":
        pm = primary["packageManager"]["name"]
        prefix = {"uv": "uv run ", "poetry": "poetry run ", "pdm": "pdm run ",
                  "pipenv": "pipenv run "}.get(pm, "")
        commands["install"] = {"uv": "uv sync", "poetry": "poetry install",
                               "pdm": "pdm install", "pipenv": "pipenv install"}.get(
            pm, "pip install -r requirements.txt" if pm == "pip" else None)
        if "pytest" in tool_names or any(d["name"] == "pytest"
                                         for g in primary["_deps"].values() for d in g):
            commands["test"] = f"{prefix}pytest"
        if "ruff" in tool_names or any(d["name"] == "ruff"
                                       for g in primary["_deps"].values() for d in g):
            commands["lint"] = f"{prefix}ruff check ."
            commands["format"] = f"{prefix}ruff format ."
        if "mypy" in tool_names or any(d["name"] == "mypy"
                                       for g in primary["_deps"].values() for d in g):
            commands["typecheck"] = f"{prefix}mypy ."
        if "black" in tool_names and commands["format"] is None:
            commands["format"] = f"{prefix}black ."
    elif lang == "Go":
        commands.update(install="go mod download", build="go build ./...",
                        test="go test ./...", format="gofmt -l -w .")
        if "golangci-lint" in tool_names:
            commands["lint"] = "golangci-lint run"
        commands["typecheck"] = "go vet ./..."
    elif lang == "Rust":
        commands.update(install="cargo fetch", build="cargo build",
                        test="cargo test", format="cargo fmt",
                        typecheck="cargo check")
        if "clippy" in tool_names:
            commands["lint"] = "cargo clippy"
    elif lang == "Ruby":
        commands.update(install="bundle install", test="bundle exec rspec")
        if "rubocop" in tool_names:
            commands["lint"] = "bundle exec rubocop"
    elif lang == "PHP":
        commands.update(install="composer install", test="vendor/bin/phpunit")
    elif lang == "Elixir":
        commands.update(install="mix deps.get", build="mix compile",
                        test="mix test", format="mix format")
    elif lang == "Dart":
        commands.update(install="dart pub get", test="dart test",
                        format="dart format .", typecheck="dart analyze")
    elif lang in ("Java", "Kotlin"):
        pm = primary["packageManager"]["name"]
        if pm == "gradle":
            commands.update(install="./gradlew dependencies", build="./gradlew build",
                            test="./gradlew test")
        else:
            commands.update(install="mvn dependency:resolve", build="mvn package",
                            test="mvn test")
    elif lang in ("C#", "F#"):
        commands.update(install="dotnet restore", build="dotnet build",
                        test="dotnet test", format="dotnet format")

    make = read_makefile_targets(scan)
    for slot in COMMAND_SLOTS:
        if commands[slot] is None and slot in make:
            commands[slot] = f"make {slot}"
    return commands


# --------------------------------------------------------------------------------
# Entry points and structure
# --------------------------------------------------------------------------------

# path -> (kind, evidence). Checked as literal paths first, then the glob table below.
ENTRY_FILES = [
    ("manage.py", "cli", "Django management entry point"),
    ("wsgi.py", "server", "WSGI callable"), ("asgi.py", "server", "ASGI callable"),
    ("app.py", "app", "module-level application object"),
    ("main.py", "app", "module main"), ("src/main.py", "app", "module main"),
    ("app/main.py", "server", "ASGI/FastAPI application module"),
    ("main.go", "app", "package main"),
    ("src/main.rs", "app", "Cargo binary target"),
    ("src/lib.rs", "library", "Cargo library target"),
    ("config.ru", "server", "Rack entry point"),
    ("public/index.php", "server", "PHP front controller"),
    ("artisan", "cli", "Laravel console entry point"),
    ("lib/main.dart", "app", "Flutter application entry point"),
    ("app/layout.tsx", "app", "Next.js App Router root layout"),
    ("src/app/layout.tsx", "app", "Next.js App Router root layout"),
    ("pages/_app.tsx", "app", "Next.js Pages Router application"),
    ("src/pages/_app.tsx", "app", "Next.js Pages Router application"),
    ("src/main.ts", "app", "bundler entry module"),
    ("src/main.tsx", "app", "bundler entry module"),
    ("src/main.js", "app", "bundler entry module"),
    ("server.ts", "server", "server entry module"),
    ("server.js", "server", "server entry module"),
    ("src/server.ts", "server", "server entry module"),
    ("worker.ts", "worker", "worker entry module"),
    ("src/worker.ts", "worker", "worker entry module"),
    ("worker.py", "worker", "worker entry module"),
]

ENTRY_GLOBS = [
    (r"^(?:src/)?[^/]+/(?:main|app)\.py$", "app", "module-level application object"),
    (r"^(?:src/)?[^/]+/(?:asgi|wsgi)\.py$", "server", "ASGI/WSGI callable"),
    (r"^cmd/[^/]+/main\.go$", "cli", "Go command package"),
    (r"^src/bin/[^/]+\.rs$", "cli", "Cargo binary target"),
    (r"^Sources/[^/]+/main\.swift$", "cli", "SwiftPM executable target"),
    (r"^(?:src/)?migrations/[^/]+\.(?:py|ts|sql)$", "migration", "migration script"),
    (r"^(?:prisma/)?migrations/[^/]+/migration\.sql$", "migration", "Prisma migration"),
    (r"^alembic/versions/[^/]+\.py$", "migration", "Alembic revision"),
    (r"^db/migrate/[^/]+\.rb$", "migration", "Rails migration"),
]

MAX_ENTRY_POINTS = 60


def build_entry_points(scan: Scan, ecosystems):
    entries, seen = [], set()

    def add(path, kind, evidence):
        if path in seen or not scan.has(path):
            return
        seen.add(path)
        entries.append({"path": path, "kind": kind, "evidence": evidence})

    for eco in ecosystems:
        manifest = eco.get("_manifest")
        if not isinstance(manifest, dict) or not eco["manifest"].endswith("package.json"):
            continue
        prefix = eco["_prefix"]
        binfield = manifest.get("bin")
        if isinstance(binfield, str):
            add(join(prefix, binfield.lstrip("./")), "cli",
                f"{eco['manifest']}#bin")
        elif isinstance(binfield, dict):
            for target in binfield.values():
                add(join(prefix, str(target).lstrip("./")), "cli",
                    f"{eco['manifest']}#bin")
        for field in ("main", "module"):
            value = manifest.get(field)
            if isinstance(value, str):
                add(join(prefix, value.lstrip("./")), "library",
                    f"{eco['manifest']}#{field}")
    for eco in ecosystems:
        if eco["language"] != "Python":
            continue
        prefix = eco["_prefix"]
        for name, target in eco["_scripts"].items():
            if ":" not in str(target):
                continue
            module = str(target).split(":")[0].replace(".", "/") + ".py"
            for candidate in (join(prefix, module), join(prefix, f"src/{module}"),
                              module, f"src/{module}"):
                if scan.has(candidate):
                    add(candidate, "cli", f"{eco['manifest']}#scripts.{name}")
                    break

    # The literal table is relative to a package root, so a monorepo has to try it
    # under every package prefix as well as at the top.
    prefixes = [""] + sorted({eco["_prefix"] for eco in ecosystems if eco["_prefix"]})
    for prefix in prefixes:
        for path, kind, evidence in ENTRY_FILES:
            add(join(prefix, path), kind, evidence)
    for pattern, kind, evidence in ENTRY_GLOBS:
        for path in scan.glob(pattern):
            if len(entries) >= MAX_ENTRY_POINTS:
                scan.note(f"more than {MAX_ENTRY_POINTS} entry points matched; the list "
                          "was truncated")
                break
            add(path, kind, evidence)

    entries.sort(key=lambda e: (e["kind"], e["path"]))
    return entries


SOURCE_ROOT_NAMES = ["src", "app", "apps", "lib", "libs", "packages", "cmd", "pkg",
                     "internal", "server", "api", "components", "modules", "source",
                     "Sources", "crates", "services"]
TEST_ROOT_NAMES = ["test", "tests", "__tests__", "spec", "specs", "e2e", "cypress",
                   "integration", "Tests"]
DOC_ROOT_NAMES = ["docs", "doc", "documentation", "website"]

CONFIG_FILE_PATTERN = re.compile(
    r"^(?:[\w.\-]*config\.[\w.]+|\.[\w.\-]*rc(?:\.[\w]+)?|tsconfig[\w.]*\.json"
    r"|jsconfig\.json|Dockerfile|dockerfile|compose\.ya?ml|docker-compose\.ya?ml"
    r"|Makefile|makefile|GNUmakefile|Taskfile\.ya?ml|justfile|Justfile"
    r"|\.env\.example|\.env\.sample|\.editorconfig|\.nvmrc|\.node-version"
    r"|\.python-version|\.ruby-version|\.tool-versions|rust-toolchain(?:\.toml)?"
    r"|turbo\.json|nx\.json|lerna\.json|pnpm-workspace\.ya?ml|global\.json"
    r"|lefthook\.(?:ya?ml|toml)|\.pre-commit-config\.yaml|\.gitlab-ci\.yml"
    r"|Jenkinsfile|azure-pipelines\.yml|tox\.ini|pytest\.ini|mypy\.ini)$")


def build_structure(scan: Scan, ecosystems):
    top_dirs = sorted({d for d in scan.dirs if "/" not in d})
    source_roots = [d for d in SOURCE_ROOT_NAMES if d in top_dirs]
    test_roots = [d for d in TEST_ROOT_NAMES if d in top_dirs]
    # A package's own src/ counts too, so a monorepo reports where its code lives.
    for eco in ecosystems:
        prefix = eco["_prefix"]
        if not prefix:
            continue
        for name in ("src", "lib", "app"):
            candidate = f"{prefix}/{name}"
            if scan.has_dir(candidate) and candidate not in source_roots:
                source_roots.append(candidate)
        if prefix not in source_roots and not any(
                prefix.startswith(root + "/") for root in source_roots):
            source_roots.append(prefix)
    for eco in ecosystems:
        for name in TEST_ROOT_NAMES:
            candidate = join(eco["_prefix"], name)
            if scan.has_dir(candidate) and candidate not in test_roots:
                test_roots.append(candidate)

    config_files = sorted(f for f in scan.files
                          if "/" not in f and CONFIG_FILE_PATTERN.match(f))
    for eco in ecosystems:
        if eco["manifest"] not in config_files:
            config_files.append(eco["manifest"])
    doc_roots = [d for d in DOC_ROOT_NAMES if d in top_dirs]
    if scan.has("README.md"):
        doc_roots.append("README.md")
    return {"sourceRoots": sorted(set(source_roots)),
            "testRoots": sorted(set(test_roots)),
            "configFiles": sorted(set(config_files)),
            "docRoots": sorted(set(doc_roots))}


# --------------------------------------------------------------------------------
# project / summary
# --------------------------------------------------------------------------------

def build_project(scan: Scan, ecosystems):
    blank = {"name": None, "version": None, "description": None, "license": None,
             "private": None, "repository": None}
    root = next((e for e in ecosystems if e["_prefix"] == ""), None)
    if root is None:
        return blank
    if root["manifest"].endswith("package.json"):
        m = root["_manifest"]
        repo = m.get("repository")
        if isinstance(repo, dict):
            repo = repo.get("url")
        return {"name": m.get("name"), "version": m.get("version"),
                "description": m.get("description"),
                "license": m.get("license") if isinstance(m.get("license"), str) else None,
                "private": m.get("private") if isinstance(m.get("private"), bool) else None,
                "repository": repo}
    info = root.get("_project") or {}
    out = dict(blank)
    for key in ("name", "version", "description", "license", "repository"):
        value = info.get(key)
        out[key] = str(value) if isinstance(value, (str, int, float)) else None
    return out


def build_summary_stack(languages, frameworks, ecosystems):
    primary_lang = next((l["name"] for l in languages if l["primary"]), None)
    order = {cat: i for i, cat in enumerate(PRIMARY_FRAMEWORK_ORDER)}
    ranked = sorted((f for f in frameworks if f["category"] in order),
                    key=lambda f: (order[f["category"]], f["name"]))
    parts = []
    if primary_lang:
        parts.append(primary_lang)
    if ranked:
        top = ranked[0]
        parts.append(f"{top['name']} {top['version']}" if top["version"] else top["name"])
    root = next((e for e in ecosystems
                 if e["_prefix"] == "" and e["language"] == primary_lang), None)
    if root is None:
        root = next((e for e in ecosystems if e["_prefix"] == ""), None)
    if root and root["packageManager"]["name"]:
        pm = root["packageManager"]
        parts.append(f"{pm['name']} {pm['version']}" if pm["version"] else pm["name"])
    return " / ".join(parts) if parts else "unknown"


# --------------------------------------------------------------------------------
# Document assembly
# --------------------------------------------------------------------------------

def empty_analysis():
    """Every key present and empty, so --init leaves the model something to fill in
    and every later refresh has something concrete to preserve."""
    return {
        "architecture": None,
        "conventions": [],
        "services": {"databases": [], "caches": [], "queues": [], "external": []},
        "constraints": [],
        "notes": [],
    }


def build_document(root: Path, mode: str, max_depth: int) -> dict:
    scan = Scan(root, max_depth)
    ecosystems = collect_ecosystems(scan)
    if not ecosystems:
        scan.note("no manifest of any known ecosystem was found under the project root")

    workspace = build_workspace(scan, ecosystems)
    structure = build_structure(scan, ecosystems)
    languages = build_languages(scan, ecosystems, structure["sourceRoots"])
    frameworks = build_frameworks(scan, ecosystems)
    tooling = build_tooling(scan, ecosystems)
    project = build_project(scan, ecosystems)
    primary_language = next((l["name"] for l in languages if l["primary"]), None)

    declared_languages = sorted({eco["language"] for eco in ecosystems})
    if len(declared_languages) > 1:
        scan.note(
            "this project declares more than one ecosystem language ("
            + ", ".join(declared_languages)
            + f"); `{primary_language}` was marked primary on file count alone. "
              "Resolve which one the project actually is in `analysis`.")

    dependencies = {}
    for eco in ecosystems:
        dependencies[eco["id"]] = eco["_deps"]

    fingerprints = {}
    for rel in sorted(scan.fingerprint_paths):
        digest = sha256_of(scan.path(rel))
        if digest:
            fingerprints[rel] = digest

    return {
        "schemaVersion": SCHEMA_VERSION,
        "generatedAt": None,  # stamped by finalize()
        "generatedBy": {"skill": SKILL_NAME, "scriptVersion": SCRIPT_VERSION,
                        "mode": mode},
        "summary": {
            "stack": build_summary_stack(languages, frameworks, ecosystems),
            "description": None,
        },
        "project": project,
        "workspace": workspace,
        "ecosystems": [{k: eco[k] for k in
                        ("id", "language", "manifest", "lockfile", "packageManager",
                         "runtime")} for eco in ecosystems],
        "languages": languages,
        "frameworks": frameworks,
        "dependencies": dependencies,
        "tooling": tooling,
        "scripts": build_scripts(scan, ecosystems),
        "commands": build_commands(scan, ecosystems, primary_language, tooling),
        "entryPoints": build_entry_points(scan, ecosystems),
        "structure": structure,
        "analysis": empty_analysis(),
        "unresolved": scan.unresolved,
        "fingerprints": fingerprints,
    }


def merge(fresh: dict, existing: dict) -> dict:
    """Preservation is by top-level key, never a deep merge.

    A deep merge would let a stale nested value survive a dependency removal, so the
    script-owned keys are replaced wholesale and the model-owned ones are copied
    across untouched. The only normalisation applied to the model's block is adding
    keys the schema requires and the existing file lacks; present values are never
    read or rewritten.
    """
    out = {}
    for key, value in fresh.items():
        if key in MODEL_OWNED_KEYS:
            kept = existing.get(key)
            if isinstance(kept, dict):
                merged = dict(value)
                merged.update(kept)
                for sub, default in value.items():
                    if isinstance(default, dict) and isinstance(merged.get(sub), dict):
                        filled = dict(default)
                        filled.update(merged[sub])
                        merged[sub] = filled
                out[key] = merged
            else:
                out[key] = value
        elif key in MIXED_KEYS:
            merged = dict(value)
            kept = existing.get(key)
            if isinstance(kept, dict):
                for field in MIXED_KEYS[key]:
                    if field in kept:
                        merged[field] = kept[field]
            out[key] = merged
        else:
            out[key] = value
    return out


def finalize(fresh: dict, existing, mode: str):
    """Stamp generatedAt only when the document actually changed.

    A refresh that finds nothing new leaves the timestamp — and therefore the file —
    exactly as it was, so running the script never dirties git on its own.
    """
    doc = merge(fresh, existing) if isinstance(existing, dict) else dict(fresh)
    doc["generatedBy"] = {"skill": SKILL_NAME, "scriptVersion": SCRIPT_VERSION,
                          "mode": mode}
    volatile = ("generatedAt", "generatedBy")
    if isinstance(existing, dict):
        new_cmp = {k: v for k, v in doc.items() if k not in volatile}
        old_cmp = {k: v for k, v in existing.items() if k not in volatile}
        if new_cmp == old_cmp:
            doc["generatedAt"] = existing.get("generatedAt")
            if isinstance(existing.get("generatedBy"), dict):
                doc["generatedBy"] = existing["generatedBy"]
            return doc, False
    doc["generatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return doc, True


def serialize(doc: dict) -> str:
    return json.dumps(doc, indent=2, ensure_ascii=False) + "\n"


# --------------------------------------------------------------------------------
# CLI
# --------------------------------------------------------------------------------

def find_root(explicit):
    if explicit:
        return Path(explicit).expanduser().resolve()
    # The only subprocess this script ever runs. Absent or failing git is not an
    # error: the working directory is then the root.
    try:
        result = subprocess.run(["git", "rev-parse", "--show-toplevel"],
                                capture_output=True, text=True, timeout=5)
        if result.returncode == 0 and result.stdout.strip():
            return Path(result.stdout.strip()).resolve()
    except (OSError, subprocess.SubprocessError):
        pass
    return Path.cwd().resolve()


def load_existing(path: Path, log):
    if not path.exists():
        return None
    raw = read_text(path)
    try:
        data = json.loads(raw) if raw is not None else None
    except json.JSONDecodeError as exc:
        log(f"error: {path} exists but is not valid JSON ({exc}). Fix or delete it, "
            "or re-run the project-analyzer skill.")
        raise SystemExit(2)
    if not isinstance(data, dict):
        log(f"error: {path} does not contain a JSON object.")
        raise SystemExit(2)
    return data


def run_check(doc: dict, existing: dict, log) -> int:
    old = existing.get("fingerprints") if isinstance(existing.get("fingerprints"), dict) else {}
    new = doc.get("fingerprints") or {}
    added = sorted(set(new) - set(old))
    removed = sorted(set(old) - set(new))
    changed = sorted(p for p in set(new) & set(old) if new[p] != old[p])
    if not (added or removed or changed):
        log("project-info.json is current.")
        return 0
    log("project-info.json is stale:")
    for path in changed:
        log(f"  changed  {path}")
    for path in added:
        log(f"  added    {path}")
    for path in removed:
        log(f"  removed  {path}")
    log("Refresh it with: python3 .claude/scripts/update-project-info.py")
    return 1


def run_summary(existing: dict) -> int:
    summary = existing.get("summary") or {}
    print(summary.get("stack") or "unknown")
    description = summary.get("description")
    if description:
        print(description)
    for framework in existing.get("frameworks") or []:
        version = framework.get("version")
        print(f"  {framework.get('name')}"
              + (f" {version}" if version else "")
              + f"  [{framework.get('category')}]")
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(
        prog="update-project-info.py",
        description="Regenerate the script-owned half of project-info.json from a "
                    "project's manifests and lockfiles.")
    parser.add_argument("--root", help="project root (default: the git root, else cwd)")
    parser.add_argument("--init", action="store_true",
                        help="create project-info.json from scratch")
    parser.add_argument("--force", action="store_true",
                        help="with --init, overwrite an existing project-info.json")
    parser.add_argument("--check", action="store_true",
                        help="write nothing; exit 1 when the file is stale")
    parser.add_argument("--summary", action="store_true",
                        help="print summary.stack and the framework list, then exit")
    parser.add_argument("--stdout", action="store_true",
                        help="write the JSON to stdout instead of the file")
    parser.add_argument("--quiet", action="store_true", help="suppress progress output")
    parser.add_argument("--max-depth", type=int, default=DEFAULT_MAX_DEPTH,
                        help=f"how deep to walk the tree (default {DEFAULT_MAX_DEPTH})")
    parser.add_argument("--version", action="version",
                        version=f"update-project-info.py {SCRIPT_VERSION} "
                                f"(schema {SCHEMA_VERSION})")
    args = parser.parse_args(argv)

    def log(message):
        if not args.quiet:
            print(message, file=sys.stderr)

    if args.init and args.check:
        parser.error("--init and --check are mutually exclusive")
    if args.max_depth < 1:
        parser.error("--max-depth must be at least 1")

    root = find_root(args.root)
    if not root.is_dir():
        log(f"error: {root} is not a directory")
        return 2
    target = root / OUTPUT_NAME
    existing = load_existing(target, log)

    if args.summary:
        if existing is None:
            log(f"error: {target} does not exist. Run the project-analyzer skill first.")
            return 1
        return run_summary(existing)

    if args.init and existing is not None and not args.force and not args.stdout:
        log(f"refusing to overwrite {target}. Pass --force to replace it, or drop "
            "--init to refresh it in place.")
        return 1
    if not args.init and not args.check and existing is None:
        log(f"error: {target} does not exist, so there is nothing to refresh. "
            "Run the project-analyzer skill to create it, or pass --init.")
        return 1
    if args.check and existing is None:
        log(f"error: {target} does not exist. Run the project-analyzer skill first.")
        return 1

    mode = "init" if args.init else "refresh"
    fresh = build_document(root, mode, args.max_depth)

    if args.check:
        return run_check(fresh, existing, log)

    doc, changed = finalize(fresh, existing, mode)

    if args.stdout:
        sys.stdout.write(serialize(doc))
        return 0
    if not changed:
        log(f"{OUTPUT_NAME} is already current — not rewritten.")
        return 0
    target.write_text(serialize(doc), encoding="utf-8")
    eco_ids = [eco["id"] for eco in doc["ecosystems"]]
    log(f"wrote {target}")
    log(f"  stack        {doc['summary']['stack']}")
    log(f"  ecosystems   {', '.join(eco_ids) if eco_ids else 'none'}")
    log(f"  frameworks   {len(doc['frameworks'])}")
    counts = ", ".join(f"{eco}: {sum(len(g) for g in groups.values())}"
                       for eco, groups in doc["dependencies"].items())
    log(f"  dependencies {counts or 'none'}")
    if doc["unresolved"]:
        log(f"  unresolved   {len(doc['unresolved'])} note(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
