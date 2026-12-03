# Kavan Studio

An architecture-studio site and its own content-management dashboard, built on Next.js 16
(App Router, React 19, TypeScript strict, Cache Components). The public site is bilingual
(English/Persian); the dashboard behind `/dashboard` is where the studio edits every piece
of it — projects, design works, media, the studio page, the contact page, and the inbox
those visitors write into.

This project began as a port of a dependency-free static site (`legacy/` in this
repository's git history, deleted once its content and behaviour had fully moved into the
database and `src/`) and has since grown a write side: nothing here is edited by hand-typed
data anymore. What was true about the original site and still is:

- **Every image is drawn at runtime unless someone uploaded one.** `src/common/lib/art/`
  holds eight procedural SVG generators (elevation, massing, courtyard, section, plan, jali
  screen, site contour, portrait), seeded from a record's slug so a drawing is unique,
  reproducible, and identical on every render. This layer is pure (no `document`, `window`,
  `Date`, or `Math.random`) and runs on the server — `'use client'` must never be added
  under `src/common/lib/art/`.

  The dashboard grew photograph uploads, and **the drawings are the fallback, not a
  placeholder that got replaced**: a record with no photograph renders its generated art
  exactly as it always did, on the card and on its page, so a grid of 76 projects with two
  photographs among them still looks finished. Uploaded files live on local disk under
  `UPLOAD_DIR` and are served by the app itself at `/api/media/<path>` — see Deploying.

- **Persian is a first-class locale, not a translated string table.** `/en/...` and
  `/fa/...` are independently cached, independently crawlable routes; bilingual content is
  a pair of columns on one database row (`title_en` / `title_fa`), never a translations
  table, so every dashboard form edits both languages side by side.
- **Motion follows four invariants** — CSS owns every resting state, `anim.done` (never
  `anim.finished`), one shared `requestAnimationFrame`, frame-rate-independent damping — kept
  from the original build in `src/common/lib/motion/anim.ts` and enforced by tests.

## Architecture

This project follows the `nextjs-app-architecture` skill in
`.claude/skills/nextjs-app-architecture/`. Read `AGENTS.md` first — it is the router for
this codebase's specific decisions, deviations, and bans; the skill's `references/` hold the
general architecture the decisions are made against. In short:

```
src/app/            routing and composition only — no domain logic
src/modules/         one folder per feature: projects, design, media, studio, contact, dashboard
src/common/           shared, domain-agnostic: the design system, the data layer, schemas, i18n
```

Layering (`app → modules → common`, one way, no cross-module imports) is machine-enforced in
`eslint.config.mjs`.

## Running it

```bash
npm install
npm run dev                  # http://localhost:3000
```

The repo has ONE env file, `.env`, committed with the production values (`NEXT_PUBLIC_SITE_URL`,
`ADMIN_PASSWORD`, `SESSION_SECRET`, …). `compose.yaml` reads it as the runtime env and the build
secret, and forces `TURSO_DATABASE_URL` and `UPLOAD_DIR` to the container paths. For a local run,
point `TURSO_DATABASE_URL` at a `file:` database and **`UPLOAD_DIR`** at an ABSOLUTE directory
(dotenv does not expand `$PWD`). The live database is committed as `data/kavan.db`.

### Production (any server with Docker)

```bash
docker network create edge      # once — compose.yaml joins the external `edge` network
docker compose up -d --build    # `migrate` runs first, then `web` (container kavan_studio, port 3000)
```

Put a reverse proxy (with TLS) in front of port 3000 on the `edge` network. Uploaded images live in
the `uploads` Docker volume, not in git — copy them to the new server separately.

### The database

The schema lives in `src/common/services/schema.ts`; migrations are generated and committed
to `drizzle/` — `drizzle-kit push` is never the deploy path.

```bash
npm run db:migrate   # apply every committed migration
```

**There is no seed script.** The database was seeded once, during this project's migration
off a static site, from data files that lived at `legacy/` — that tree, and the one-time
`scripts/seed.ts` that read it, are gone from the working tree by design (AGENTS.md records
why, and the original content is still reachable in git history before the commit that
removed them). The database is now the only copy of the studio's content; there is nothing
left to re-seed FROM. To stand up a new environment, restore from a backup (below) rather
than re-running a migration script that no longer has a data source.

### The gate

```bash
npm run typecheck && npm run lint && npm run build && npm run test
```

