# syntax=docker/dockerfile:1
# kavan-studio: Next.js standalone server + migrator bundle, node binary on plain Alpine.
# Build: docker build --secret id=env,src=.env.prod --build-context seed=./data -t kavan-studio .
# Port: 3000

# Pinned together: the runner copies node onto plain Alpine, so both share one musl release.
ARG NODE_VERSION=24
ARG ALPINE_VERSION=3.24

FROM node:${NODE_VERSION}-alpine${ALPINE_VERSION} AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# The database the build prerenders from. Empty by default (the CI fixture is used); compose
# replaces it with `--build-context seed=./data`, so the image ships the studio's real pages.
FROM scratch AS seed

# Dependencies, cached on the lockfile alone.
FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    HUSKY=0 npm ci --no-audit --no-fund

FROM base AS builder
ARG NODE_VERSION
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Public env arrives as a BuildKit secret, sourced for this RUN only. The build then works on
# a throwaway copy of the seed database (bind mounts are read-only; libSQL opens read-write),
# and the server-env schema gets placeholders: nothing at build time authenticates.
RUN --mount=type=secret,id=env,required=true \
    --mount=type=bind,from=seed,target=/mnt/seed \
    set -a && . /run/secrets/env && set +a && \
    unset TURSO_AUTH_TOKEN && \
    export TURSO_DATABASE_URL=file:/tmp/build.db UPLOAD_DIR=/data/uploads \
           ADMIN_PASSWORD=build-placeholder \
           SESSION_SECRET=build-placeholder-at-least-32-characters-long && \
    if [ -f /mnt/seed/kavan.db ]; then \
      echo "build database: copy of data/kavan.db" && \
      cp /mnt/seed/kavan.db /tmp/build.db && npm run db:migrate; \
    else \
      echo "build database: CI fixture (no seed context)" && \
      npx tsx --conditions=react-server scripts/ci-fixture.ts; \
    fi && \
    npm run build && rm -f /tmp/build.db
# migrate.ts bundled into one file so the runner can migrate its own database without tsx;
# @libsql/client stays external (native binary, already traced). glibc binaries are dead weight.
RUN npx esbuild scripts/migrate.ts --bundle --platform=node --format=cjs \
      --target=node${NODE_VERSION} --conditions=react-server --external:@libsql/client \
      --log-level=warning --outfile=.next/standalone/migrate.cjs \
    && cp -r drizzle .next/standalone/drizzle \
    && rm -rf .next/standalone/node_modules/@libsql/linux-*-gnu

# Only the node binary is taken from here: no npm, no yarn, no corepack.
FROM node:${NODE_VERSION}-alpine${ALPINE_VERSION} AS node

FROM alpine:${ALPINE_VERSION} AS runner
WORKDIR /app
# libstdc++/libgcc are all node links beyond musl. uid 1001 owns /data: the named uploads
# volume is seeded from this ownership, and the migrate service chowns the db bind mount to it.
RUN apk add --no-cache libstdc++ libgcc \
    && addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs appuser \
    && mkdir -p .next/cache /data/db /data/uploads \
    && chown appuser:nodejs .next .next/cache /data/db /data/uploads
COPY --from=node /usr/local/bin/node /usr/local/bin/node
# HOSTNAME=0.0.0.0 is required: standalone binds loopback otherwise.
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 \
    TURSO_DATABASE_URL=file:/data/db/kavan.db UPLOAD_DIR=/data/uploads
# Standalone omits public/ and .next/static; without them the app has no CSS or JS.
COPY --from=builder --chown=appuser:nodejs /app/public ./public
COPY --from=builder --chown=appuser:nodejs /app/.next/standalone ./
COPY --from=builder --chown=appuser:nodejs /app/.next/static ./.next/static
USER appuser
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
