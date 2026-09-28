# syntax=docker/dockerfile:1
#
# Multi-stage build on traced standalone output (`output: 'standalone'` in next.config.ts).
# The runtime image contains a Node runtime, the traced server, and nothing else: no
# node_modules tree, no source, no build toolchain.
#
# ╔══════════════════════════════════════════════════════════════════════════════════╗
# ║ THE PRODUCTION SURPRISE: PUBLIC ENV VARS ARE INLINED AT BUILD TIME.               ║
# ║                                                                                   ║
# ║ Every `NEXT_PUBLIC_*` value is baked into the JavaScript the browser downloads,    ║
# ║ during `npm run build`, by static text substitution. Consequences:                 ║
# ║                                                                                   ║
# ║  • Setting `NEXT_PUBLIC_SITE_URL` on a RUNNING container does nothing at all. The  ║
# ║    browser keeps calling whatever URL was present on the machine that built the    ║
# ║    image. This is consistently misdiagnosed as a caching or CORS problem.          ║
# ║  • They must be passed as build `ARG`s in the BUILDER stage (below), and they must ║
# ║    match what CI used, or the same source yields two different bundles.            ║
# ║  • One image per public-config target. Staging and production with different       ║
# ║    public URLs need different builds.                                              ║
# ║                                                                                   ║
# ║ SERVER-ONLY vars are the opposite: read per request at runtime, supplied by the     ║
# ║ orchestrator. This project's server-only set is `TURSO_DATABASE_URL`,               ║
# ║ `TURSO_AUTH_TOKEN`, `ADMIN_PASSWORD` and `SESSION_SECRET` — none of them is an ARG   ║
# ║ here, and none is baked into any layer (`docker history` reads a layer's build args ║
# ║ and copied files straight back out, so a secret ARG is a published secret).         ║
# ╚══════════════════════════════════════════════════════════════════════════════════╝
#
# THERE ARE NOW TWO STATEFUL THINGS AND BOTH LIVE OUTSIDE THE IMAGE.
#
# The DATABASE is a libSQL file on the host, bind mounted at `/data/db` — it is no longer a
# Turso instance reached over the network, and nothing in this image or in `compose.yaml`
# talks to one. UPLOADED IMAGES are files under `UPLOAD_DIR`, on the named `uploads` volume
# at `/data/uploads`. A container's writable layer is destroyed on every redeploy, which is
# what makes both of those mounts load-bearing rather than conveniences.
#
# Both mount points are created below, owned by the non-root user this image runs as.
# For the named volume that ownership is what Docker seeds the new volume FROM, so without
# it the volume arrives root-owned and the very FIRST upload fails in production and
# nowhere else. For the bind mount the HOST's ownership wins instead, which is why the
# one-off `migrate` service in `compose.yaml` chowns `/data/db` to the same uid before the
# web container ever starts.
#
# ONE IMAGE, AND IT IS SMALL. The runtime image also carries a single-file bundle of
# `scripts/migrate.ts` plus `drizzle/`, so the `migrate` service in `compose.yaml` runs from
# THIS image. It used to build the `builder` stage instead — full `node_modules`, source and
# build output, over 3 GB on disk — only to run one migration script. The runner is also
# plain Alpine plus the `node` binary, without the npm, yarn and corepack the official image
# ships (nothing at runtime runs a package manager).

# Node and Alpine are pinned TOGETHER: the runner copies the node binary out of the node
# image onto plain Alpine, so both must be the same Alpine release or the binary can miss a
# libstdc++ symbol. Bump the two in one change.
ARG NODE_VERSION=24
ARG ALPINE_VERSION=3.24

FROM node:${NODE_VERSION}-alpine${ALPINE_VERSION} AS base
WORKDIR /app

# ── Dependencies ──────────────────────────────────────────────────────────────────
# Its own stage so this layer is cached on the lockfile alone: a source-only change
# skips the install entirely. The cache mount keeps npm's download cache across builds
# without writing it into the layer.
FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

# ── Builder ───────────────────────────────────────────────────────────────────────
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Public values — INLINED here, at build time. See the box above.
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_MEDIA_URL
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_MEDIA_URL=$NEXT_PUBLIC_MEDIA_URL
ENV NEXT_TELEMETRY_DISABLED=1