All four pass, or the change is not done. `npm run typegen` regenerates framework route
types and should run first on a clean checkout, or after touching routing.

## Deploying

The app builds to a standalone Node server (`output: 'standalone'`) and ships as a
multi-stage Docker image (`Dockerfile`, `.dockerignore`).

**There are two stateful things, and both live outside the image.** The database is a
libSQL **file on the host**, bind mounted at `/data/db` — not a Turso instance, and nothing
in `compose.yaml` reaches a database over the network. Uploaded images are also files, on
the named `uploads` volume at `/data/uploads`.

> **Deploy without those two mounts and the studio's archive is destroyed.** A container's
> writable layer is discarded when the container is replaced, which is what a redeploy does.
> The site comes back looking like a fresh install and nothing anywhere reports an error.
> Do not remove them as tidying.

`compose.yaml` runs a one-off `migrate` service to completion before `web` starts. It
applies the committed migrations in `drizzle/` and hands `/data/db` to uid 1001, the
non-root user the web image runs as — a bind mount keeps the _host's_ ownership, unlike a
named volume, so without that `chown` the first dashboard save fails with `SQLITE_READONLY`.

### First run

1. **Put the database where compose expects it.** `data/kavan.db` is the studio's live
   content under compose; `data/` is gitignored apart from its `.gitkeep`.
   ```bash
   mkdir -p data && cp kavan.db data/kavan.db
   ```
   Starting fresh instead? Skip this — `migrate` creates and migrates an empty database,
   and the build falls back to `scripts/ci-fixture.ts` for its prerender (see below).
2. **Build and start.**

   ```bash
   docker compose build && docker compose up -d
   ```

   No `TURSO_DATABASE_URL` in your shell, no `.env` file, no network access to a database.
   The build copies `data/kavan.db` out of the build context into a throwaway
   `/tmp/build.db` and prerenders the studio's real pages from it, because
   `cacheComponents: true` requires every `generateStaticParams` to return at least one
   result — a build against an empty database fails outright. With no `data/kavan.db`
   present it falls back to `scripts/ci-fixture.ts`, the same one row per table CI uses.

   Editing the database changes the build context, so the next `docker compose build`
   regenerates the prerendered pages. That is intended; day-to-day dashboard edits do not
   need a rebuild, because Server Actions revalidate by cache tag.

### Routine operations

- **Back up the database** — it is one file, and `cp` is the whole procedure:
  ```bash
  sudo cp data/kavan.db backup-$(date +%F).db
  ```
  `sudo`, because `migrate` chowned it to uid 1001. Reading it with `sqlite3 data/kavan.db`
  needs no `sudo`; writing to it from the host does.
- **Back up the images too.** They are not in the database backup:
  ```bash
  docker run --rm -v pargar-studio_uploads:/data -v "$PWD:/backup" \
    alpine tar czf /backup/uploads-$(date +%F).tar.gz -C /data .
  ```
- **Migrations** run automatically on every `docker compose up`. Drizzle records each one in
  `__drizzle_migrations`, so a re-run is a no-op; that is what makes it safe to do every
  time rather than remembering to.
- **Public env vars are inlined at build time.** `NEXT_PUBLIC_SITE_URL` is set to
  `http://localhost:3000` in `compose.yaml`'s build args. Change it there for a real domain
  and rebuild — setting it on a running container does nothing. See the box at the top of
  `Dockerfile`.

### Reclaiming orphaned images

An image is written the moment it is uploaded, before the record referencing it is saved, so
an editor who uploads a picture and then closes the tab leaves a file nothing points at.
This is deliberate — see AGENTS.md for why a two-phase commit between a filesystem and a
database was not built for a studio's photographs — and the cost is that `UPLOAD_DIR` grows
slowly and forever unless it is swept.

The sweep is a set difference: every path on disk (`listAllStoredPaths()` in
`src/common/services/upload-store.ts`) minus every path any record references
(`projects.cover_image` and `gallery_en`, the same two on `design_works`, `media.cover_image`,
and `studio.founders[].image`). Run it manually a couple of times a year, or on a schedule;
**take a backup first**, and never delete a file younger than a day — one being uploaded
right now is legitimately unreferenced.

A dashboard write purges exactly the public cache tags that record touches
(`src/common/services/cache-tags.ts`), so a saved change is live at its public URL
immediately — no rebuild and no redeploy are needed for content changes, only for code
changes.