# ── The build's database ──────────────────────────────────────────────────────────
#
# THE DATABASE IS NO LONGER EXTERNAL. It is a libSQL file that lives on the host, bind
# mounted into the running container at `/data/db` by `compose.yaml`. That mount does not
# exist during `docker build` — Docker mounts no compose volumes into a build — so the
# build cannot read the database it will later serve. It still needs one, for two reasons:
#
#  1. The server-env schema (`common/config/server-env.ts`) throws at import time if
#     TURSO_DATABASE_URL is missing, and the build imports it transitively.
#  2. Harder: `cacheComponents: true` (next.config.ts) requires EVERY
#     `generateStaticParams` to return at least one result. The project, design-work and
#     media detail routes derive theirs from the database, so a build against an EMPTY
#     database fails outright — not "zero static pages", a build error. This is the same
#     constraint `.github/workflows/ci.yml` and `scripts/ci-fixture.ts` exist to satisfy.
#
# So the build makes its own throwaway copy at `/tmp/build.db`, and prefers the REAL data:
#
#  • `data/kavan.db` present in the context → copied and migrated. The pages prerendered
#    into this image then show the studio's actual content, which is the point. BuildKit
#    folds the mounted file into this layer's cache key, so editing the database rebuilds
#    the prerenders and touching nothing does not.
#  • Absent (a clean checkout, or CI) → `scripts/ci-fixture.ts` writes one minimal row per
#    table, purely so the build has something to generate. Those three fixture slugs are
#    then baked into the image's prerendered listings until the first cache revalidation,
#    which is exactly why the real database is preferred whenever it exists.
#
# The copy is deliberate: a `--mount=type=bind` is read-only and libSQL opens a `file:` URL
# read-write, so mounting it directly at the build's own URL would fail on the first query.
# Nothing is written back — the build never mutates the studio's database.
ENV TURSO_DATABASE_URL="file:/tmp/build.db"
# Shape-satisfying placeholders. Nothing at build time authenticates against them, and a
# real secret must never be baked into a layer (`docker history` reads build args and
# copied files straight back out). No `ARG` here means none of them CAN be, by accident.
ENV ADMIN_PASSWORD="build-time-placeholder"
ENV SESSION_SECRET="build-time-placeholder-at-least-32-characters"
# Also required by the schema at import time, also not a secret, and also never read during
# a build — nothing prerenders an upload. The runtime value comes from the orchestrator; see
# `compose.yaml`, which sets it to the volume's mount point.
ENV UPLOAD_DIR="/data/uploads"

RUN --mount=type=bind,source=data,target=/mnt/seed \
    if [ -f /mnt/seed/kavan.db ]; then \
      echo "build database: copy of data/kavan.db"; \
      cp /mnt/seed/kavan.db /tmp/build.db && npm run db:migrate; \
    else \
      echo "build database: no data/kavan.db in context, falling back to the CI fixture"; \
      npx tsx --conditions=react-server scripts/ci-fixture.ts; \
    fi \
    && npm run build

# ── Migrator bundle ───────────────────────────────────────────────────────────────
# `scripts/migrate.ts` needs `tsx`, a devDependency the runner does not have. esbuild (already
# installed as tsx's own dependency) folds it, drizzle-orm, zod and the schema into ONE file,
# `migrate.cjs`, dropped into the standalone tree so the runner can migrate its own database.
#
#  • `--conditions=react-server` is the same flag `npm run db:migrate` passes: it resolves
#    `import 'server-only'` to its empty module instead of the throwing one.
#  • `@libsql/client` stays EXTERNAL. It loads a native binary per platform, which a bundle
#    cannot carry; the standalone trace already ships it for the server, and `migrate.cjs`
#    sits beside that `node_modules`.
#
# The glibc builds of libSQL are then deleted: the trace keeps every platform binary it
# finds, and this image is musl — the glibc copy is ~10 MB nothing can load.
RUN npx esbuild scripts/migrate.ts --bundle --platform=node --format=cjs --target=node24 \
      --conditions=react-server --external:@libsql/client --log-level=warning \
      --outfile=.next/standalone/migrate.cjs \
    && cp -r drizzle .next/standalone/drizzle \
    && rm -rf .next/standalone/node_modules/@libsql/linux-x64-gnu \
              .next/standalone/node_modules/@libsql/linux-arm64-gnu

# ── Node binary ───────────────────────────────────────────────────────────────────
# The official image's `node` binary, and nothing else from it. See the pinning note at the
# top of this file.
FROM node:${NODE_VERSION}-alpine${ALPINE_VERSION} AS node

# ── Runner ────────────────────────────────────────────────────────────────────────
FROM alpine:${ALPINE_VERSION} AS runner
WORKDIR /app

# The only shared libraries `node` links beyond musl (`ldd /usr/local/bin/node`).
RUN apk add --no-cache libstdc++ libgcc
COPY --from=node /usr/local/bin/node /usr/local/bin/node

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
# REQUIRED. The standalone server binds loopback by default: without this the container
# starts, reports healthy, and refuses every connection from outside itself.
ENV HOSTNAME=0.0.0.0

# Run as a non-root user: a container process running as root turns any RCE into
# host-adjacent access. Create the user here and `--chown` on copy — a later `chown -R`
# duplicates every copied layer and doubles the image size.
RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 --ingroup nodejs appuser

# THE UPLOAD DIRECTORY, CREATED BEFORE THE VOLUME EXISTS AND OWNED BY THE RUNTIME USER.
#
# Docker initializes an empty named volume FROM the image's contents at that path,
# ownership and permissions included. Creating it here is therefore what makes the mounted
# volume writable by `appuser`; leaving it to Docker gives a root-owned directory, and the
# container — which runs as uid 1001 by design — gets EACCES on the first upload. That
# failure appears only in production, only on the first write, and produces no useful line
# in `docker logs` (a production Next server logs no per-request access log).
RUN mkdir -p /data/uploads /data/db && chown -R appuser:nodejs /data

# Standalone tracing DELIBERATELY omits `public/` and `.next/static`. Forgetting either
# gives you a running app that serves HTML with no CSS, no JS chunks and no images.
# The standalone tree also carries `migrate.cjs` and `drizzle/` (the migrator bundle above).
COPY --from=builder --chown=appuser:nodejs /app/public ./public
COPY --from=builder --chown=appuser:nodejs /app/.next/standalone ./
COPY --from=builder --chown=appuser:nodejs /app/.next/static ./.next/static

USER appuser
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# `server.js` is emitted by the standalone trace; there is no npm script in this image.
CMD ["node", "server.js"]
