<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Kavan Studio — agent instructions

Next.js 16.3 (App Router, React 19, TypeScript strict), **Cache Components on**
(`cacheComponents: true`). Tailwind v4, zod 4. Dev server: `npm run dev` on :3000.

## Architecture

This project follows the `nextjs-app-architecture` skill. Before writing or changing any
framework-specific code (routing, caching, data fetching, Server Actions, forms, error
handling, session), read the matching guide in
`.claude/skills/nextjs-app-architecture/references/` — start from its index.

Layering is machine-enforced in `eslint.config.mjs`: `app → modules → common`, one way,
no cross-module imports, modules consumed through their `index.ts` barrel only. Adding a
module means adding its name to the `MODULES` array **first** — `projects`, `design`,
`media`, `studio`, `contact` and `dashboard` are the six entries today, and a module with
no entry there has no boundary rules at all.

## Verification

After any non-trivial change run, in this order:

```bash
npm run typecheck && npm run lint && npm run build && npm run test
```

All four pass, or the change is not done.

## Project decisions

- **Next 16.3, not 15.x.** Every later prompt uses `'use cache'`, `cacheLife`, `cacheTag`
  and `updateTag` — Cache Components APIs that do not exist on 15.x.
- **Data is Turso / libSQL.** `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`; prompt 2 wires
  the driver.
- **Bilingual content is per-locale COLUMNS on one row** (`title_en`, `title_fa`), not a
  translations table. Every record carries both locales or neither.
- **The shell keeps its CSS.** `legacy/css/shell.css` and `panel.css` are ported as real
  CSS imported by the shell module (prompt 4) and are not rewritten as utilities — 32KB of
  precisely tuned geometry a utility rewrite would not reproduce faithfully. Tailwind
  utilities are for the dashboard.
- **Tokens are declared twice in `src/app/globals.css`**: `@theme` for what dashboard
  utilities must reach, raw `:root` custom properties for the ported shell CSS, which
  references them by name. That file says which token is which and why some are suffixed.
- **~~Zero webfont bytes.~~ ~~REVERSED IN PROMPT 8 — one webfont, Persian only.~~ REVERSED
  AGAIN IN PROMPT 17 — two webfonts, and English loads one.** English loads ONE self-hosted
  face, **Futura Bk BT** (the owner's licensed Book file, `public/fonts/FuturaBkBT.woff2`),
  through `next/font/local`, `display: swap`, **preloaded**, on both locales: it is the
  whole English design and the Latin face inside Persian pages. Persian loads **B Nazanin**
  (`public/fonts/BNazanin.woff2`), still `preload: false`, on the Persian document only.
  Measured on a production build: `/en` requests exactly one font file (Futura, 19KB) and no
  Persian file; `/fa` requests both. See "Type, themes and the scrollbar (prompt 17)".
  **Prompt 41: the English FRONT PAGE also requests Marcellus** (14KB, its display serif, not
  preloaded); every other English page still requests Futura alone. See prompt 41, 41.4.
  ~~English is unchanged and still requests nothing: the geometric system stack in
  `--f-sans` is kept exactly as-is, so an English document downloads no font file, has no
  FOIT and no CLS.~~ Persian loaded **Vazirmatn** through `next/font/google` from prompt 8,
  because `i18n.css` had named it first in the Persian stack since the port with nothing
  ever loading it — so Persian rendered in Vazirmatn only for a reader who happened to have
  it installed and fell through to Tahoma for everyone else. See "The Persian webfont"
  under prompt 8. (It was replaced by Morabba on 2026-09-19 and by B Nazanin in prompt 17.)
- **Content services use `cacheLife('max')`** — no expiry timer. _(Open decision, resolved
  in prompt 2.)_ This is studio content: it changes when an editor saves and at no other
  moment, and every dashboard write purges its tags explicitly. A shorter profile would
  re-run the query on a schedule to discover that nothing had changed, while still needing
  the purge for the case that matters — a five-minute-stale project page after a save is a
  bug at any profile.
- **The ported stylesheets live in `src/common/styles/`**, not beside `globals.css`.
  _(Open decision, resolved in prompt 3.)_ They are shared assets and `app/` is composition
  only. `src/app/[locale]/layout.tsx` — the one root layout, see prompt 4 — imports them
  ONCE, in this order: `globals.css`, `base`, `shell`, `panel`, `chrome`, `route`, `i18n`.
  The order is load-bearing: `globals.css` must be first because every rule in the others
  reads its custom properties by name, and `i18n.css` must be last so it can override the
  Latin defaults with no `!important`. Their
  rules are byte-identical to `legacy/css/`; each file carries only a prepended provenance
  header. `route.css` is the exception and is NOT a port — prompt 4 added it for the route
  geometry `panel.css` cannot express; see that prompt's section below.
- **The preloader survives, shortened.** _(Open decision, resolved in prompt 3.)_ Its timings
  live in one named `T` block at the top of `common/lib/motion/preload.ts`, with every legacy
  value recorded beside its replacement. The 1600ms ready-race became 600ms and the lift went
  from ~1240ms to ~880ms: worst case ~2.7s becomes ~1.4s. The original numbers bought
  perceived performance over a genuinely empty page, because the static site had no server
  render. A Server Component puts the shell and its artwork in the HTML, so the preloader is
  now a flourish over a finished page, and a long one costs the very thing it used to buy.
  Restoring the original feel is one edit to that block.
- **~~The site ships zero image files.~~ ~~QUALIFIED IN PROMPT 10 — the generated art is the
  FALLBACK.~~ ~~REVERSED IN PROMPT 14 — a record with no photograph shows NO photograph.~~
  AMENDED IN PROMPT 15 — it ships ONE image file, and an empty slot shows it.**
  `public/placeholder.webp`, 1080 × 675, reached through `PLACEHOLDER_IMAGE_PATH` in
  `common/constants/uploads.ts`. Every image slot on the public site that has no uploaded
  photograph renders it; no visitor sees an empty frame.

  **BE PRECISE ABOUT WHAT CAME BACK.** Prompt 10 made a per-record generated DRAWING the
  fallback; prompt 14 removed it; prompt 15 restored a fallback PICTURE and NOT the
  drawings. `drawingSet`, `kindFor` and the seed arithmetic remain uncalled for records, so
  the difference is visible on the page: every empty slot on the site shows the SAME bitmap,
  which reads as "not uploaded yet", where a per-record drawing read as "the studio chose
  this picture". `common/lib/art/` keeps exactly two callers — the five index columns
  (prompt 13's decision, chrome rather than records) and the studio's TWENTY-TWO team
  portraits. **The founders left that list in prompt 15**: a founder has a real image field
  and a real uploader, so an empty one means pending; the twenty-two names have no image
  field anywhere in the schema, so a placeholder there would be permanent.

  The consequence prompt 14 stated plainly is therefore lifted: the grids are no longer
  empty of imagery, they are full of one repeated placeholder until photographs are
  uploaded. `GalleryBand` is the one slot deliberately left alone — a gallery with no
  photographs is an ABSENT SECTION, not an empty slot. See "Placeholder pictures, touch
  chrome and RTL cards (prompt 15)" and "Galleries and required fields (prompt 14)".

- **The art layer is PURE — confirmed, not assumed.** _(The assumption with the most leverage
  in the migration.)_ `rng`, `palette` and `draw` touch no `document`, `window`, `Date` or
  `Math.random`; the only matches for "window" in the legacy source are the word in prose
  comments. The TypeScript port was verified byte-for-byte identical to
  `legacy/js/art/draw.js` across six seeds, all eight generators and both ratios, and again
  end-to-end: the three SVGs a Server Component served for `qeytarieh-08-residence` hash
  identically to the three the legacy module produces, kind selection included. So the
  generators run on the server, no generator JavaScript reaches the browser, and the drawings
  are part of the cached HTML with no hydration cost and no layout shift. **Never add
  `'use client'` under `src/common/lib/art/`** — that one directive puts ~47KB of generator
  back in the bundle, silently. _(Prompt 14 stopped CALLING it for records; the layer itself
  is untouched, still pure, still tested, and still drawing the five index columns and the
  studio's portraits.)_
- **~~The project filter taxonomy is DERIVED from the rows that exist.~~ HALF-REVERSED IN
  PROMPT 9 — the CANON is a table now; presence still gates.** The option list comes from
  `taxonomy_terms`, which an editor owns; what survives unchanged is the rule that an option
  nothing uses is not offered and a value no term declares is appended rather than dropped.
  See "Editable taxonomies (prompt 9)" below. The original decision, and the reasoning that
  is still load-bearing:

- **The project filter taxonomy is DERIVED from the rows that exist**, in
  `getProjectFilters()`, not stored as a constant. _(Open decision, resolved in prompt 2.)_
  It extends what `legacy/data/projects.js:424` already did for `type` to all four axes.
  A hardcoded list goes stale in both directions: it offers a filter matching nothing the
  first time a category empties, and hides a project the first time the dashboard adds a
  type nobody listed. Order comes from the canonical arrays in `common/schemas/enums.ts`
  (the legacy order is deliberate, not alphabetical), with unknown values appended rather
  than dropped.

## The data layer (prompt 2)

Three rings, each importing only the one below. Skipping a ring is how an unparsed row
reaches a page.

```
  services/     <resource>-service.ts       'use cache' + cacheLife + cacheTag; locale mapping
      │
  repositories/ <resource>-repository.ts    queries + THE zod parse. server-only.
      │
  db            services/db.ts + schema.ts  one libSQL client, per process. server-only.
```

Non-negotiables, all machine-checkable:

- `src/common/services/db.ts` is the **only** file that opens a database connection, and it
  reads its URL through `common/config/server-env`, never `process.env`.
- Every file in the layer starts with `import 'server-only'`, so a client import fails the
  build rather than leaking the connection string into a browser bundle.
- A row is `.parse()`d in **exactly one place**, its repository. Nothing downstream casts.
- Components never call the database and never build a query — they call a service.
- Types are derived with `z.infer`. Read schemas tolerant at the leaves, strict at the
  shape; write schemas exact (`z.strictObject`).

### The eight tables (nine since prompt 21, ten since prompt 23, eleven since prompt 24, twelve since prompt 35, thirteen since prompt 46)

Defined in `src/common/services/schema.ts`; migrations are **generated and committed** to
`drizzle/`. `drizzle-kit push` is not the deploy path and must not become one.

| Table              | Rows | Holds                                                           |
| ------------------ | ---- | --------------------------------------------------------------- |
| `projects`         | 76   | the archive, 2013–2025                                          |
| `design_works`     | 9    | objects, marks and details                                      |
| `media`            | 14   | publications, awards, lectures, exhibitions                     |
| `studio`           | 1    | the editorial block — singleton, `id` pinned to 1 by a CHECK    |
| `contact`          | 1    | the editable CONTENT of the contact page — same pinning         |
| `contact_messages` | —    | the INBOX: submissions from the public form                     |
| `taxonomy_terms`   | 29   | every closed axis, for every subject — prompt 9                 |
| `index_cards`      | 5    | the words and the picture on each front-page column — prompt 13 |
| `fact_labels`      | 1+   | the labels of a detail page's extra facts rows — prompt 21      |
| `team_members`     | —    | the people under the portrait on `/about` — prompt 23           |
| `filter_axes`      | 9    | the filter axes of each subject, as rows — prompt 24            |
| `about`            | 0–1  | the words, portrait and co-founders of `/about` — prompt 35     |
| `home_backdrop`    | 0–1  | the front page's photograph, one per theme — prompt 46          |

`contact` and `contact_messages` are two different things that share a word, and both
exist deliberately: one is page content an editor changes, the other is mail a stranger
sends.

### Per-locale columns

A translated field is a **pair of columns on one row** — `title_en`, `title_fa` — never a
translations table. What each resource translates is mirrored from the legacy Persian layer
exactly, not guessed:

| Table          | Per-locale fields                                                        |
| -------------- | ------------------------------------------------------------------------ |
| `projects`     | title, blurb, description, location, client                              |
| `design_works` | title, blurb, client, scope, materials, description, team, facts         |
| `media`        | title, outlet, blurb, author, excerpt, context, facts                    |
| `studio`       | manifesto, founders, stats, team, alumni, awards, chapters (all of them) |
| `contact`      | address, district, city, country, hours, careers, socials                |

Everything else is a single shared column. In particular:

- **Taxonomy values are NOT per-locale.** `status`, `scale`, `types`, `category` and media
  `type` are canonical English. Their Persian is a UI dictionary
  (`legacy/data/i18n.js:193`), so it lives with the interface; storing it per record would
  give 76 places for one word to drift. `works.fa.js` translates `status` redundantly and
  that value is deliberately dropped.
- **`media.outlet` needs both columns anyway** — some records translate it, some keep the
  Latin name ("ArchDaily"). Which is which is editorial, not a rule.
- **`media.author` is the one nullable text pair.** Five records are awards and have no
  byline; `''` would erase the difference between "nobody wrote it" and "not entered yet".
- **`BRAND` and `NAV` are not in the database.** They are shell chrome — a wordmark and
  five nav labels — and prompt 4 ports them as constants beside the shell.
- Every JSON column stores a JSON **string** and is parsed by `jsonArray()` in the zod
  schema. Never `mode: 'json'`, never a cast.

### Cache tags — the complete list

Declared in `src/common/services/cache-tags.ts` and imported from there, never written as
a literal. **Prompts 6 and 7 purge these exact strings.** A tag set under one name and
purged under another is a no-op: the save succeeds, the toast is green, and the public page
stays stale until the next deploy.

| Tag                  | Set by                                                                            |
| -------------------- | --------------------------------------------------------------------------------- |
| `projects`           | `listProjects`, `getProject`, `getProjectFilters`                                 |
| `project:<slug>`     | `getProject`, `listMediaForProject`                                               |
| `design-works`       | `listDesignWorks`, `getDesignWork`                                                |
| `design-work:<slug>` | `getDesignWork`                                                                   |
| `media`              | `listMedia`, `getMediaEntry`, `listMediaForProject`                               |
| `media:<slug>`       | `getMediaEntry`                                                                   |
| `studio`             | `getStudio`                                                                       |
| `contact`            | `getContact`                                                                      |
| `index-cards`        | `listIndexCards`                                                                  |
| `contact-messages`   | **nothing** — reserved, see below                                                 |
| `taxonomy-terms`     | `getPublicTerms`, and every rail read that composes it                            |
| `fact-labels`        | `getPublicFactLabels`, `getProject`, `getDesignWork`, `getMediaEntry` (prompt 21) |
| `team`               | `getTeamMembers` (prompt 23)                                                      |
| `about`              | `getAbout` (prompt 35)                                                            |
| `home-backdrop`      | `getHomeBackdrop` (prompt 46)                                                     |

Singletons have no instance tag: there is one record, so the collection tag already
identifies it, and a second name is a second thing to forget to purge. **`index-cards` has
none for the adjacent reason**: there are five rows but they are only ever read as a set,
by one function, for one page — a per-section tag would be five names to purge for a save
that always invalidates the same thing.

**`contact_messages` reads are never cached.** The dashboard inbox must be dynamic — a
cached list shows "no new messages" while a message sits in the database, and the person
who notices is the client who never got a reply. The tag name is reserved so a future
cached read (an unread count in the shell) has one to use.

### The seed

`scripts/seed.ts`, run by `npm run db:seed`. It lives outside `src/` **because that is the
only place allowed to import `legacy/`** — which is its entire job.

- **Missing Persian falls back to English, at write time.** Where an overlay omits a key,
  the English value is written into the `_fa` column — never `null`, never `''`. That
  reproduces `legacy/js/core/i18n.js:154`, whose spread degraded to English rather than
  throwing. A blank Persian page is a worse failure than untranslated text, and by writing
  the fallback in, the read path needs no fallback branch at all.
- **Strings are copied verbatim.** Not translated, re-wrapped or "spacing-fixed": the
  Persian uses meaningful zero-width non-joiners, and numbers deliberately stay in Latin
  digits because the interface converts them at render time
  (`legacy/data/projects.fa.part1.js:3`).
- **Idempotent**: delete-then-insert inside one transaction. `contact_messages` is NOT
  deleted — re-seeding site content must never empty a real inbox.
- Project `id`s are the legacy numeric ids, so a slug rename never orphans a record.
  `sort_order` is the legacy array position (reverse-chronological); the dashboard edits it.

Scripts: `db:generate` (write a migration from the schema), `db:migrate` (apply committed
migrations), `db:seed` — which, since prompt 7 deleted the content seed and prompt 9 restored
the NAME for a different script, seeds `taxonomy_terms` and nothing else. See "Editable
taxonomies (prompt 9)". The last two run under `tsx --conditions=react-server`, which is
what resolves the `server-only` package to its empty build outside a React Server
Components bundle.

**Prompt 7 note:** deleting `legacy/` deletes `scripts/seed.ts` and the two tests in
`src/common/services/__tests__/` that spawn it. Seed the production database before that
commit, not after.

## The art, motion and component layers (prompt 3)

```
  common/lib/art/       rng · palette · draw          PURE. Server-rendered. No 'use client', ever.
  common/lib/motion/    anim · cursor · smooth ·      Needs the DOM; carries NO directive.
                        preload · shell · glyphs      One React leaf in components/layout/ mounts it.
  common/styles/        base · shell · panel ·        Real CSS, imported once by app/layout.tsx.
                        chrome · i18n
  common/components/    ui/ → ds/ → form/             Product code imports ds/ and form/, never ui/.
                        variants/ · feedback/ · loader/
```

### The four motion invariants

`common/lib/motion/anim.ts` carries all four, each because of a real failure, each with the
comment that says why, and each with a test in `__tests__/anim.test.ts` — a comment does not
fail a build when someone "simplifies" it.

1. **CSS owns every resting state.** `animate()` defaults to `fill: 'backwards'`, never
   `'forwards'`. A forwards-filled animation keeps overriding the cascade after it ends,
   which is how a closed panel's leftovers reappear on the next open.
2. **Await `anim.done`, never `anim.finished`.** A hidden document stops advancing its
   animation timeline, so an animation started just before a tab switch never resolves.
   `done` races the real promise against the animation's own worst case, so a transition
   state machine can never be stranded mid-flight with its busy flag set.
3. **One `requestAnimationFrame`.** Cursor, both inertia scrollers and any parallax subscribe
   to the single ticker in `onTick()`. N competing rAF loops is the most common source of
   jitter in sites like this.
4. **Damping is frame-rate independent.** `damp(a, b, smoothing, dt)`, where `smoothing` is
   the fraction remaining after one second — identical feel at 60Hz and 120Hz.

### What changed in the shell port, and why

`shell.ts` is the most delicate file in the repo, and its transition is unchanged — every
duration, stagger step, class flip, the queue and the per-glyph FLIP. One structural change:
the four things the static site imported directly (`mountPanel`/`unmountPanel`, the i18n
dictionary, `NAV`, and `draw`) are **injected through `createShell`'s options**. Panels and
i18n belong to prompts 4 and 5, and — more importantly — `shell.ts` ends up inside a
`'use client'` boundary, so importing `draw` there would pull the generators back into the
browser for drawings the server has already rendered. `ensureArt` therefore uses the
server-rendered SVG already in `.col__art`; the lazy path survives only for a caller that
passes `drawArt` and has no server render.

**The FLIP target is always `.ch`.** In English that is one box per letter; in Persian it is
one box holding the whole word, because Arabic-script letters join and wrapping each in its
own inline-block renders the word as disconnected presentation forms. `canSplitGlyphs()` in
`motion/glyphs.ts` is the check, ported intact from `legacy/js/core/i18n.js:190`. Same code
path, same animation, one box instead of eight.

Only `transform`, `opacity` and `clip-path` are ever animated — never `top`, `left`, `width`,
`height` or `letter-spacing`. The tracking collapse is a per-glyph transform, not a
letter-spacing transition.

### Component tiers

- `ui/` is **regenerable**: lowercase files, `Base*` exports, structure and a `data-slot`
  marker, zero product decisions. Anything written there dies at the next regeneration.
- `ds/` is the **public API**: PascalCase, stable props, `displayName`, one file per control.
  Shipped: Button (with `asChild`), Input, Textarea, Select, Checkbox, Table, Dialog, Field,
  Label.
- `form/` binds `ds/` to react-hook-form and knows nothing about HTTP, actions or schemas.
- **Style lives in `variants/*.ts`** (CVA) and every class list terminates in `cn()`, caller
  `className` merged LAST.
- **New tokens added here**, because the legacy site had no form controls and no failure
  state: `--height-control`, `--min-width-control`, `--radius-control` (deliberately `0` —
  nothing in this design is rounded), `--opacity-disabled`, and `--color-danger` /
  `--danger`, a clay red inside the existing warm family at 6.3:1 on `--s-0`.
- **Every custom utility that shadows a Tailwind group is registered** in `cn()`'s
  `extendTailwindMerge` block. The group id for height is `h`, not `height` — getting it
  wrong lets `h-control` and `h-12` both survive a merge, so CSS source order decides and the
  override works in dev but not in the production bundle.
- **Popover/dialog motion is hand-written** in `globals.css` as `motion-fade-in` /
  `motion-pop-in` / `motion-slide-in`. `tailwindcss-animate` is not installed, so
  `animate-in` / `fade-in-0` / `zoom-in-95` are inert classes in Tailwind v4 core. The
  durations are `--d-*` tokens on purpose: the reduced-motion block collapses those to 1ms,
  so the animations still run and still fire completion events without moving.
- **`@source inline(...)` in `globals.css` enumerates every runtime-composed class** — what
  `prefix()` emits and what the radix primitives set. v4's scanner reads source TEXT, so a
  composed class is never generated and the style is missing in the production build only.
  Adding a token to `placeholderTokens` or `focusTokens` means adding its prefixed forms
  there in the same commit.

### React Query's job here

`app/providers.tsx` mounts one QueryClient. **Server data never enters it.** Public pages and
dashboard lists read through Server Components behind `'use cache'`; writes go through Server
Actions that purge a tag. React Query exists for the client-side mutation flows prompts 6 and
7 add — pending state, optimistic updates, retry — and never as a second source of truth for
something the server already rendered. Two copies of one record drift the moment either
refetches.

`@tanstack/react-query-devtools` sits in **`dependencies`, not `devDependencies`**, even
though it renders nothing in production: `providers.tsx` reaches it through `next/dynamic`,
and the bundler must resolve that import while compiling a module in the production render
tree. Under `npm ci --omit=dev` a devDependency there fails the build with "Cannot find
module", far from anything that looks related.

## Routes, locale and the projects module (prompt 4)

The hash-plus-modal model is gone. `legacy/js/main.js:20` read a fragment and
`legacy/js/ui/shell.js` opened the matching section as a panel over the same document, so
every project was a state of one page. Sections, and every project in them, are real
locale-prefixed routes now, server-rendered, one URL per record.

```
  src/app/[locale]/            THE root layout — <html lang dir class="is-fa">
    (site)/                    masthead · footbar · motion boundary · error + loading
      page.tsx                 the five-column index
      projects/                the filtered list  (searchParams)
      projects/[slug]/         one project        (generateStaticParams, 152 pages)
  src/common/i18n/             messages · translator · digits · routing · tehran-time
  src/common/components/layout/  the site chrome, and every 'use client' leaf in it
  src/modules/projects/        the first feature module
```

### The locale is a URL segment

`/en/...` and `/fa/...`, decided in `src/proxy.ts` and validated in the layout. Three things
follow, and they are the reason most of the legacy language machinery has no successor:

- **Each language is independently cacheable and crawlable.** The legacy site served one
  document at one URL for both, so Persian was invisible to a search engine.
- **`lang`, `dir` and `is-fa` are settled before the first byte**, from the segment. That is
  exactly what the blocking inline script at `legacy/index.html:29` existed to do —
  `legacy/README.md` records that a Persian visitor must never watch the layout flip after
  the fact — and a Server Component gets it for free. `is-fa` is not decoration:
  `i18n.css` keys the Persian tracking collapse on it.
- **Switching language is a NAVIGATION**, so there is nothing to re-render in place.

**`prefetchFa`, `loadFa` and `onLang` (`legacy/js/core/i18n.js:29–107`) therefore have no
successor, and that is deliberate.** They existed because the Persian CONTENT layer was a
~60KB lazily-imported module for a single-document site that had to swap languages without
navigating. Content is per-locale COLUMNS collapsed by the service (`toLocaleProject`) here,
so `/fa/projects/x` is a separate cached document that was always Persian — there is nothing
to load on demand, no subscription to fire, and no overlay to merge
(`legacy/js/core/i18n.js:154`). The stored `kavan.lang` preference has no successor either:
the language is in the URL, which is a better memory than `localStorage` because it travels
with a shared link.

`getDictionary(locale)` replaces the module-level `let lang` singleton. **Prompt 8 renamed
it `getIntl` and rebuilt it on next-intl** — see that prompt's section; the argument-not-a-
singleton reasoning below is unchanged and is why `createTranslator` was chosen over the
request-scoped `getTranslations`. That is not a style
choice — two requests for two locales can render in one process at the same moment, and a
module-scoped language would leak one visitor's language into another's HTML.

- **Route slugs are English in both locales** (`/fa/projects`, not `/fa/پروژه‌ها`). Persian
  slugs need a second slug column and a second static-params set; the URL is an identifier,
  not copy.
- **`/` redirects with a 307**, not a 308: the target depends on `Accept-Language`, and a
  permanent redirect would pin a reader to whichever language they first resolved to.
  English is the fallback, matching `legacy/js/core/i18n.js:97` — which also honoured
  `navigator.language`, so `resolveLocale()` reads `Accept-Language`, the server-side form
  of the same signal.
- **Three interface keys were ADDED** to the ported dictionary, the only ones not in
  `legacy/data/i18n.js`: `ui.sections`, `error.title` and `ui.retry` (plus
  `error.notFound`). The legacy markup hardcoded an English `aria-label="Sections"`, and a
  route that can fail needs failure copy the panel model never had. **Their Persian is
  AUTHORED, not ported** — everything else in the dictionary is verbatim — and is flagged
  here for a native reader to confirm.
- The dictionary applies the corrections at `legacy/data/i18n.js:326`, not the values they
  superseded: `ui.est` is `Est.` and `ui.projectsCount` is `Projects`, because the originals
  baked the figure into the string and double-printed once the interface supplied it.
  `ui.est` has had NO consumer since prompt 12 deleted the footer group that printed it;
  `ui.projectsCount` is still the filter rails' noun. Neither key was removed — see prompt
  12's section for why the string stays even though the line is gone.

### The two open decisions, resolved

- **The per-glyph FLIP runs on route navigation. Kept.** `ShellTransition` injects
  `createShell`'s `onChange` as the navigation: the transition plays on the outgoing view
  with every duration, stagger and class flip unchanged, and the route commits at the moment
  the old code would have mounted a panel. `mountPanel`/`unmountPanel` are no-ops (a section
  is a route), and `router.prefetch` fires on `pointerdown` so the fetch overlaps the
  animation instead of following it.

  **Closing is a clean cut, and that is the honest half of this decision.** Closing
  navigates (the wordmark, Back, or the Escape key `SectionEscape` binds since prompt 8,
  which deleted the `Closer` button that used to start it); it does not play the
  transition in reverse, because the outgoing view on a
  section route has no columns to fly back — there is nothing on screen to animate. A
  half-played reverse is worse than no reverse.

- **Detail pages are FULLY STATIC.** `generateStaticParams` over all 76 slugs in both
  locales; the build emits 163 pages in about three seconds. `dynamicParams` stays at its
  default `true` so a project the prompt-6 dashboard creates is reachable before the next
  deploy — see the soft-404 note below, which is the price of that.

### What prompt 4 changed inside `common/lib/motion/`

Two changes, both forced by integration, neither touching the transition:

- **`markTargets` moved out of `createShell`'s closure into `motion/marks.ts`.** The stepper
  has two drivers now: the shell animates it during the transition off the index, and the
  site layout places it on every section route, where no shell exists at all — a reader who
  deep-links to `/en/projects` never plays a transition and must still see the right dot
  grown. Two copies of that geometry is how the RTL mirroring ends up right in one place and
  wrong in the other. Pure function, unit-tested, numbers unchanged.
- **`ShellApi` gained `destroy()`.** On the static site the shell was created once and lived
  as long as the document, so there was nothing to release. It is a React component now:
  leaving the index and coming back through the Back button constructs a second one, and
  without `destroy()` each round trip leaves another `keydown` handler on `window` and
  another `ResizeObserver` on `.marks` — which lives in the layout and outlives the shell.
  After three visits, one Escape runs three transitions on three detached trees.

`ShellTransition` passes **`nav: () => []`**, and that is not laziness. `setTitles()` rewrites
`.col__hit`'s `innerHTML` from it; those `.ch` boxes are server-rendered by `GlyphText` now
and sit inside React-managed DOM, so an `innerHTML` write there replaces nodes React still
holds. An empty list makes `setTitles` find no entry for any column and leave every one
alone.

### `src/common/styles/route.css` — the one new stylesheet

The other five files in `common/styles/` are `legacy/css/` verbatim and describe a
single-document site: `panel.css` positions a section's content as `.panel`, absolutely,
inside the column it expanded from. A route has no column to sit inside, so `.route` supplies
that geometry and everything below it — `.fgroup`, `.fopt`, `.grid`, `.card`, `.detail`,
`.spec`, `.prose` — is reused from `panel.css` unchanged. It also restates the two rules that
keyed off `aria-pressed`/`aria-expanded` for the `aria-current` links and `<details>` the
route model uses, rather than editing the port.

**The import order is now six files**: `globals` → `base` → `shell` → `panel` → `chrome` →
`route` → `i18n`. `route` after `panel` so it can restate without touching it; `i18n` still
last so the Persian overrides need no `!important`.

`@media (scripting: none)` in that file unclips `.card__frame`. Cards rest at
`clip-path: inset(0 0 100% 0)` and are wiped open by an IntersectionObserver; with scripting
off that reveal never runs, so every server-rendered drawing on the page would be present in
the HTML and invisible.

### The projects module

`'projects'` went into `MODULES` in `eslint.config.mjs` before the folder existed. The module
owns its screens and its filter logic; `app/` imports the barrel and nothing deeper.

- **Filters are `searchParams`, and every filter control is a `<Link>`.** No client state, no
  client JavaScript, and a filtered view is linkable and back-button-correct — none of which
  the legacy rail could do, because its state was a field on an object in a `WeakMap` keyed
  by the panel element (`legacy/js/ui/panel.js:65`).
- **`type` matches with `includes`, not equality.** A project carries more than one type;
  written as equality it silently drops every multi-type project from every type filter.
  Pinned by a test.
- **Filtering happens on the server.** The legacy grid rendered all 76 cards and hid the
  non-matching ones with `.is-out`; there is no reason to ship what you are about to hide.
  `content-visibility: auto` with `contain-intrinsic-size` stays exactly as `panel.css` has
  it — it is what makes 76 cards cost about what the dozen on screen cost.
- **The option counts exclude their own axis** (`legacy/js/ui/panel.js:715`): the number
  beside an option answers "how many would I get if I picked this".
- **The card and the detail page draw the same picture**, because the generators are pure
  and the seed is the slug — `drawingSet(slug, types)[0]` IS `kindFor(slug, types)`. That
  identity is the one visible promise the art layer makes and it is easy to break by
  accident, so `components/__tests__/drawing-identity.test.ts` asserts it.

### Client leaves, and why each one is one

Server Components are the default and the layout is one. Everything that carries
`'use client'` is a leaf with a single reason: `Stage`, `SkipLink` and
`LanguageSwitch` read the pathname (as did `Closer`, deleted in prompt 8, whose Escape
handler now lives in `SectionEscape`, and `SectionHint`, deleted in prompt 12 with the
footer group that held it); `MarkStepper` measures a box; `LiveClock` ticks;
`SiteMotion` owns the cursor and the preloader; `ShellTransition` drives the FLIP;
`CardReveal` adds one class; `RailDrawer` (prompt 12) owns the narrow-screen filter
drawer's open state. The clock's first value is computed on the SERVER behind
`await connection()` and a `<Suspense>`, so it is correct in the HTML with no hydration
rewrite — the legacy markup shipped a literal `—` and filled it in on boot.

**The `is-intro` mask has no successor.** It was an inline `<style>` plus a blocking script
in `legacy/index.html:18–44`, hiding the shell until the reveal could animate it in. The
preloader now covers a page that is already finished, `revealShell()` fills backwards from
hidden anyway, and removing a class that was never added is a no-op — so the render-blocking
script is gone.

### Known limitation: unknown slugs are a SOFT 404

`/en/projects/<unknown>` renders the not-found UI correctly but answers **200**, not 404.
This is Partial Prerendering, not a bug in the boundary: the route's static shell is flushed
before `getProject()` has answered, so the status is already committed by the time
`notFound()` runs. Verified against a production build; removing `(site)/loading.tsx` does
not change it.

The fix that WOULD give a hard 404 is `export const dynamicParams = false` on the detail
route, and it is deliberately not taken: every slug would have to exist at build time, so a
project created in the prompt-6 dashboard would 404 until the next deploy. Purging a cache
tag creates content, not routes. **Re-evaluate when the dashboard's publish flow can trigger
a rebuild**, or when Next.js can defer the status for a prerendered shell.

## The editorial routes and the one write (prompt 5)

The public site is complete. All five columns on the index lead to real routes in both
locales, and the last of them writes to the database.

```
  src/app/[locale]/(site)/
    design/            list (one facet) + [slug]   9 works
    media/             list (one facet) + [slug]  14 entries
    studio/            one editorial page          singleton
    contact/           one page + THE form         singleton + contact_messages
  src/app/sitemap.ts   210 URLs, read from the services
  src/app/robots.ts    allows the site, disallows the dashboard prompt 6 has not built yet
  src/common/components/collection/   what projects, design and media share
```

### Four modules, and what was promoted instead of shared sideways

`design`, `media`, `studio` and `contact` went into `MODULES` in `eslint.config.mjs`
BEFORE their folders existed. No module imports another; where two wanted the same thing
it was **promoted to `common/`**, which is the only sanctioned direction.

`src/common/components/collection/` is the new folder, and the line it draws is: a piece
belongs there when its BEHAVIOUR is shared, not when its markup merely rhymes.

| Promoted                   | From                            | Why it could not stay                                                                                                                                          |
| -------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CardReveal`               | `modules/projects`              | `.card__frame` rests at `clip-path: inset(0 0 100% 0)`. A grid without it renders every drawing INVISIBLY — so it is required behaviour, not a projects detail |
| `DetailPlates`             | `modules/projects`              | Carries the seed contract (first plate at the bare seed = the card's picture). Three copies is three chances to "tidy" one into `seed:0`                       |
| `SpecRow`                  | `modules/projects`              | The empty-value rule. Three copies is three chances for one to print `Client —`                                                                                |
| `BackLink`                 | `modules/projects`              | One arrow, one `route.css` rule for the anchor form of it                                                                                                      |
| `FacetRail`                | new                             | Design and Media each filter on ONE axis; the projects rail's cross-axis counting is meaningless with one axis, so this is a sibling, not a generalization     |
| `GridSkeleton`             | new                             | Shape-accurate fallback for both small lists                                                                                                                   |
| `Lat`                      | new, `common/components/layout` | `legacy/js/ui/panel.js:47`'s helper. Names the intent; the `.lat` rule is already in the ported `i18n.css`                                                     |
| `parseFacet` / `facetHref` | new, `common/utils/facets.ts`   | Pure URL work, no resource knowledge                                                                                                                           |

`ProjectDetail` was rewired onto the promoted four. That is the only change to the projects
module in this prompt, and it is a promotion rather than an edit: same markup, same seeds,
same test.

### The editorial routes

- **Design and Media keep their single filter rail** (`legacy/js/ui/panel.js:215` and
  `:279`), as `<details>` plus links — same model as the projects rail, one axis instead of
  four, and the option list is DERIVED from the rows that exist rather than hardcoded.
- **A media card's drawing is seeded from the PROJECT, not the entry**
  (`legacy/js/ui/panel.js:263`), so a press cutting carries the same picture the building
  does. The list route therefore reads the archive as well — one cached call, not fourteen.
- **Every related-project link is resolved before it is rendered.** The route looks the
  slug up and hands the component the project or `null`; a record pointing at a project
  that has been un-published renders with NO link rather than an href that 404s. The join
  is deliberately not a foreign key, so tolerating a miss is the read side of that
  decision. All 11 links in the seeded data resolve; 3 entries have no project at all.
- **`outlet` is bidi-isolated everywhere it appears.** It is Latin in some records and
  Persian in others (`legacy/data/works.fa.js:283` keeps "ArchDaily"), so the rule cannot
  be applied by language — it is applied always, and is a no-op in English.
- **The facts table renders from the record, in its own order.** Both halves of a
  `{ k, v }` pair are translated (`legacy/data/works.fa.js:28`), so a hardcoded label list
  would print English keys on the Persian page and drop any pair an editor adds.
- **Studio is one page with an anchor rail.** The alumni DO render — `legacy/js/ui/panel.js:438`
  prints all forty under "Previously", and the assumption that they might be hidden is
  settled by the source. What is NOT reproduced is the scroll-spy: the rail is plain
  anchors, so no entry claims `aria-current`. Asserting the reader is in the first section
  when they may be anywhere is worse than asserting nothing.
- **Portraits are seeded from the ENGLISH name.** `seedOf` keeps only `[a-z0-9]`, so a
  Persian name collapses to `'-'` and all twenty-two people would share one portrait on
  `/fa/studio` — invisible to anyone testing in English. The studio route therefore reads
  the record twice, in the requested locale and in English, and zips them by index exactly
  as `legacy/js/ui/panel.js:396` did. Pinned by `modules/studio/lib/__tests__/seeds.test.ts`.
- **`brand.meaning` moved from `constants/site.ts` into the dictionary.** It is translated
  (`legacy/data/studio.fa.js:10`) and a constant cannot be bilingual.

### The contact form — the only Server Action in the public site

`modules/contact/actions/contact-message-actions.ts`. It returns an `ActionResult` and
never throws for an expected failure, re-validates its input, takes no identity, and calls
a service (`createContactMessage`) rather than a repository.

- **The client branches on `status`, never on message text.** 429 gets its own copy, 422
  binds field errors, everything else is one sentence. Matching on a message would work in
  exactly one of the two languages.
- **Server field errors are re-localized BY FIELD NAME.** The action answers 422 with the
  wire schema's messages, which are English by design; the form looks the FIELD up in a
  table and prints its own sentence. Same rule as `references/04-actions-and-mutations.md`
  §5.1 — branch on which field the backend named, not on the status alone.
- **`ContactForm` takes a `locale`, not a `Dictionary`.** A dictionary is an object of
  FUNCTIONS and cannot cross the server/client boundary; `@/common/i18n` is client-safe, so
  the leaf builds its own, exactly as `(site)/error.tsx` does. **Superseded in prompt 8:**
  building one in the browser pulled both catalogs into the client bundle, so the form now
  takes NO props and reads `useTranslations()` from `NextIntlClientProvider`. The reason
  it could never take a `Dictionary` is unchanged.
- **Tier 2, not tier 1**, though four flat fields would normally be tier 1: `FormButton`
  gates on `isValid`, which needs per-keystroke validation, and the zod messages have to
  come from the dictionary — which means a schema built per render, not a module constant.
- **Two schemas, one set of bounds.** `schemas/contact-form.ts` carries localized copy for
  typing; `schemas/contact-submission.ts` is exact and carries none. Both read
  `schemas/limits.ts`, and `schemas/__tests__/agreement.test.ts` asserts they judge every
  edge case the same way. They drifted once during this prompt — `min(10)` in the form,
  `min(1)` inherited by the action — and a nine-character body was accepted by the server
  the form had just refused.
- **NO EMAIL IS SENT.** The dashboard inbox in prompt 7 is where messages are read. Adding
  SMTP is a deploy-time concern with its own credentials and failure modes, and a send that
  fails must not lose a message that was successfully stored. **If email delivery turns out
  to be required for launch, it changes prompt 7's scope.**
- **No cache tag is purged, and that was checked rather than assumed.** `contact_messages`
  is never cached and no public page reads the inbox; the contact PAGE reads the `contact`
  singleton, a different table this write never touches. An `updateTag` here would purge
  nothing.

### The two open decisions, resolved

- **The rate limit is IN-MEMORY, per IP.** `modules/contact/lib/rate-limit.ts`: five
  submissions per ten minutes, a true sliding window, bounded key count, and a refused
  attempt is not recorded (or a reader who hit the limit once could never wait their way
  back in). A table would hold across a fleet and survive a restart, and it would cost a
  database write on every submission — so the flood writes to the database whether or not
  it is allowed through. This is a studio's contact form, not a credential endpoint. The
  honest failure mode is stated in that file: on a multi-instance deploy the effective
  limit is `5 × instances` and a cold start forgets everything. On a single instance it is
  simply exact. Re-evaluate if the site is ever fronted by more than one instance AND the
  inbox actually gets flooded; the fix is a table behind the same function.
- **The site plan is seeded from a FIXED STRING**, `kavan-dezashib-site` — not the
  coordinates and not the address, so editing the address in the dashboard cannot silently
  redraw the plan. The legacy source settles the other half of that question too: the
  generator is **`court`**, not `contour` (`legacy/js/ui/panel.js:508`), and there was
  never an embedded map — a drawn courtyard with a pin over it, captioned with the
  coordinates, and therefore no third-party script, no consent question and no tile bill.
- **Abuse resistance is a honeypot plus that limiter, and NO captcha.** A third-party
  captcha is a third-party script on every contact page, a consent question, and an
  accessibility tax paid by every honest reader. The honeypot answers SUCCESS and writes
  nothing: a 422 would tell a script which field to stop filling.

### Two deliberate divergences from the legacy markup

- ~~**The socials are text, not links.** `legacy/js/ui/panel.js:499` rendered them as
  `<a href="#">`. A placeholder href is a dead link, and the record carries a platform name
  and a handle but no URL — inventing `https://instagram.com/<handle>` would trade a link
  that goes nowhere for one that may go somewhere wrong. They become anchors when the
  dashboard grows a URL column.~~ **REVERSED IN PROMPT 23**, on exactly the condition this
  line set: a social gained a `url`, edited in the dashboard, and one with a URL is a link
  (new tab). One without is still text. See "The team, and the contact page without
  pictures (prompt 23)".
- **The studio rail is anchors with no scroll-spy** — see above.

### A bug this prompt found and fixed

`studio.awards` rendered as an EMPTY LIST, in both locales, with no error anywhere.
`legacy/data/studio.js:89` writes an award's year as a NUMBER (`year: 2024`) while
`:104` writes a chapter's as a STRING, and the seed copies both verbatim; `awardSchema.year`
was `looseString`, so every award failed its parse — and `jsonArray` degrades a failed
payload to `[]` on purpose (a leaf must not blank a page), so six awards vanished silently.
The leaf is now `looseYear`, which accepts either spelling and normalizes to a string, and
`common/schemas/__tests__/studio.test.ts` pins it. **The tolerance that keeps one bad row
from blanking a page is also what hides a schema that never matched** — worth remembering
when adding a `jsonArray` column.

### Authored Persian, still owed a native reader

Prompt 4 flagged `ui.sections`, `ui.retry`, `error.title` and `error.notFound`. Prompt 5
adds the fifteen `form.*` keys: the legacy site had no form of any kind, so none of them
are ports. `brand.meaning` is NOT in that list — it is verbatim from
`legacy/data/studio.fa.js:10`.

Prompt 26 adds `media.videos` ("ویدیوها") and the dashboard's video strings in
`modules/dashboard/i18n/fa.ts` — the Videos section's help, the poster and caption help, the
uploader's help text, "Cancel upload", and the video route's three refusals (the QuickTime
message among them). All authored, none ported.

## Auth and the dashboard (prompt 6)

The write side. `/dashboard` is behind a login, the shell has navigation to all six content
areas, and projects are fully manageable — list, create, edit, delete, reorder — in both
languages, through Server Actions that purge the exact tags prompt 2 declared.

```
  src/common/services/session.ts        THE only module that touches the auth cookie
  src/common/config/session-cookie.ts   its name + attributes, dependency-free so proxy.ts can read them
  src/common/config/private-routes.ts   PRIVATE_ROUTES — read by proxy.ts AND robots.ts
  src/proxy.ts                          leg 1: the coarse dashboard gate. leg 2: locale routing
  src/app/(dashboard)/                  a SECOND root layout, outside [locale]
  src/modules/dashboard/                the shell, the reusable CRUD pieces, projects
```

### The auth model

**One administrator, one password, one signed cookie.** No user table, no roles, no
registration, no password reset. Losing the password means changing `ADMIN_PASSWORD`.

- **`session.ts` is the only module that reads or writes the cookie.** Its name and shared
  attributes live in `common/config/session-cookie.ts` — dependency-free — because
  `proxy.ts` cannot import `server-only` or `next/headers` and needs the name for a
  presence check. Same split the architecture's own template makes for its token reader.
- **The cookie is `base64url(payload).base64url(HMAC-SHA256(payload, SESSION_SECRET))`.**
  The payload is not encrypted and holds nothing secret; the HMAC is what stops a client
  MINTING one. Both the signature check and the password check use a constant-time
  comparison over SHA-256 digests — hashing first is not decoration, it makes the buffers
  equal length so `timingSafeEqual` cannot throw and cannot leak the secret's length.
- **Session expiry is SEVEN DAYS** (`SESSION_MAX_AGE_SECONDS`). This is a studio's content
  editor: the cost of a short expiry is a person signed out on every visit, which trains
  them to keep the password somewhere convenient. **There is no per-session revocation** —
  no session table — so rotating `SESSION_SECRET` is the log-everyone-out mechanism, and it
  is one environment variable.
- **`secure` is derived from the REQUEST**, never from `NODE_ENV`: `x-forwarded-proto` →
  `origin`/`referer` → omit. A `Secure` cookie delivered over plain http is silently
  discarded by the browser, so sign-in "succeeds" and the next request is anonymous — and it
  passes review because localhost is exempt.
- **`readSession()` returns a discriminated result**, never a throw:
  `valid | anonymous | expired | invalid{malformed|bad-signature}`. The server keeps the
  distinction; **every caller collapses it to 401**, because telling someone their signature
  parsed but their expiry did not is telling them their forgery is close.
- **Cookie writes happen only in Server Actions** (`modules/dashboard/actions/session-actions.ts`).
  Never during a Server Component render — the response headers are already committed, so the
  write throws and the failure surfaces far from its cause.
- **Failed logins are rate-limited** in memory, ten per fifteen minutes, per first-hop
  `x-forwarded-for`. Only FAILURES count and a success clears the window, which is the whole
  difference from the contact form's limiter and why the two are not one function.

### There are THREE gates, and only one of them is authorization

| Gate                   | Where                                      | Answers                       | Is it the boundary?                                                                                                    |
| ---------------------- | ------------------------------------------ | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| The proxy              | `src/proxy.ts`                             | "is a session cookie PRESENT" | **No** — a coarse UX gate. Presence is trivially forged, and an action can be POSTed without ever passing through it   |
| The shell layout       | `(dashboard)/dashboard/(shell)/layout.tsx` | "does the cookie VERIFY"      | No — it stops the chrome rendering. Catches what the proxy structurally cannot: a cookie present but expired or forged |
| **Every write action** | `readSession()` as its first statement     | "does the cookie verify"      | **Yes.** A Server Action is a public HTTP endpoint with a stable id in the client bundle, reachable with `curl`        |

**The proxy does NOT bounce an already-authenticated visitor off the login page.** That
mirror gate lives on the login page itself, which calls `readSession()`. Written in the
proxy it would send a visitor holding an EXPIRED cookie to `/dashboard`, whose shell finds
it dead and sends them back — an infinite redirect loop that first appears seven days after
somebody signs in.

**The proxy injects REQUEST headers** — `NextResponse.next({ request: { headers } })`.
`NextResponse.next({ headers })` sets RESPONSE headers, which overwrites a Server Action
response's `text/x-component` content type and breaks EVERY action in the app with an
opaque client-side error that points nowhere near this file.

### A page-level gate, because a layout is not enough

**Every dashboard page's first statement is `await requireDashboardSession()`**, before its
service call. This is not belt-and-braces on the layout check — it fixes a real leak found
by `curl` during this prompt's own verification:

> A request to `/dashboard/projects` with a FORGED cookie came back **200 with all 76 project
> rows in the RSC payload**, alongside `NEXT_REDIRECT;replace;/dashboard/login`. A layout and
> its page render CONCURRENTLY: the layout's redirect fired, but the page had already awaited
> its read and produced its payload. The client router honours the redirect, so nobody ever
> SEES it — the bytes still go over the wire.

Gating inside the page makes the check and the read sequential, so the query never runs.
`__tests__/require-session.test.ts` asserts both the helper's behaviour and — structurally,
by scanning `src/app/(dashboard)/**/page.tsx` — that every page actually calls it.

**Prompt 7 must keep this rule.** For projects the exposure was nil, because those rows are
already public at `/en/projects`. That is luck. `contact_messages` is an inbox of messages
strangers sent the studio, and the identical pattern there leaks something never public.

### The dashboard route group

`src/app/(dashboard)/` — a **second root layout**, deliberately outside `[locale]`. The
public site is bilingual and the locale is a URL segment; the dashboard is an admin tool with
one interface language, and putting it under `[locale]` would make `/en/dashboard` and
`/fa/dashboard` — two URLs and two caches for one tool with one user. The proxy gates
`/dashboard` before its locale leg runs, so nothing there is ever locale-prefixed.

- **The interface language is ENGLISH.** _(Open decision, resolved in prompt 6.)_ Every field
  label maps directly onto a database column name and onto the vocabulary in this file, which
  is what keeps the tool debuggable when somebody has to describe a problem. Persian was
  defensible but would need the full RTL treatment from `legacy/css/i18n.css` applied to the
  chrome — and the CONTENT is bilingual regardless, since the Persian field sits beside the
  English one on every form. `dir="ltr"`, no `is-fa`, **no language switch**.
- **`(shell)` is a nested route group** so `/dashboard/login` renders on a bare document with
  no navigation and no "signed in as" header, while every other route gets both. It adds no
  path segment.
- **Nothing under `(dashboard)` is cached.** No `'use cache'`, no `cacheLife`, no `cacheTag`
  anywhere. The dashboard reads go through the UNCACHED half of `project-service.ts`
  (`listProjectRows`, `getProjectRow`, `getProjectRowById`), which return the bilingual
  `ProjectRow` rather than a locale-collapsed `Project` — an editor shown the value they just
  replaced cannot tell a stale cache from a failed save, and will save again.
- **`loading.tsx` is load-bearing, not decoration.** Cache Components needs a Suspense
  boundary above dynamic work, and every screen here is dynamic by design.
- It imports `globals.css` — the shared token layer — and **none of the five ported
  stylesheets**: those describe a five-column editorial index and a Persian document.

### The cache tags these actions purge

The exact strings, all from `common/services/cache-tags.ts`, never as literals:

| Action                | Purges                                                                               |
| --------------------- | ------------------------------------------------------------------------------------ |
| `createProjectAction` | `projects`, `project:<new-slug>`                                                     |
| `updateProjectAction` | `projects`, `project:<new-slug>`, **and `project:<old-slug>` when the slug changed** |
| `deleteProjectAction` | `projects`, `project:<slug>` — the slug read BEFORE the delete                       |
| `moveProjectAction`   | `projects`, `project:<moved>`, `project:<displaced>`                                 |

- **`updateTag`, never `revalidateTag`.** `updateTag` expires immediately and the same
  request reads fresh; `revalidateTag` serves stale while it refreshes, which to an editor is
  indistinguishable from a save that did not work. If `revalidateTag` is ever genuinely
  needed it MUST pass a cache-life profile as its second argument — the single-argument form
  is deprecated on 16 and still compiles, which is exactly why it survives review.
- **A slug change moves the instance tag.** The old slug exists nowhere after the write, so
  `updateProjectAction` READS THE ROW BEFORE UPDATING IT purely to capture it. Purging only
  the new slug leaves the old detail page cached forever, behind `cacheLife('max')`, at a URL
  that no longer resolves.
- **Purging happens only inside `if (result.ok)`.** Discarding a valid cache on a failed
  write makes every reader pay for a refetch that changes nothing.
- Verified end to end against the seeded database: creating a project took `/en/projects` and
  `/fa/projects` from 76 cards to 77 with no rebuild and no restart, editing a Persian title
  changed `/fa/projects/<slug>` and left `/en` untouched, renaming left nothing at the old
  URL, reordering changed the public order, and deleting took both lists back to 76.

### Every write action, without exception

1. **Re-authorize** — `readSession()` FIRST, before the parse, so an anonymous caller learns
   nothing about the accepted shape and no parsing is done for someone never allowed in.
   Never move it below the parse to make a test pass; mock the session instead.
2. **Re-validate** against `projectSubmissionSchema` (`strictObject`), returning
   `{ ok: false, status: 422, body: z.flattenError(...).fieldErrors }`.
3. **Call a SERVICE** through `toActionResult` — never a repository, never a hand-rolled catch.
4. **Purge the tags**, on success only.
5. **Return a discriminated `ActionResult`.** Never throw for an expected failure: a throw is
   sanitized crossing the RPC boundary and the status and body that field-binding needs are gone.

`id` is a legal argument — it names the RECORD, not the caller. A user, tenant or owner id
never is.

### The two open decisions, resolved

- **~~Persian fields are OPTIONAL on save.~~ REVERSED IN PROMPT 14 — a required field is
  required in BOTH languages, and nothing is copied between them.** `withPersianFallback` is
  gone from every submission schema in this module. The original decision, and the half of it
  that survived:

  > Only `titleEn` is required. `withPersianFallback` writes the English value into an empty
  > `_fa` column before the write — exactly what `scripts/seed.ts` already does for a missing
  > translation, and what `legacy/js/core/i18n.js:154` did before it. Requiring both would
  > block the studio from publishing until somebody had translated it.

  That cost was real and is answered by REFUSING THE SAVE rather than by writing English into
  a Persian column: the editor is told at the field, before anything is stored, and nothing
  is published half-translated either way. What the fallback also did — and this is what
  overturned it — is make a filled-in column indistinguishable from a translated one, forever.

  What is unchanged: the read path still needs no fallback branch (`pickLocale` stays two
  lines), because a required column can no longer be empty; whitespace-only still counts as
  empty; and the stored value is still never trimmed, because several Persian values carry
  meaningful ZWNJs. See "Galleries and required fields (prompt 14)".

- **Deleting a project deletes the row outright.** No `deleted_at`, no undo window — that
  would be a schema change. The confirmation dialog is the only safety net, which is why it
  NAMES the record.

### What prompt 7 reuses

Prompt 7 repeats this CRUD pattern for design, media, studio, contact and messages. These are
built to be reused rather than copied, and are exported from `@/modules/dashboard`:

| Piece                                         | What it owns                                                                                                                                                                                                             |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `RecordForm`                                  | The form scaffold: submit lifecycle, 401/422/404 branching, binding an `ActionResult`'s `fieldErrors` onto inputs, the focus move, the result region. A new editor is a schema, a resolver, some fields and one `onSave` |
| `RecordTable` + `sortRows` + `parseSortState` | The list table with URL-driven sorting. `key: null` preserves the collection's natural order                                                                                                                             |
| `DeleteRecordDialog`                          | The confirmation. Names the record, stays OPEN on failure, `useTransition` so it does not close onto a stale list                                                                                                        |
| `ResultRegion`                                | The inline outcome region, rendering the one normalized `{ status, code, message, fieldErrors }` shape                                                                                                                   |
| `LocaleFieldPair`                             | English and Persian side by side, `dir="rtl"` + `lang="fa"` on the Persian INPUT only. Every remaining area has translated columns                                                                                       |
| `RowReorder`                                  | Two arrows, disabled at the boundaries AND whenever the table is sorted by a column. **DELETED in prompt 11**, replaced by `SortableList`, which is dragged                                                              |
| `requireDashboardSession`                     | The page-level gate above                                                                                                                                                                                                |
| `DASHBOARD_AREAS`                             | The six areas. **Flip `available: true` and add the route folder** — that is the whole navigation change                                                                                                                 |

`FormCheckboxGroup` is deliberately NOT exported: one consumer, and promotion happens on the
second. `design_works.category` and `media.type` are both single-valued, so prompt 7 may
never need it; if it does, move the file to `common/components/form/`.

**Reordering sends an INTENT, not an order.** `moveProjectAction` takes `{ id, direction }`
and the SERVICE computes the new positions from the current rows, renumbering by index rather
than swapping two values — a swap is a silent no-op the moment two rows share a `sort_order`.
A client posting 76 ids in a new order would silently revert anything changed since the page
loaded. A new project is placed FIRST, at `min(sortOrder) - 1`, which costs one read instead
of 76 writes.

### A bug this prompt found and fixed

`NEXT_PUBLIC_MEDIA_URL` had no empty-string preprocess in `common/config/env.ts`, while its
sibling `TURSO_AUTH_TOKEN` in `server-env.ts` did — and `.env.example` ships
`NEXT_PUBLIC_MEDIA_URL=` under a comment saying to leave it empty. So a checkout that copied
the documented contract verbatim failed `npm run build` with "Invalid URL", naming the
variable but not the reason. Fixed with the same preprocess the sibling uses. **The tolerance
that makes a key optional is not the same as accepting how "unset" is spelled in a dotenv
file** — worth remembering when adding an optional variable.

## The rest of the dashboard, deployment and the audit (prompt 7)

Every content area is now editable from the dashboard, `legacy/` is deleted, the app builds
and runs in a container against Turso, CI runs the four-command gate, and Part C of the
adoption playbook has been run against the finished repo. (It was the last prompt in the
planned sequence; prompt 8 follows, and reverses two of the decisions recorded above.)

```
  src/app/(dashboard)/dashboard/(shell)/design/       CRUD, create + edit + delete + reorder
  src/app/(dashboard)/dashboard/(shell)/media/         same shape, plus a related-project select
  src/app/(dashboard)/dashboard/(shell)/studio/        singleton editor, one route, no [id]
  src/app/(dashboard)/dashboard/(shell)/contact/       singleton editor, same shape
  src/app/(dashboard)/dashboard/(shell)/messages/      the inbox: list, read, mark-read, delete
  src/modules/dashboard/components/RepeatableListField.tsx    string[] editor
  src/modules/dashboard/components/RepeatableGroupField.tsx   array-of-objects editor
  src/modules/dashboard/schemas/shared.ts              year bounds + the Persian-fallback helpers
  Dockerfile, .dockerignore, compose.yaml, .github/workflows/ci.yml, scripts/ci-fixture.ts
```

### Design and media follow the projects pattern exactly

`createDesignWorkAction` / `updateDesignWorkAction` / `deleteDesignWorkAction` /
`moveDesignWorkAction` and their media equivalents are `project-actions.ts` with the field
names changed: re-authorize, re-validate against a `strictObject` submission schema, call a
service through `toActionResult`, purge on success only. `design-work-service.ts` and
`media-service.ts` grew the same "dashboard half" `project-service.ts` already had —
bilingual `*Row` reads, no cache, `create`/`update`/`delete`/`move` — for the reasons
recorded under prompt 6.

**No search or filter rail for design (9 rows) or media (14 rows), and that is a scope
decision, not an omission.** `ProjectListScreen` filters 76 rows across four taxonomy axes
because a table that size is genuinely hard to scan; nine and fourteen rows are not. The
sortable `RecordTable` header and the reorder arrows are the whole list experience these two
tables need. Revisit if either collection grows enough that a flat list stops being legible.

### The related-project field is a select, populated by the ROUTE

`schemas/media-form.ts`'s `projectSlug` is a `<select>`, never free text — a hand-typed slug
that does not match a real project produces a dead link on `/en/media/<slug>`, which prompt 5
built "resolve the link before rendering it, tolerate a miss" specifically to survive at READ
time; the WRITE side should not manufacture the exact typo that behaviour exists for. The
options come from `listProjectRows()`, called by `media/[slug]/page.tsx` and `media/new/page.tsx`
(Server Components) and passed to the `'use client'` `MediaForm` as a prop, because a client
form cannot import a `server-only` service. The HTML `<select>` cannot hold `null`, so the form
spells "no related project" as `''` (`NO_RELATED_PROJECT`) and the submission schema converts
that to `null` on the way in.

### `RepeatableListField` and `RepeatableGroupField` — one generic pair, not six bespoke editors

`design_works.team` / `studio.team` / `studio.alumni` are `string[]` columns;
`design_works.facts`, `media.facts`, `studio.founders`, `studio.stats`, `studio.awards`,
`studio.chapters` and `contact.socials` are all arrays of small, flat objects. Building a
bespoke editor per field would be nine near-identical components differing only in which
keys they know about — nine places for one bug (a lost `Remove` handler, a swapped
`k`/`v`) to land once and need fixing nine times. `RepeatableGroupField` takes a `columns`
list of `{ key, label, multiline? }` and is schema-agnostic beyond that, which is what lets
one component describe six different row shapes. Both are built on react-hook-form's
`useFieldArray`, not a hand-rolled `useState` array, so add/remove stays inside the form's
normal dirty/validate lifecycle. Neither ships a raw JSON textarea — the one thing this
prompt was explicitly built to avoid, because a JSON blob in a text field is how a studio
breaks its own site at 11pm.

Both live in `modules/dashboard/components/`, not `common/components/form/`, on the same
promote-on-second-consumer rule `FormCheckboxGroup` already documents: the day a resource
outside `dashboard` needs either one, it moves unchanged.

**Order preservation was verified, not assumed**, after an end-to-end check first appeared to
show an appended award landing FIRST rather than last. The cause was the verification
script's own selector — `input[placeholder="Title"]` matches both the English AND the
Persian column, since `AWARD_COLUMNS`' labels are plain English strings used for both
locales' inputs, and once more than one row existed the script filled an EXISTING row
instead of the newly appended one. Re-run with a locator scoped to the "Awards · English"
`FormItem` confirmed `append()` places the new row last and the public page renders it
there — `useFieldArray.append` behaves exactly as documented. Recorded here because the
same placeholder-collision would trip up the next person who tries to script this form.

### ~~Persian is optional here too, generalized to lists~~ REVERSED IN PROMPT 14

**Both halves of this are gone.** `fallbackText` and `fallbackList` are deleted from
`modules/dashboard/schemas/shared.ts`, and every area's `withPersianFallback` is renamed to
`to<Resource>Columns` because it no longer falls back. What was decided here, for the record:

> Same resolved decision as projects (prompt 6): only `titleEn` is required, everywhere.
> `withPersianFallback` fills an empty Persian TEXT column with its English counterpart
> (`fallbackText`) and — new in this prompt — fills an empty Persian LIST wholesale from the
> English one (`fallbackList`), rather than trying to merge per item. A studio publishing a
> new object should not be blocked on translating its team or its facts table before the
> record can save at all. Per-ITEM content is not filled in.

The TEXT half is overturned by the argument under prompt 6 above. The LIST half needed its own
answer, because removing `fallbackList` without one would have been a NEW way to blank a page
section silently — the failure this project has produced twice already. That answer is
`requireTranslatedList` in `modules/dashboard/schemas/image.ts`: an English list beside an
empty Persian one is REFUSED, at the Persian control, before anything is stored. Per-item
content is still not filled in, and that part never needed to change.

The dashboard's OWN submission schemas (`design-work-form.ts`, `media-form.ts`,
`studio-form.ts`, `contact-form.ts`) are deliberately more lenient than
`common/schemas/*.ts`'s `*CreateSchema`s — e.g. `titleFa` has no `.min(1)` here, though the
common schema's inferred TYPE says `string`. This is not a drift: the common schemas are
never `.parse()`d in the dashboard write path at all (the repositories only parse the OUTPUT
row, per prompt 2's rule), so they function purely as a TypeScript type anchor that
`withPersianFallback`'s return value is checked against structurally. The zod `.min(1)` in
`ProjectCreate`/`DesignWorkCreate`/etc. is therefore decorative outside the seed and outside
any future code path that actually calls `.parse()` on them — worth knowing before assuming
those schemas are a runtime gate on this path.

### The studio and contact editors are singletons: no list, no create, no delete

**Resolved: one submit for the whole record**, not one action per collection
(`studioSubmissionSchema` / `contactSubmissionSchema` cover the entire row). `/studio` and
`/contact` are each read as ONE page — the manifesto sits above the founders which sit above
the numbers — and a partial save could leave the public page showing a combination the editor
never previewed. `updateStudioAction` and `updateContactAction` take no id at all: `studio`
and `contact` are pinned to id 1 by a CHECK constraint, and `updateStudio`/`updateContact`
always target that row. Neither service exposes a dashboard-facing `create*`: offering one
risks a second attempt at row 1, which the database would refuse with a constraint error
instead of the field-level message a form should give. If the database is unseeded,
`getStudioRow()`/`getContactRow()` return `null` and the page renders a plain "run
`npm run db:migrate`" message rather than a broken form — there is nothing to build a create
form's `defaultValues` from.

`RepeatableGroupField` is reused for `founders`, `stats`, `awards`, `chapters` and `socials`;
`RepeatableListField` is reused for `team` and `alumni`. No third variant was built.

### The messages inbox

`/dashboard/messages` lists `contact_messages` newest-first (already the repository's native
order — no column here is sortable in the UI, and `RecordTable` renders it with `key: null`
throughout to preserve that order rather than re-sorting). Unread rows carry a visual marker
(`text-t-hi` + a dot, `aria-hidden`) plus an `sr-only "(unread)"` word, so the state is never
colour-only.

**Marking a message read fires from a mounted CLIENT component, not from the route's own
render.** The tempting alternative — have `messages/[id]/page.tsx` call
`markContactMessageRead` while it renders — has a real failure mode: `next/link` prefetches a
route on hover/viewport by default, so a reader merely scanning the inbox and pausing over a
row would silently mark it read before ever opening it. Prefetching fetches the RSC payload
ahead of time; it does not mount or hydrate client components, so a `useEffect` in
`MessageDetailScreen` only fires on an actual, real navigation. This also keeps the write
inside the module's one mutation mechanism — a Server Action — rather than carving out a
second one (a route-render side effect) for this single case.

**No cache tag is purged, anywhere in `contact-message-actions.ts`, and that is checked by a
test, not assumed.** `contact_messages` is declared in `cache-tags.ts` but deliberately never
cached (prompt 2) and no public page reads it — the public contact PAGE reads the `contact`
singleton, a different table these actions never touch. `__tests__/contact-message-actions.test.ts`
reads the action file's own source and asserts it contains no `updateTag(` call and no
`next/cache` import, the same pinning technique `require-session.test.ts` uses for the
session gate, so a purge added here later without updating that test fails immediately.

### The cache tags this prompt's actions purge

| Action(s)                                                     | Purges                                                                         |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `create`/`update`/`delete`/`moveDesignWorkAction`             | `design-works`, `design-work:<slug>`, and `design-work:<old-slug>` on a rename |
| `create`/`update`/`delete`/`moveMediaAction`                  | `media`, `media:<slug>`, and `media:<old-slug>` on a rename                    |
| `updateStudioAction`                                          | `studio` only — a singleton has no instance tag                                |
| `updateContactAction`                                         | `contact` only                                                                 |
| `markContactMessageReadAction` / `deleteContactMessageAction` | **nothing** — see above                                                        |

Verified end to end against the seeded database (§8 of the prompt this section answers):
editing a design work's Persian title changed `/fa/design/<slug>` immediately and left
`/en/design/<slug>` untouched; choosing a related project on a media entry produced a working
link on its public detail page; editing the studio manifesto changed `/en/studio` immediately;
an award added through `RepeatableGroupField` rendered on the public page in append order;
submitting the public contact form produced an unread row that opening marked read and
deleting removed. `docker compose`'s equivalent (a container built from this repo, run
against a database reached the same way Turso would be) served the site and reflected a
dashboard write on the public page from inside that same container — see the container
section below for what stood in for the real Turso credentials this environment does not
have.

### Deleting `legacy/`

Every prompt that needed it had read it: prompt 2 seeded from `legacy/data/`, prompt 3 ported
`legacy/js/` and `legacy/css/`, prompts 4 and 5 reproduced its layouts. `git rm -r legacy/`
landed in the same commit as `scripts/seed.ts` and the two tests that depended on it
(`seed.test.ts` directly, `project-repository.test.ts` indirectly through the now-deleted
`seeded-database.ts` fixture helper) — confirmed by grep before deleting anything, and by
running `npm run typecheck && npm run lint && npm run build && npm run test` clean afterward.
`project-repository.test.ts` was rewritten rather than deleted: it now migrates a throwaway
database and writes its own fixture row through `projectRepository.create`, so the
null-for-missing-slug and JSON-column-decodes-to-array contracts are still covered, with no
dependency on `legacy/` or any particular content having existed.

**The seed reproduced every record before deletion, and that was confirmed, not assumed:**
`npx tsx --conditions=react-server scripts/seed.ts` printed `projects 76 · design_works 9 ·
media 14 · studio 1 · contact 1 · contact_messages 0 (left untouched)` immediately before the
`git rm`, matching every count AGENTS.md already declared.

**`scripts/seed.ts` has no successor, and `npm run db:seed` is gone from `package.json`.**
_(The script name came back in prompt 9 for `scripts/seed-taxonomy.ts`, which seeds the term
table and nothing else — it is not this script reborn and has a different data source.)_
Its entire job was porting `legacy/data/*.js` into the database; once that tree is gone there
is nothing left to seed FROM. The database is now the only copy of the studio's content —
the README documents restoring a new environment from a `turso db shell ... .dump` backup
instead of re-running a migration script with no data source. **The production Turso database
must be seeded from `scripts/seed.ts` BEFORE this commit is deployed for the first time** —
run it from the last commit that still has both `scripts/seed.ts` and `legacy/` (available in
git history), against production credentials, before or as part of rolling this prompt out.
This repository was not deployed to a real Turso instance as part of this work — see the
container section below.

### The container needs no volume, and Cache Components needed a real database at BUILD time too

`Dockerfile` / `.dockerignore` / `compose.yaml` are the architecture skill's templates,
adapted for the one structural difference this app has from the template's assumed shape:
there is no HTTP backend and no `api` service, so `compose.yaml` has one service, not two, and
nothing here needs the "browser URL vs. container-internal URL" split the template exists to
teach — `TURSO_DATABASE_URL` is the same value everywhere. `Dockerfile`'s `ARG`/`ENV` set is
`NEXT_PUBLIC_SITE_URL` / `NEXT_PUBLIC_MEDIA_URL` (public, build-time) and
`TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` (also build-time — see below); `ADMIN_PASSWORD` and
`SESSION_SECRET` are baked in the builder stage as fixed, non-secret placeholder strings,
never as `ARG`s, so a real credential is never even offered the chance to land in a layer.

**A bug this prompt found and fixed: `public/` did not exist.** This app ships zero image
files, so no prior prompt had ever needed a `public/` directory — and the Dockerfile
template's `COPY --from=builder /app/public ./public` failed the image build outright with
"not found" the first time it was tried. Fixed by adding `public/.gitkeep`; Next's standalone
trace and the Dockerfile both need the directory to exist even though it holds nothing.

**`generateStaticParams` needs the database to hold real rows at BUILD time, not just at
runtime — verified by trying it empty.** With `cacheComponents: true`, Next 16 fails the build
outright if any `generateStaticParams` returns zero results ("all generateStaticParams
functions must return at least one result"); this app's project/design/media detail routes
derive their params from the database, so `docker build` needs `TURSO_DATABASE_URL` (and
`TURSO_AUTH_TOKEN` if it is a `libsql://` URL) to be REACHABLE and non-empty from wherever the
build runs, not only from the running container — both are therefore `ARG`s in the builder
stage, unlike a typical REST-backed app where only `NEXT_PUBLIC_*` values need to be. This is
the same constraint that shaped the CI fixture below.

**Superseded for EMPTY tables (bulk import, 2026-09-18).** The studio cleared `projects`,
`design_works` and `media` to bulk-import its real archive, and the build then failed on the
empty tables. The three detail routes now build their params through `localeSlugParams`
(`src/common/utils/static-params.ts`), which answers an empty collection with one
`__empty__` placeholder per locale. That slug can never match a row, so the page's own
`notFound()` runs for it, and `dynamicParams` still renders real slugs on demand. The
database must still be REACHABLE at build time. It no longer has to be non-empty.

**Verified locally with a substitution, not against real Turso — recorded rather than
glossed over.** This environment has no Turso credentials, so the container verification used
a local `file:` database (the seeded dev `kavan.db`) passed through a bind-mounted volume as
a stand-in for the network Turso connection production actually uses; `TURSO_DATABASE_URL` is
read identically either way; only the write path being local-disk instead of network-Turso is
different. `docker build` with that substitution produced 245 static pages matching the
seeded counts; the running container answered `/api/health` with `200 {"ok":true}` and
Docker's own `HEALTHCHECK` reported `healthy`; and a dashboard sign-in, a design-work edit,
and its immediate appearance on `/fa/design/<slug>` all succeeded against that same running
container. One operational finding from that run, specific to the substitution and NOT a
product defect: a bind-mounted host file must be writable by the container's non-root
`appuser` (uid 1001) — the container runs as non-root deliberately (Dockerfile), and a
read-only mount produced "Network error, no response" on save with nothing useful in
`docker logs` (a production Next server logs no per-request access log by default, unlike
`next dev`). Irrelevant to a real deploy, where Turso is reached over the network and there is
no local file whose permissions matter — recorded here so the next person debugging a
container-local write failure checks the mount before the code.

### CI needed its own fixture, because `scripts/seed.ts` cannot survive to serve it

`.github/workflows/ci.yml` runs the four-command gate on every push, minus the
`build-storybook` step the template appends (no component workshop in this project — see
Deviations, below). The harder problem was the database: `npm run build` needs a non-empty
one (previous section), but `scripts/seed.ts` is deleted in the SAME history CI has to keep
building against every push AFTER this one — a workflow step that shells out to a deleted
script breaks the very next push. `scripts/ci-fixture.ts` is the answer: it is NOT a seed —
no legacy data, no bilingual editorial content, no claim of being real — it migrates a
throwaway `file:` database and writes exactly one minimal row per table
`generateStaticParams` reads (one project, one design work, one media entry) through the same
repositories the app uses. Verified locally before committing: `npm run build` against that
fixtured throwaway database produced 53 static pages and exit code 0, where the same build
against a migrated-but-EMPTY database failed outright with the `generateStaticParams` error
above. It is intentionally not wired to any `package.json` script name a developer would run
by habit — it exists solely for CI, per `references/11-tooling-and-gates.md` §10's rule that
`scripts/` may hold ad-hoc operational tooling nothing in `src/` imports from.

### The two open decisions, resolved

- **Studio and contact save the whole record in one submit, not one action per collection.**
  See "The studio and contact editors are singletons," above. Recommended in the prompt and
  taken as recommended, because a partial save could show a combination of new and old
  content the editor never previewed on a page that is read as one continuous document.
- **A database backup belongs in the deploy sequence: yes.** `README.md`'s deploy steps open
  with `turso db shell <database-name> ".dump" > backup-$(date +%F).sql`, before migrations
  run. Taken as recommended: once `legacy/` is gone, the live database is the only copy of the
  studio's content, and the cost of the step is one documented command.

### Outstanding — owed, not fixed here

Nothing new. The one debt this repository already carried into this prompt is unchanged and
still owed: `references/02-design-system.md` §7's a11y stories for the nine `ds/` controls
(Button, Input, Textarea, Select, Checkbox, Table, Dialog, Field, Label), deferred under the
no-Storybook decision recorded below. This prompt added no `ds/`-tier component —
`RepeatableListField` and `RepeatableGroupField` are `dashboard`-module components, not `ds/`
primitives — so it neither pays down nor adds to that debt.

### The Part C conformance audit

Run against the finished repository. **Zero unmet blockers.** Every check below was executed
directly (grep commands from the playbook's "how to verify" column, or read the source where
a grep cannot settle the question) rather than inferred; a hit that turned out to be a
docstring or a test-mock forwarding call is called out as a false positive rather than
silently dropped.

**Verified this pass, all PASS**, spanning the checks most likely to have moved under this
prompt's diff and every blocker in the checklist:

`BND-01` `BND-02` (all six modules) `BND-03` `BND-04` `BND-05` `BND-08` (all six) `BND-11` ·
`DS-01` `DS-11` · `SCH-01` `SCH-10` · `ACT-01` `ACT-03` `ACT-05` `ACT-07` `ACT-09` `ACT-15`
`ACT-16` · `ERR-06` `ERR-11` · `RTE-02` `RTE-09` (single `(dashboard)/loading.tsx` covers
every nested route, including all five new areas) · `STA-09` · `TST-10` · `TOOL-01` `TOOL-11`
· `DATA-16`.

Two of those are worth a sentence each, because the grep alone is inconclusive:

- **`ACT-15`/`ACT-16`** (the two the prompt asked to be checked with particular care): every
  tag in `CACHE_TAGS` is purged by at least one action (`contactMessages` is the sole,
  documented exception — declared, never cached, never purged, exactly as prompt 2 specified)
  and `grep -rn "revalidateTag([^,)]*)" src` matches only the two dashboard action TEST FILES'
  own mock definitions (`revalidateTag: (...args) => revalidateTag(...args)`, a passthrough
  spy, never invoked with a literal single tag) — no production code calls the deprecated
  single-argument form anywhere.
- **`RTE-02`**: the raw grep also flags `DesignWorkListScreen.tsx` / `MediaListScreen.tsx` /
  `ProjectListScreen.tsx` reading `searchParams.sort` without `await`. Each is reading an
  ALREADY-AWAITED plain object passed down as a prop from its `page.tsx` (`const [rows,
params] = await Promise.all([...service call..., searchParams])`), not the Next.js promise
  itself — a false positive the heuristic cannot distinguish, confirmed by reading each
  `page.tsx`.

**Inherited, not re-verified item-by-item this pass:** every Part C item not listed above —
principally the `DS-`, `FRM-`, `STA-` and `TST-` items describing the `ds/`/`form/` tiers, the
React Query wiring and the mock layer, none of which this prompt touched. These were sound as
of prompt 6 (no contrary evidence found while working through this prompt) and this audit did
not re-derive them from scratch; a future full re-audit should still walk the complete
checklist rather than trust this note indefinitely.

**Score, computed only over the items actually verified in this pass** (blockers excluded
per the rubric — they gate rather than score): 7 majors met, 0 unmet; the minors checked
(`BND-11`, `RTE-09`) both met. `(3×7 + 1×2) / (3×7 + 1×2) = 1.00` on that subset. This is a
narrower claim than "the repository scores 1.00 on Part C" — it says the highest-risk slice
this prompt could have broken did not break, not that all ~100 items were individually
re-scored.

**Deviations, each recorded rather than silently accepted, and NOT counted as failures**:

- No search/filter rail for design or media (see above) — a scope decision proportional to
  9 and 14 rows, not a missing feature.
- `contact-message-actions.ts` purges no cache tag — by design, pinned by a test (see above).
- Marking a message read happens client-side on mount, not in the route's own render — see
  above; the alternative has a real prefetch-triggered false-positive-read failure mode.
- `scripts/seed.ts`, `legacy/` and their two dependent tests are gone; `scripts/ci-fixture.ts`
  stands in for CI's throwaway database, and is explicitly NOT a seed script reborn.
- The dashboard's own submission schemas are more lenient than `common/schemas/*.ts`'s
  `*CreateSchema`s on Persian fields — not a drift, because the latter are never `.parse()`d
  on this path (see "Persian is optional here too," above).
- Container verification substituted a local `file:` database for network Turso, for the
  reason stated above (no Turso credentials in this environment); the production Turso
  database must still be seeded from `scripts/seed.ts` before this prompt's first real
  deploy, from the commit before this one.

## next-intl, the Persian webfont and the masthead (prompt 8)

Two decisions this file recorded are **deliberately reversed here**, and both reversals are
written down beside the originals so the next agent does not "fix" them back: the
hand-rolled i18n layer is now next-intl, and "zero webfont bytes" is now "one webfont,
Persian only".

```
  src/common/i18n/routing.ts       defineRouting — locales, defaultLocale, prefix, no cookie
  src/common/i18n/navigation.ts    createNavigation — Link, usePathname, getPathname (+ 2 wrappers)
  src/common/i18n/request.ts       getRequestConfig, locale from next/root-params
  src/common/i18n/catalog.ts       loads the JSON, declares AppConfig, TYPES the fa catalog
  src/common/i18n/messages/{en,fa}.json   the strings
  src/common/i18n/translator.ts    getIntl(locale) — t · num · count · term · list
  src/common/components/layout/SectionEscape.tsx   the Escape key the deleted Closer had
```

### The installed version, and why the shape matters

**next-intl `4.14.0`** (`npm i next-intl@latest`, 2026-08-28), against Next.js `16.3.2`.
Its `peerDependencies` accept `next: ^16.0.0`, so 16.3 needed no pin and none was taken.

The App Router API changed shape at v4 and a v3-shaped setup fails at build naming a file
you did not write. What this repo uses is the v4 set: `defineRouting`, `createNavigation`,
`getRequestConfig`, and `createNextIntlPlugin` in `next.config.ts` — the plugin is what
aliases `next-intl/config` to `src/common/i18n/request.ts`, and **without it every
next-intl server API throws "Invalid i18n request configuration detected"**. The path is
non-default (`./src/common/i18n/request.ts`, not `src/i18n/request.ts`) because shared
infrastructure lives under `common/` here.

`request.ts` reads the locale from **`next/root-params`, not `requestLocale`**.
`requestLocale` is deprecated in v4 and reads a header, which under Cache Components would
make every page that touches it dynamic — this app prerenders 245 pages and must keep
doing so. `next/root-params` reads the `[locale]` segment and is static-safe on 16.3.

### Why the hand-rolled dictionary was reversed

`messages.ts` was a 411-line TypeScript object and `translator.ts` a hand-written `t`/`num`/
`term`/`list`. That was a defensible starting point and its header said so. It is reversed
because next-intl owns plural rules, per-locale number and date formatting, ICU message
arguments and rich text, and — the half that actually bit — it keeps **the routing, the
redirect and the alternate links in one place**, where the hand-rolled version had them in
three: a string-concatenating `localeHref`, a bespoke `Accept-Language` parser in the
proxy, and a `localeAlternates` that agreed with both only by inspection.

### The catalogs, and the two properties that had to survive the move

`src/common/i18n/messages/en.json` and `fa.json`, **generated from `messages.ts`
programmatically** rather than retyped, so every Persian string — zero-width non-joiners
included — is byte-identical to the port.

- **KEYS ARE NEVER RENAMED, REGROUPED OR TIDIED.** They are not an internal detail: the
  ported stylesheets and the projects module name them directly, and `term()` composes
  `${group}.${value}` from a **database column**, so `<group>.<value>` is load-bearing.
  `type.Interior Design` still has a space in it. Renaming one is a repo-wide edit.
- **Nested JSON, flat call site, and that is not a rename.** next-intl addresses a message
  by a dotted PATH, so `{"nav": {"projects": …}}` is asked for as `t('nav.projects')` —
  the exact string the old flat table used as its key. Every call site is unchanged.
- **A missing Persian string is still a COMPILE error.** `catalog.ts` annotates the Persian
  import as `Messages` (`const faMessages: Messages = fa`), which is what reproduces the old
  `Record<MessageKey, string>`. Verified by deleting `nav.projects` from `fa.json`:
  `npm run typecheck` fails and names the missing key. The `AppConfig` augmentation on top
  of that makes `t('nav.projcts')` a type error too — also verified.
- **The EXTRA-key direction is a test, not a type.** Excess-property checking does not apply
  to a variable assignment, so a Persian key nothing renders is invisible to `tsc`.
  `__tests__/catalog.test.ts` covers it, along with "no Persian numerals in a stored string"
  and a guard against ICU-significant characters (`{`, `}`, `'`) — next-intl parses every
  message as ICU, so one of those would be a silent parse failure rather than the string an
  author meant.
- **`term()` does NOT go through next-intl, deliberately.** next-intl renders the KEY for a
  missing message, which would put the literal `status.Warehouse` on a public page. Its
  argument comes from a database column and the dashboard can introduce a value nobody has
  translated, so `term()` looks at the catalogs directly and degrades **fa → en → the raw
  value**. Verified end to end: a project whose `status` column held `Mothballed` rendered
  `Mothballed` on the card, in the spec table and in the filter rail — never
  `status.Mothballed`, never blank.
- **`ui.close` was removed from both catalogs.** Its only consumer was the deleted closer
  (the button's label and `relang()`'s re-label of it). Grepped first, then removed together
  with the `ShellStrings.close` plumbing that fed it. `ui.escToClose` STAYS — `SectionHint`
  and the shell's `#hint` both still use it. **Both halves of this changed in prompt 12:**
  `ui.close` is BACK, for the filter drawer's dismiss control, and `ui.escToClose` now has
  exactly one consumer, `motion/shell.ts`'s write into `#hint` — an element that no longer
  exists, so the write is a guarded no-op. See "Touch chrome and the filter drawer
  (prompt 12)".

### Numbers: two paths, and which call sites take which

`num()` and `count()` are both on the dictionary and they are not interchangeable.

| Path           | Implementation                                                                 | Takes              | Call sites                                                                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------ | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `num(value)`   | `faDigits` — a pure string transform, **digit shaping only, never grouping**   | `string \| number` | Years (`project.year`, `entry.year`, `work.year`, `chapter.year`, `award.year`, `BRAND.founded`), `contact.postcode`, zero-padded column and jump indices (`'01'`), and already-FORMATTED strings (`project.area` = `'1,240 m²'`) |
| `count(value)` | next-intl's `createFormatter().number` — locale digits **and** locale grouping | `number`           | Genuine quantities: the footer's project count, the filter rails' option counts and "shown" figure, `shown.length` on the design and media screens, `studio.team.length` / `alumni.length`                                        |

**~~Phone numbers are not shaped~~ REVERSED IN PROMPT 23.** `ContactScreen` used to keep a
phone Latin on `/fa` ("Persian numerals in a `tel:` label are read by nobody's dialler"). The
owner wrote her numbers in Persian digits, so the contact page's phone LABELS now go through
`num()` (`۰۹۱۲۴۲۷۴۱۳۳`, `۰۲۱-۲۲۷۳۰۰۵۴`) inside `<bdi dir="ltr">`; the `tel:` href stays Latin.

**`num` is not `format.number` and that is the whole point.** `format.number(2007)` is
`'۲٬۰۰۷'`, so routing years through the formatter would print a thousands separator inside
every project card's year. And several call sites hand it a string a number formatter
cannot take at all — `digits.ts:28` records that deliberately. `count` exists so a genuine
quantity still gets the separator right (U+066C in Persian) the day a collection passes a
thousand; today every one of them is under a hundred, so the two agree on real data and
`__tests__/translator.test.ts` pins the difference rather than the coincidence.

### Routing: what each prompt-4 helper became

| Prompt 4                         | Now                                                                                                                                                                                                                                                   |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `localeHref(locale, path)`       | **Kept as a thin wrapper** over next-intl's `getPathname`. Fifteen callers need the STRING, not a `Link`: `basePath` props on the filter rails, `app/sitemap.ts`'s absolute URLs, the shell transition's imperative `router.push`                     |
| `switchLocale(pathname, next)`   | **Deleted, no successor.** `LanguageSwitch` asks next-intl's `usePathname()` for the locale-less path and hands `<Link locale={…}>` the swap                                                                                                          |
| `resolveLocale(acceptLanguage)`  | **Deleted.** next-intl negotiates with `Negotiator` + `@formatjs/intl-localematcher` inside the middleware                                                                                                                                            |
| `localeAlternates(locale, path)` | Same name, same callers, **now sourced from `getPathname`** so the canonical and the hreflang set cannot disagree — and cannot disagree with next-intl's own `alternateLinks` response header either, since both compile down to one `routing` object |
| `isLocale` / `DEFAULT_LOCALE`    | Kept, both now reading `routing` (`hasLocale`, `routing.defaultLocale`) rather than declaring a second copy                                                                                                                                           |

Two configuration choices in `routing.ts` are decisions, not defaults:

- **`localePrefix: 'always'`.** Both locales stay prefixed including the default. Dropping
  the prefix for English would change every canonical URL, `app/sitemap.ts` and both
  `generateStaticParams` sets at once.
- **`localeCookie: false`.** next-intl writes `NEXT_LOCALE` by default and **prefers it over
  `Accept-Language`**, which would reintroduce exactly the stored `kavan.lang` preference
  prompt 4 dropped: the language is in the URL, which is a better memory because it travels
  with a shared link. Asserted by a test (`set-cookie` must be absent) as well as by config.

**`routing.ts` must not import `next/navigation`** — `src/proxy.ts` imports it, and the
proxy runs before route resolution. That is the only reason `createNavigation` lives one
file away in `navigation.ts` instead of beside the config it configures.

**One behaviour regression, recorded rather than glossed over:** `resolveLocale` matched the
obsolete `pe` / `pe-IR` tag as Persian (`legacy/js/core/i18n.js:97` tested `/^fa|^pe/`).
next-intl's BCP-47 matcher does not, so `Accept-Language: pe-IR` now resolves to English
rather than Persian. Every other case is identical — quality ordering, `q=0`, a partial
match like `fan`, and an absent header — and all of them are pinned in
`src/__tests__/proxy.test.ts`. `pe` was deprecated in favour of `fa` in 1989 and no current
browser emits it; the fix, if one is ever wanted, is a `localeDetection` callback rather
than a second parser.

### The proxy composes two middlewares, in a fixed order

`src/proxy.ts` still exports its own `proxy` function and its own matcher. next-intl's
middleware is **built once at module scope and called INSIDE** it, after the
`isPrivateRoute` early return:

```ts
const routeLocale = createMiddleware(routing);          // compiled once, not per request

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isPrivateRoute(pathname)) return gateDashboard(request, pathname);   // leg 1
  return routeLocale(request);                                             // leg 2
}
```

- **The file is NOT replaced by `export default createMiddleware(routing)`**, the shape
  next-intl documents. That would lose leg 1 entirely, and next-intl's matcher would then
  see `/dashboard` — the one request that must never be locale-prefixed, because the
  dashboard is deliberately outside `[locale]` and `/en/dashboard` is not a route.
- **The matcher is unchanged and is not merged with next-intl's.** One matcher, and
  `/dashboard` is caught by leg 1 before the locale leg ever runs.
- **`x-current-path` and the exact spelling `NextResponse.next({ request: { headers } })`
  are untouched.** The other spelling sets RESPONSE headers and breaks every Server Action
  in the app with no server error and no stack — see the file header.
- **The redirect is still a 307.** `NextResponse.redirect` defaults to 307 and next-intl
  passes no status, so this was verified rather than configured: `curl` on `/` answers
  `307`, `Location: /en`, and `/fa` under `Accept-Language: fa`.

Verified against a production build: `/dashboard`, `/dashboard/login` and
`/dashboard/projects` are never locale-prefixed even with `Accept-Language: fa`, and **two
Server Actions still succeed** — signing in, and saving a project, which answered "Saved.
The public site is already showing it" with no console error, wrote the row, and purged the
tag so `/en/projects/<slug>` reflected it immediately.

### The Persian webfont, and what it costs

> **The face has changed twice since; the loading rules below have not.** Vazirmatn became
> Morabba (`next/font/local`, 2026-09-19) and then **B Nazanin** (prompt 17), both
> self-hosted from `public/fonts/` through `common/styles/fonts.ts`. `preload: false`, the
> variable on the Persian `<html>` only, and the fallback stack behind it all still hold. See
> "Type, themes and the scrollbar (prompt 17)".

`Vazirmatn` via `next/font/google` in `src/app/[locale]/layout.tsx`, `subsets: ['arabic',
'latin']`, `display: 'swap'`, exposed as the CSS variable `--f-vazirmatn` and referenced
from the Persian stack in `common/styles/i18n.css`. No family literal outside the token
layer, and `var(--f-vazirmatn, "Vazirmatn")` keeps a locally-installed copy working if the
request is blocked. The rest of the fallback stack stays behind it, so a failed request
lands on IRANSansX or Tahoma and never on a browser serif default.

- **The variable is set on the `<html>` of the PERSIAN document only**, alongside `is-fa`.
  English carries neither, so nothing there ever resolves to the family.
- **`preload: false`, and that is the load-bearing option.** `next/font` preloads by
  default, and the preload is emitted by the LAYOUT — which both locales share — so
  `/en` was fetching both `.woff2` subsets with `--f-vazirmatn` unset and not one glyph
  rendered from them. **This does not reproduce in `next dev` in a way you would notice and
  the tag names the file by hash, so it was caught by measuring, not by reading.** With
  preloading off the CSS drives the request, which happens under `html.is-fa` and nowhere
  else. Measured in a real browser against a production build: **English = 0 font requests;
  Persian = 2** (arabic + latin subsets), `document.fonts.check('16px Vazirmatn', 'کاوان')`
  true.
- **What it costs.** On Persian the fetch starts after the stylesheet is parsed rather than
  at HTML parse — a slightly later swap. With the font request held back 3s, Persian text
  paints immediately in the fallback (no FOIT, no blank) and reflows ~5% on swap. English
  is unchanged and still request-free.
- **The `@font-face` block itself rides in a stylesheet both locales link.** That is ~1KB of
  CSS on an English page and **zero font bytes**, which is the claim that matters.
- The two comments in `globals.css` that said "no next/font, no CDN font CSS" were corrected
  in the same commit rather than left to mislead.

### The closer is gone; the language switch stands in its place

`Closer.tsx` and its barrel export are deleted. `LanguageSwitch` moved into the slot it
occupied — the end of the masthead row — and is **moved, not duplicated**; nothing else
replaces the closer. Its three known loose ends were all handled, and a **fourth was found
by checking rather than assuming**:

1. **CSS.** `.closer` / `.closer__x` in `shell.css` and their two `[dir="rtl"]` mirrors in
   `i18n.css` are removed. No dead selectors.
2. **`motion/shell.ts`.** `getElementById('closer')`, `onCloserClick`, its `addEventListener`,
   its `destroy()` removal, and `relang()`'s re-label of the button's `<span>` are all gone
   together.
3. **The masthead's own positioning rule was rewritten, not just inherited.** The switch was
   `position: absolute; inset-inline-end: 5.5rem` — offset to clear the closer at `right: 0`
   — and hidden entirely when a section was open. It is now `margin-inline-start: auto` in
   the flex row, so `dir` mirrors it with **no RTL rule at all**; the closer needed one
   precisely because it was pinned to a physical edge. It inherits the closer's visibility
   contract: shown in an open section (the footer carries the switch on the wide index), and
   shown at every stage state below 860px where the footer has no room for it. Measured in
   both directions at 1440 and 800: flush against the masthead's inline-end, right in
   English and left in Persian.
4. **ESCAPE DID NOT SURVIVE, contrary to the assumption — and `SectionEscape` is the fix.**
   `Closer` bound Escape at the ROUTE level. The reasoning going in was that
   `createShell`'s own `keydown` handler already covered it. **It does not**, and pressing
   Escape on `/en/projects` did nothing at all: the shell is constructed by
   `ShellTransition`, which only the INDEX route renders, and navigating to a section
   unmounts it and runs `destroy()` — which takes that listener off `window` by design. A
   reader who deep-links to a section never had a shell in the first place. So on every
   route where Escape means anything, the handler was not bound.
   `common/components/layout/SectionEscape.tsx` is a non-visual client leaf in the site
   layout that restores it, with `Closer`'s exact rule (`history.length > 1 ? back() :
push(home)`). Verified in a browser: Escape returns to the index from a section, goes to
   the locale index from a deep link with no history behind it, and does nothing on the
   index.

### Client leaves stopped importing the catalogs

`NextIntlClientProvider` sits in `src/app/[locale]/layout.tsx` with `locale` and `messages`
passed **explicitly**, so the provider awaits no request scope — this layout is the root of
every prerendered page and letting it read request config under Cache Components is exactly
the thing `next/root-params` was chosen to avoid. What needs it is small and specific:
`LanguageSwitch`'s `Link` and `usePathname` resolve the current locale from that context.

It also paid for itself. `(site)/error.tsx` and `ContactForm` now call `useTranslations()`
instead of building a dictionary from a `locale` prop — which had pulled **both** catalogs
into the browser bundle. `ContactForm` therefore takes **no props at all** now, and
`ContactScreen` lost the `locale` it existed only to forward; `createContactFormSchema`
takes the `t` function rather than a whole `Dictionary`, so either accessor can feed it.
The dashboard is **not** wrapped in a provider and is not localized — that decision stands
unchanged.

### One test-only configuration change

`vitest.config.mts` gained `test.server.deps.inline: ['next-intl']`. next-intl ships ESM
that imports `next/server` and `next/navigation` as BARE specifiers; externalized — the
default for anything under `node_modules` — those reach Node's resolver, which cannot read
the `exports` map that maps them, and every suite touching `next-intl/middleware` or
`next-intl/navigation` fails with "Cannot find module … Did you mean to import
next/server.js?". It is a test-resolution concern only; the Next.js bundler resolves both.

### The two open decisions, resolved

- **`messages.ts` is DELETED, not kept as a re-export shim.** Taken as recommended. Two
  sources for one dictionary is the drift `cache-tags.ts:6` exists to prevent one concern
  over, and a shim would have kept a 411-line file alive as the thing everyone edits while
  the JSON quietly became the thing that ships. `catalog.ts` replaces it and is a **loader**,
  not a second copy: it imports the JSON, types it, and exports `MESSAGES`. `grep -rn
"getDictionary" src/` returns only three prose mentions in comments explaining the rename.
- **Persian numerals come from `faDigits` for strings and from next-intl's formatter for
  quantities.** Taken as recommended, and the split is sharper than the recommendation:
  see the table above. The deciding case is that `project.year` is a `number` yet must not
  be grouped, so "is it a number" was the wrong question — "is it a quantity" is the right
  one.

## Editable taxonomies (prompt 9)

Every closed axis in the app was a frozen `as const` array in `src/common/schemas/enums.ts`
and the write schemas enforced it with `z.enum`. So there was no way to add a category, hide
a retired or empty one, change the order options appear in, or change a Persian label —
every one of those was a code edit and a deploy, from a dashboard built so the studio would
not need one. A term is a row now.

```
  src/common/services/schema.ts             taxonomy_terms + its unique index
  src/common/schemas/taxonomy.ts            subjects, axes, SUBJECT_AXES, the row contract
  src/common/services/taxonomy-repository.ts   queries + THE zod parse
  src/common/services/taxonomy-service.ts   cached public half · uncached dashboard half
  src/common/utils/taxonomy.ts              the rail's three-way degradation rule (pure)
  src/modules/dashboard/components/TaxonomyEditor.tsx   ONE editor, mounted three times
  src/modules/dashboard/actions/taxonomy-actions.ts     five actions
  src/modules/dashboard/lib/taxonomy-guard.ts           the write-time check, as one clause
  scripts/seed-taxonomy.ts                  `npm run db:seed`
```

### The table, and the index that is not optional

`taxonomy_terms`: `id`, `subject` (`project|design|media`), `axis`
(~~`type|status|scale|category`~~ — **REVERSED IN PROMPT 24**: the axes are rows of
`filter_axes`, and `axis` holds one of their keys; `subject` and `axis` are no longer both
`z.enum`s, only `subject` is), `value`, `label_en`, `label_fa`, `sort_order`, `visible`, and
the shared timestamps. **One table for all three subjects** — the axes differ but the shape
does not, and three tables would be three migrations, three repositories and three editors
for one change.

**`UNIQUE (subject, axis, value)`.** That triple is a term's identity — it is what a content
row's stored string resolves against. Without the index two rows can claim one value, and
then the option list renders it twice, the usage count goes to whichever was read first, and
deleting one leaves the other, with no error anywhere.

**There is deliberately NO foreign key** from a content row to a term, for the same reason
`media.project_slug` has none: a term may be hidden, deleted from a shell, or never have
existed for a value an older row carries, and such a row must **degrade** — render its raw
value, stay filterable — rather than disappear or fail a constraint.

### The write path: `z.enum` became a runtime check

`enums.ts` is **not deleted and is no longer the enforcement point**; its own header says so
at the top, in those words. The arrays stay for two real jobs: they are what
`scripts/seed-taxonomy.ts` writes into the table, in their declared order, and they are the
historical record of the vocabulary the archive was authored with. The exported types are
kept, now derived from the arrays rather than from a `z.enum`.

Enforcement moved to **`unknownTermErrors()` in `taxonomy-service.ts`**, reached through
`modules/dashboard/lib/taxonomy-guard.ts`'s `checkTaxonomy` — a plain module, not an export
from a `'use server'` file, which would have published it as an endpoint. Every content write
action runs it after the schema parse and answers `{ ok: false, status: 422, body: fieldErrors }`
naming the offending field, so `RecordForm` binds it with no new branch. A compile-time enum
is the wrong check once terms are editable: a type added five minutes ago would be rejected
by code that shipped last week. **The rest of every write schema is exactly as strict** —
still `strictObject`, still `.min(1)`.

The check reads **all** terms, hidden ones included: hiding takes an option off the public
rails, it does not retract the value from records that carry it, and those must stay saveable.

### The rails read the table, and degrade in three steps

`getProjectFilters(locale)`, `getDesignWorkFilters(locale)` and `getMediaFilters(locale)` each
compose `getPublicTerms(subject)` with their own rows through `common/utils/taxonomy.ts`'s
`optionsForAxis`. The rule has three branches and all three matter:

| Term state                          | On the rail                                             |
| ----------------------------------- | ------------------------------------------------------- |
| declared, visible, some row uses it | offered, with its `label_en`/`label_fa`                 |
| declared but HIDDEN                 | not offered at all, whatever the rows say               |
| not declared, some row uses it      | **appended**, unlabelled, so its records stay reachable |

- **Presence still gates.** A term nothing uses is not offered — the prompt-2 decision above,
  unrepealed. `visible` is a VETO over that set, not a way to force an empty option onto a rail.
- **The middle row was a real bug**, caught end-to-end and not by reading. The first
  implementation filtered `visible` in the QUERY (`listVisibleBySubject`), which looks
  obviously right and means a caller cannot tell a just-hidden term from a value nobody
  declared — so the append branch put it straight back on the rail with its raw English
  value, and hiding demoted a label and changed nothing else. The flag has to travel with the
  row. `taxonomy-repository.ts` carries a comment where that function used to be.
- **Labels degrade term → message catalog → raw value**, the same three steps the i18n layer
  documents for `term()`. Verified: a project whose `status` was `Mothballed` rendered
  `Mothballed` on the Persian rail and its detail page — never `status.Mothballed`, never blank.
- **`year` is NOT a term** and stays derived from the rows. _(Still true after prompt 24 —
  but **REVERSED IN PROMPT 24** in one respect: year IS an axis now, a `filter_axes` row of
  kind `year`, with no terms; its options are still derived from the records, newest first.)_ It has no label to translate and
  no order to choose.

### The editor is on each subject's own page

`TaxonomyEditor`, exported from `@/modules/dashboard`, mounted three times with a different
`subject` on `/dashboard/projects`, `/dashboard/design` and `/dashboard/media`, above the
record list. **Not on a settings page**, and that placement is the feature: the count beside
each term is counted from the very rows in the table below it, so "can I delete this?" is
answerable without leaving the screen. One component rather than three copies, on the same
rule the rest of `index.ts` already lists.

Collapsed by default as a `<details>` — `FacetRail.tsx:64`'s pattern, inverted: that rail has
one group and nothing below it so it opens; this page's job is the LIST. Per term it shows the
English label, the Persian label in its own `dir`/`lang` the way `LocaleFieldPair` does, the
wire value, the use count, a visible toggle, edit, delete and — since prompt 11 — a drag
handle where the arrows were. It also
lists **undeclared values** the records carry, so an option appearing on a public rail that
the editor does not list is never a mystery.

### Deleting an in-use term is refused with a 409 and a count

There is no foreign key, so the database would accept the delete and silently orphan the
rows: they keep the value, the value keeps rendering, and the only symptom is an option gone
from a rail that nobody can explain. `deleteTaxonomyTermAction` answers
`{ ok: false, status: 409, body: { count } }` and the editor says so and points at the visible
toggle — the non-destructive way to take an option off the site. `DeleteRecordDialog` gained
one prop for it (`resolveRefusal`), which branches on the status and the named key, never on
message text.

### Every term write purges TWO tags

`taxonomy-terms` **and** the collection tag of the term's subject — `projects`, `design-works`
or `media` — because a public rail is one cached entry composed from both tables. Purging only
the first refreshes an inner read nobody renders and leaves the rail as stale as before;
purging only the second updates the grid while the rail above it still offers the retired
option. `taxonomySubjectTag()` in `cache-tags.ts` is the second half, spelled once.

The subject is read from the ROW the write returned, never from an argument, so a crafted POST
cannot purge — or fail to purge — the wrong collection.

Nesting does not help: `getPublicTerms` carries `taxonomy-terms` on its OWN cache entry, and
that tag is not lifted onto the entry of a function that calls it. Every composing read spells
both tags out.

### The seed, and the one thing prompt 7 left behind

**`scripts/seed.ts` and `npm run db:seed` did not exist when this prompt ran** — prompt 7
deleted them with `legacy/`, their only data source. `scripts/seed-taxonomy.ts` is a new
script under the restored `db:seed` name, and its header says plainly that it seeds
`taxonomy_terms` **and nothing else**. It has a data source that is still in the repository and
always will be: the arrays in `enums.ts` plus the Persian labels in `i18n/messages/fa.json`.
It is not a content seed reborn; a content seed would need its own name and its own source.

- **Idempotent by UPSERT on the identity triple, not by delete-then-insert.** The old content
  seed deleted first; here that would throw away every label an editor changed, every position
  they reordered and every flag they cleared. A term that exists is left alone. Verified: two
  runs leave 29 rows.
- **`sort_order` is the position in the `enums.ts` array.** That order is the legacy one, is
  deliberate and is not alphabetical, and the seed is the only chance to carry it across.
  Verified: `Residential … Industrial`, `Completed / Under Construction / Concept`.
- **One term has no Persian yet: the design status `In production`**, which the ported catalog
  never carried (the legacy Persian layer translated a design work's status redundantly and
  that value was deliberately dropped). The seed falls back to the English string, as the read
  path does. It is owed a native reader, and the editor is now where it gets entered.

### The two open decisions, resolved

- **A term's `value` is IMMUTABLE after creation.** Taken as recommended. It is not on the
  update form, and — more to the point — it is not in `taxonomyTermUpdateSubmissionSchema`, so
  a POST carrying one is REFUSED by `strictObject` rather than ignored. A rename would have to
  rewrite every content row holding the old string inside the same transaction, and a partial
  rename is data corruption behind a green toast: both halves keep rendering. The labels carry
  any change, which is what they are for.
- **A hidden term still filters for someone holding its URL. Kept working.** Taken as
  recommended, and it falls out of the design rather than needing a branch: `parseFacet` and
  `parseProjectFilters` never validated against the taxonomy (`facets.ts:14` — 404-ing a stale
  link is the wrong answer), so `?type=Retired` still matches its records and still renders
  them. Verified on all three subjects.

### The `kindFor` coupling — read this before renaming a project type

`kindFor(seed, types)` at `src/common/lib/art/draw.ts:943` chooses a project's generated
drawing by matching TYPE SUBSTRINGS, lowercased and joined: `/urban|complex|industrial/`,
`/villa/`, `/interior|renovation/`, `/hospitality|office|commercial/`. A type that matches
none of them falls through to the default weighting.

**Nothing throws, and a project's drawing CHANGES when its types change.** Adding a type named
`Warehouse` is harmless; renaming `Villa` to `Villas`, or giving a project a new type
alongside its existing ones, silently redraws every card and detail page for that project —
the archive redrawing itself, with no error and no failing test.

This is a coupling between an editable taxonomy and the art layer, and it is the one thing in
prompt 9 that a term edit can change outside the taxonomy. Two mitigations exist and neither
is a guard: the wire `value` is immutable, so a term can never be _renamed_ into or out of one
of those regexes — only a new value assigned to a project can move it — and
`modules/projects/components/__tests__/drawing-identity.test.ts` pins the card/detail identity
(confirmed still passing). If a type ever needs to map to a drawing deliberately, the place to
do it is `kindFor`, not the term.

## Image uploads (prompt 10)

The site shipped zero image files. Every plate on every card and every detail page was an
SVG generated at request time by `draw()`, seeded by the record's slug — which is why
`next.config.ts`'s `mediaRemotePatterns()` returned an empty array and said outright that
this was correct "until the day the dashboard grows an upload field". This is that day. A
practice's archive of 76 built projects with no photographs was the gap.

```
  src/common/config/server-env.ts            UPLOAD_DIR — absolute, required, NO default
  src/common/constants/uploads.ts            the limits + the accepted formats, both sides read them
  src/common/lib/images/sniff.ts             what a file IS, from its own bytes. PURE.
  src/common/services/upload-store.ts        the only module that touches UPLOAD_DIR
  src/app/api/uploads/route.ts               POST — authenticates itself, validates in four steps
  src/app/api/media/[...path]/route.ts       GET — resolves, then prefix-checks the RESULT
  src/common/schemas/image.ts                the shared read/write/locale contracts
  src/modules/dashboard/schemas/image.ts     the form shape + the alt-text rule
  src/modules/dashboard/components/ImageUploadField.tsx   THE uploader, mounted five places
  src/modules/dashboard/components/GalleryField.tsx       one list -> two index-aligned columns
  src/common/components/collection/CardPlate.tsx          photograph, or the drawing
  drizzle/0002_*.sql                         thirteen ADD COLUMNs, every one nullable
```

### Storage is local disk on a mounted volume, and `UPLOAD_DIR` has no default

Not object storage, not bytes in the database. Files are written under `UPLOAD_DIR` and
served by this app.

**`UPLOAD_DIR` is required, must be ABSOLUTE, and carries no default** — the rule
`server-env.ts`'s header already stated, applied. A default (`./uploads`, `/tmp/uploads`,
anything) turns a missing value into writes that land somewhere nobody looks: the dashboard
reports a saved image, the file sits on an ephemeral container layer, and it is gone at the
next deploy with no error at any point. A missing value must stop the boot with the key
named. It must be absolute for the same reason — a relative path resolves against the
process working directory, which is the repo root under `npm run dev`, `/app` in the
container, and something else again in a one-off migration container.

**A stored path is generated, never received**: `YYYY/MM/<16 random bytes as hex>.<sniffed
extension>`. The date partition keeps one directory legible; the random id means two people
uploading `photo.jpg` cannot collide; and the client's filename never touches the filesystem
at all, because a caller-controlled path component is a path traversal and sanitizing one
correctly for every encoding is a problem nobody needs to have. The extension comes from the
BYTE SNIFF, so a file claiming `.jpg` that is really a PNG is stored and served as a PNG.
The original filename is not stored anywhere: nothing renders it, the alt text is what
describes the image, and `IMG_4471 (client's copy).jpg` is a liability once echoed into a
page or a log.

### The proxy does not gate `api`, so each route handler authenticates itself

`src/proxy.ts`'s matcher excludes `api` deliberately (a 307 is a valid answer to a document
request and a corrupt one to a data request). **Nothing stands in front of either handler**,
so each one answers the question the interception layer cannot:

| Route                      | Auth                                                                               | Why                                                                                                                                                                                                                                |
| -------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/uploads`        | `readSession()` as its FIRST statement, 401 **before it reads a byte of the body** | It writes files to a disk. `project-actions.ts` makes this argument for Server Actions; it applies here with more force. An anonymous caller must not be able to make this process allocate, parse or store anything               |
| `GET /api/media/[...path]` | **None, deliberately**                                                             | It serves the photograph on a public project page; gating it would 401 every card on `/en/projects` for every visitor. Its authorization is over the FILE NAMESPACE instead, and that is total                                     |
| `POST /api/session`        | Password check + the login rate limiter, as `loginAction`                          | The bulk importer's sign-in (`scripts/bulk-import/`); sets the same signed cookie                                                                                                                                                  |
| `GET /api/taxonomy`        | `readSession()` first                                                              | Lets the importer resolve a spec sheet's "Type: Residential" against the live terms                                                                                                                                                |
| `GET /api/fact-labels`     | `readSession()` first                                                              | Prompt 21. `{ id, labelEn, labelFa }` for every fact label, so the importer can turn a sheet's "Lead Architect: …" into a fact row                                                                                                 |
| `GET/POST /api/projects`   | `readSession()` first, before the body is read                                     | The importer's create path. Same `projectSubmissionSchema` + `checkTaxonomy` as `createProjectAction`; 409 on an existing slug; purges with `revalidateTag(tag, { expire: 0 })` because `updateTag` throws outside a Server Action |

**`/api/uploads` validates in four steps, each refusing before the next costs anything:**

1. **The session.** Above.
2. **The byte size, WHILE STREAMING** — the body is pulled chunk by chunk against a running
   total and abandoned the moment it passes the cap. Buffering first and checking after is
   how a 2 GB body becomes a memory exhaustion; the 413 would be correct and would arrive
   after the damage. `Content-Length` is checked first as a courtesy, never as the
   enforcement — it is a claim.
3. **The real type, by sniffing the leading bytes.** `Content-Type` is caller-supplied and
   proves nothing: `mv notes.txt photo.jpg` is the whole attack and a browser labels the
   result `image/jpeg` from the extension alone.
4. **The declared pixel dimensions, against a cap.** A heavily-compressed image declaring
   60000 × 60000 is a few hundred kilobytes on the wire that asks `next/image` for ~14 GB of
   bitmap. The dimensions are read from the file's own header before anything is stored.

**The body is RAW BYTES, not multipart**, and that is forced by two things: `request.formData()`
buffers the whole body before yielding a field, so step 2 could not be a streaming check at
all; and the uploader posts with `XMLHttpRequest`, whose `upload.onprogress` is the only real
progress signal a browser exposes (`references/07-forms.md` §6 — a Server Action and `fetch`
have none, and the alternative to a real percentage is an indeterminate state, never a fake
bar).

**It answers in the `ActionResult` envelope** with the HTTP status matching, so the uploader
branches on `result.status` and a 422 carries a `fieldErrors` body keyed `image` — bound onto
the control exactly as `RecordForm` binds a Server Action's. Never a branch on message text.

**SVG is deliberately not an accepted format.** An SVG is a document, not a bitmap: it can
carry `<script>`, and served from this app's own origin — which is what `/api/media` does — it
executes with the session cookie in scope. The site already generates every SVG it needs from
pure code.

### The path-traversal defence: resolve FIRST, then check the prefix of the RESULT

`resolveStoredPath` in `upload-store.ts`, and the ORDER is the whole thing. It is
emphatically **not** a scan of the incoming path for `..`:

- A route handler receives its segments **already percent-decoded**, so `%2e%2e`,
  `%252e%252e`, `..%2f` and `..` are four different strings and one directory. A check that
  runs after a decoder can always be fed another encoding.
- `path.resolve` normalizes `..` for real, so `a/../../etc/passwd` becomes `/etc/passwd` and
  the prefix comparison simply fails. There is no list of tricks to keep up with, because the
  comparison is on the ANSWER rather than on the question.
- **`realpath` is the second half** and covers what resolution cannot: a symlink inside
  `UPLOAD_DIR` resolves lexically to a path that IS under the root, and only asking the
  filesystem where it really goes catches it. The root is realpath'd too.
- The trailing separator on the prefix is not cosmetic — without it `/data/uploads-evil`
  passes a `startsWith('/data/uploads')` test.
- **An extension allowlist is the second lock**: even a path resolving inside the root is
  served only if it ends in one of the five stored extensions, so a stray `.env`, `.sql`
  backup or `.part` file in the volume is not readable by anyone who guesses its name.
- **Every refusal is one 404** — escaped, missing, wrong extension, a directory. Telling a
  prober which of their attempts resolved to a real file outside the root is telling them the
  traversal worked.

`__tests__/upload-store.test.ts` covers all of it against real files, symlink included.

**The cache header is `immutable`, one year, and that is safe because the path is.** A stored
path carries 16 random bytes and is generated per upload, so replacing a picture produces a
NEW path and the bytes at a given URL can never change. That is also why the uploader
replaces a path rather than overwriting a file.

### The columns, and the one rule that is neither a column type nor a field type

| Table          | Columns                                                                      |
| -------------- | ---------------------------------------------------------------------------- |
| `projects`     | `cover_image`, `cover_alt_en`, `cover_alt_fa`, `gallery_en`, `gallery_fa`    |
| `design_works` | the same five                                                                |
| `media`        | `cover_image`, `cover_alt_en`, `cover_alt_fa` — **a cover only, no gallery** |
| `studio`       | `image` + `imageAlt` **inside the existing founders JSON**, not new columns  |

Every one is NULLABLE and every existing row got NULL, which is the correct value: those
records genuinely have no photograph. A gallery is a TEXT column holding a JSON string parsed
by a zod schema — never `mode: 'json'`, per `schema.ts:25`.

**ALT TEXT IS PER-LOCALE AND REQUIRED WHENEVER THERE IS AN IMAGE.** It is content — a
sentence a reader HEARS — so it takes an `_en`/`_fa` pair like every other translated field
and sits beside the uploader in `LocaleFieldPair`. The rule is cross-field ("required if"),
which SQLite cannot express, so it lives as a `superRefine` on BOTH the form schema (the
editor is told before they submit, on the field itself) and the submission schema (a
hand-written POST is refused). An uploader that can save a picture with no alt text is an
accessibility regression on a site that until now had no images to get wrong.

**~~And Persian alt text is the ONE translated field that does NOT fall back to English.~~
PROMPT 14 MADE IT THE RULE — nothing falls back now.** The argument below is unchanged and is
the argument that generalized; it is kept because its second half is what overturned the
fallback everywhere:

- Falling back is right for PROSE. A Persian page showing an untranslated English paragraph
  is imperfect but readable, and blocking publication on translation was the worse trade.
- Falling back is wrong for ALT TEXT. It is heard, not read: a Persian screen reader
  pronounces an English sentence with Persian phonetics and produces noise. There is no
  partial credit, and the copied sentence additionally HIDES the omission from anyone
  auditing the page, because the column is populated.

Not auto-filled from the filename either — a filename describes a camera's numbering scheme.

### ~~A record with no image keeps its generated drawing~~ ~~REVERSED IN PROMPT 14~~ HALF-RESTORED IN PROMPT 15

**A record with no image shows the shipped placeholder — a picture, but not ITS picture.**
The decision has now been taken both ways and the state it settled in is the middle one, so
the three positions are worth naming in order:

| Prompt | An empty image column renders | Derived from the record?                         |
| ------ | ----------------------------- | ------------------------------------------------ |
| 10     | a generated drawing           | YES — seeded from the slug, steered by its types |
| 14     | nothing                       | —                                                |
| 15     | `public/placeholder.webp`     | NO — one shipped file, the same on every card    |

The argument below is what prompt 10 made and prompt 15 accepted again. **Its prediction is
the reason for the reversal**: prompt 14 shipped, and the projects grid measured 77 cards, 2
photographs and 75 empty frames — precisely the "grey rectangles" failure the paragraph
warns about. What prompt 15 did NOT accept is the second half of the argument, that the
fallback should be ART: a drawing asserts the studio chose a picture for this building,
which is a claim the record does not make. One repeated bitmap says "not uploaded yet",
which is the truth, and it costs no generator call at all.

**THE ONE PLACE TO REVERSE IT AGAIN, in either direction, is unchanged**: `CardPlate`'s
`!image` branch plus `DetailPlates`' empty branch, both in `common/components/collection/`.
Everything else in prompt 15's image work — the studio band, the founders, the contact band
and site-plan, the related-project thumbnail — is a per-slot ternary in its own screen.

The preserved argument:

> `CardPlate` owns that choice for all three grids and `DetailPlates` owns it per slot. `null`
> is the NORMAL case, not a gap: 76 projects, 9 design works and 14 media entries have no
> photograph and most never will. **An empty image column must never render an empty box** — a
> grid where a third of the cards are grey rectangles reads as broken, and the generated art
> exists precisely so a page with no photography still looks finished.
>
> Per-SLOT rather than all-or-nothing on a detail page: a record with a cover and no gallery
> shows its photograph beside two drawings. **The seed arithmetic is untouched** — `drawingSet`
> is still called with the bare seed and the kinds still taken in order, so slot 0's drawing is
> still `kindFor(seed, types)` for every record without a cover.
>
> **A media entry with no cover of its own still seeds from the PROJECT**, so a press cutting
> carries the building's picture — the rule `legacy/js/ui/panel.js:263` established.

~~**THE ONE PLACE TO REVERSE IT BACK is `CardPlate`'s `!image` branch, plus `DetailPlates`'
early return.**~~ Still true, and stated above — `DetailPlates` no longer has an early
return, it has an empty branch rendering ONE plate.

What SURVIVES both reversals, unchanged: **a photograph with no alt text for the rendered
locale still counts as NO image** (`toLocaleImage` answers `null`). The write schemas make
that state unreachable through the application, so reaching it needs a row edited elsewhere —
and the honest answer is now an empty slot rather than a published image no screen reader can
describe.

### ~~`fill`, not intrinsic dimensions — and what that buys~~ REVERSED IN PROMPT 18 for projects, design and media

**Read "Pargar's margins, two-up cards and true aspect ratios (prompt 18)" first.** The cards,
the detail plates and the gallery band on those three sections no longer crop a photograph to
a fixed 4:3 box: a picture whose size is known renders with its own `width` / `height`, and
the size is read back from the FILE, in the cached content services, not stored. What stands
from this section: the reveal is still the frame's `clip-path`, `content-visibility` still
works (with a re-measured intrinsic size), and studio, contact and the index columns still
use `fill`. What is struck through below is the argument that no render needs an intrinsic
size.

~~`.card__frame` is a fixed 4:3 box with `overflow: hidden`, and the SVGs inside it are drawn
`preserveAspectRatio="xMidYMid slice"` — they COVER the frame and are cropped. `next/image`'s
`fill` plus `object-fit: cover` is the identical behaviour for a bitmap, so swapping a
drawing for a photograph moves nothing on the page. Intrinsic `width`/`height` would either
letterbox or distort inside that frame.~~

Three consequences worth stating:

- **`content-visibility: auto` and `contain-intrinsic-size` still do their job.** A `fill`
  image is absolutely positioned and contributes nothing to layout, so it cannot force one;
  the frame's size comes from its own `aspect-ratio` either way. `ProjectCard.tsx:13`'s claim
  — 76 cards costing about what the dozen on screen cost — is intact.
- **The reveal animation still plays, and cannot break.** `clip-path: inset(0 0 100% 0)` is on
  `.card__frame`, the PARENT, so whatever is inside is clipped by the same rule and wiped open
  by the same `.is-in` class `CardReveal` adds. The `@media (scripting: none)` unclip covers a
  photograph for free. AGENTS.md:529's warning is why the frame element was left untouched and
  only its child differs.
- **The endpoint reports intrinsic dimensions and nothing persists them.** ~~No render needs
  them, so a stored pair would be a second copy of a fact the file already carries and nothing
  reads.~~ Since prompt 18 renders on three sections DO need them, and they are still not
  persisted: `readStoredImageSize` reads them from the file inside the cached services
  (decision (i) of prompt 18). The uploader shows them beside the preview.

`sizes` is DERIVED from the real column widths, not guessed: ~~`.grid` is
`repeat(auto-fill, minmax(15rem, 1fr))`, dropping to `minmax(9rem, 1fr)` below 860px, and
`auto-fill` means a column can never reach twice its minimum — hence
`(max-width: 860px) 18rem, 30rem`.~~ (prompt 18 re-derived all three strings from the new
geometry; the arithmetic is in each component's header.) The detail plates and the founders' `.duo` are derived the
same way, each from its own rule.

The `img` rules live in `common/styles/route.css`, not `panel.css`: that file is a
byte-identical port and additions go beside it.

### The uploader is a `form/` tier field, and the keyboard path is the real control

`ImageUploadField`, exported from `@/modules/dashboard`, mounted five places — a cover on
projects, design works and media, every gallery row, and every founder's portrait.

- **Its value is owned by react-hook-form**, as a plain string (`''` = none). Required, not
  stylistic: `FormButton` gates on `isValid`, so an uploader holding its path in `useState`
  beside the form would leave the button disabled on a valid record with no error to point at.
  `references/07-forms.md` §6's rule — keep `File` out of form values, store the returned key —
  is what makes it work.
- **The picker is a real `<input type="file">`, `sr-only` and therefore FOCUSABLE**, never
  `display: none`, with a real `<label htmlFor>` styled as the button and wearing the focus
  ring through `peer-focus-visible:`. That input is the whole reason the control is usable
  without a pointer: a drop zone is a pointer-only affordance — there is no keyboard gesture
  for "drag" — so the drop handling is an ENHANCEMENT layered over a control that already
  worked. Prompt 11 answers the same question the other way for REORDERING and says why: there
  the drag is the only control, so it ships with a keyboard implementation of its own.
- **The preview shows what is STORED**, not only the local file: the object URL during the
  request, then `/api/media/<stored path>` fetched back the moment it lands. A preview that
  only ever showed the local file looks identical whether the bytes reached the disk, a full
  disk, or a volume that is not mounted — and the failure would surface weeks later as a
  broken image on the public site.
- **Failures render through `ResultRegion`** in the one normalized shape, branching on status.

**`GalleryField` edits ONE list and splits it into the two index-aligned columns on save.** It
deliberately does not mirror the storage: with two independent editors (the shape `StudioForm`
uses for the founders, which predates this) an editor could add a photograph to one language
and not the other, or reorder one and not the other, and item `i` would stop being the same
picture in both — with no symptom in the language most people check. One list makes the
alignment structural. Its reordering is LOCAL (`useFieldArray`'s `move`) rather than a write of
its own: a gallery's order is a field of the record being edited, so it is written by the same
save and reordering-then-cancelling changes nothing. **Prompt 11 made it a drag** — the same
`SortableList` the tables use, with `commit.to === 'form'`; the local-versus-posted distinction
is unchanged and is now a parameter of one component rather than a second control.

**A founder's portrait has one author.** `RepeatableGroupField` gained an `imageKey` prop, set
on the ENGLISH founders editor only; the save copies each path into the Persian array by
index. The alt text is a genuine column on both sides, because that is the half that is
per-locale.

### A bug this prompt found and fixed — the `studio.awards` failure, again

Adding `image` and `imageAlt` to `founderSchema` made **every founder fail to parse and the
founders section of `/en/studio` and `/fa/studio` disappear**, with no error, no empty state
and all four gate commands green.

The cause: `looseString` and `imagePath` accept `null` but not an ABSENT key, because
`.nullable()` is deliberately not `.nullish()` (`helpers.ts`). Every founder object in the
database was written before these keys existed, so on a stored row they are missing — and
`jsonArray` degrades an item-schema failure to `[]` ON PURPOSE, so one bad row cannot blank a
page.

This is the identical shape of the `studio.awards` bug prompt 5 found, and it is exactly what
that section's closing warning means: **the tolerance that keeps one bad row from blanking a
page is also what hides a schema that never matched.** It was caught in a browser, not by the
gate. The fix is `embeddedImagePath` / `embeddedImageAlt` in `common/schemas/image.ts`, which
normalize `undefined` before validation; `common/schemas/__tests__/image.test.ts` pins it.

**Any key added to a stored JSON object needs the same treatment or the same bug.**

### `NEXT_PUBLIC_MEDIA_URL` stays unset, and `mediaRemotePatterns()` still returns `[]`

Both still correct, but for a NEW reason — the old one has expired and `next.config.ts` now
says so. The old reason was "the site ships zero image files". The reason now: uploaded images
are served by THIS APP at `/api/media/<path>`, so they are same-origin URLs, and the image
optimizer needs no `remotePatterns` entry for its own origin — that list gates fetching from
ELSEWHERE, which is the open-image-proxy it exists to prevent. Verified: `next/image`
optimizes `/_next/image?url=%2Fapi%2Fmedia%2F…` with an empty allowlist.

**What would change it:** moving storage to another origin (object storage, a CDN, a separate
media host). Then `NEXT_PUBLIC_MEDIA_URL` is set to that origin and the function derives the
allowlist from it. It stays rather than being deleted as unreachable code — it fails closed
today and is correct the day it is needed.

### A second bug this prompt found: the standalone trace swallowed the whole project

`stat` and `createReadStream` in `upload-store.ts` are called with a path Turbopack's static
analysis cannot see through — it is resolved at runtime from `UPLOAD_DIR`, an absolute path
outside the project and unknowable at build time. Faced with that, the tracer gives up and
includes THE ENTIRE PROJECT in `output: 'standalone'`.

Measured, not assumed: the standalone output carried **292 source files, `src/` and `public/`
included**, which the container image in `Dockerfile` then ships. That is precisely what
standalone tracing exists to avoid. A `/* turbopackIgnore: true */` comment on each of the two
calls takes it back to 21.

This is an opt-out rather than a suppression, and the distinction matters because this file
bans suppressions: there is genuinely nothing for the tracer to find. Those files are not
build inputs, are not in the repository, and live on a volume that does not exist until the
container runs. **The build printed a clear warning about it and the four-command gate still
passed** — worth remembering that `npm run build` succeeding is not the same as reading what
it said.

### The volume, and what a redeploy without it costs

`compose.yaml` gains a named `uploads` volume mounted at `/data/uploads`, and sets
`UPLOAD_DIR` under `environment:` (which outranks `env_file:`, so a developer's machine-local
path in `.env.local` cannot leak into the container).

> **Without that volume, `docker compose down && up` destroys every uploaded file.** A
> container's writable layer is discarded when the container is replaced, which is what every
> redeploy does. The database keeps pointing at paths that no longer exist, the public pages
> fall back to their generated drawings, and nothing anywhere reports an error. Do not remove
> it as tidying.

**The mount point is created in the `Dockerfile`, owned by `appuser`, and that line is
load-bearing** — Docker seeds a NEW named volume from the image's directory, ownership
included. Verified both ways rather than assumed: with the `mkdir`/`chown`, a fresh volume
arrives owned by uid 1001 and the write succeeds; without it the volume is root-owned and the
same write fails `Permission denied`. That failure would appear in production only, on the
first upload, with nothing useful in `docker logs` (a production Next server logs no
per-request access log). A file written by one container was also confirmed readable by a
later one after the first was removed.

### The three open decisions, resolved

- **The endpoint stores the ORIGINAL only, no derivatives.** Taken as recommended. Next's
  optimizer already caches its own variants (`minimumCacheTTL`), and a second stored copy is a
  second thing to invalidate when a picture is replaced — with the added trap that a stored
  path is immutable, so a stale derivative would never be overwritten, only orphaned.
- **Orphans are reclaimed by a documented SWEEP, not a transactional upload.** Taken as
  recommended. A file is written when it is uploaded, before the record referencing it is
  saved, so closing the tab leaves a file nothing points at. The alternative is a two-phase
  commit between a filesystem and a database that cannot share a transaction — a real
  distributed-systems problem to solve for a studio's photograph. `listAllStoredPaths()` is the
  read half; the README carries the procedure (set difference against the six referencing
  columns, back up first, never delete a file younger than a day — one being uploaded right
  now is legitimately unreferenced). **An unbounded directory on a volume is an outage six
  months out**, which is why the sweep is documented rather than left implied.
- **A gallery's images carry their OWN alt text, not the record's.** Taken as recommended. A
  gallery of eight photographs described by one sentence is one sentence read eight times,
  which is worse than useless — it actively misdescribes seven of them.

## Drag-and-drop reordering (prompt 11)

Every ordered list in the dashboard is reordered by dragging now, with a keyboard path that is
equally complete, and the server still computes positions from the rows it holds. The pair of
arrow buttons is deleted.

```
  src/common/utils/reorder.ts                          planReorder — THE arithmetic, pure
  src/modules/dashboard/schemas/reorder.ts             { id, afterId } — one wire shape, four actions
  src/modules/dashboard/components/SortableList.tsx    THE control, mounted five places
  src/common/components/ds/Table.tsx                   `renderRows` — a pluggable row ELEMENT
```

### The dependency, and the ban it reverses

**`@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0, `@dnd-kit/utilities` 3.2.2.** The Bans
section below says "No new dependency for something `common/` or the design system already
does; check first, and say what you checked." This is what was checked, and it is a
**deliberate, requested reversal** rather than an oversight:

- What `common/` and the design system provide for this job is the arrow control, `RowReorder`,
  which this prompt deletes. Neither tier has a sortable list, a keyboard drag protocol, drag
  announcements or auto-scroll, and there is nothing to reuse from prompt 10's uploader — that
  drop zone is a file target, not a sortable list.
- The PLATFORM has no drag primitive that works from a keyboard at all. HTML5 drag-and-drop is
  pointer-only; the keyboard path has to be built either way, and building the pointer half by
  hand as well (measurement, collision detection, auto-scroll, the live region) is the library's
  entire content.
- **Compatibility was checked against the INSTALLED packages, not a changelog.** All three
  declare `react: >=16.8.0` (and `react-dom: >=16.8.0`), so React `19.2.8` needs no override and
  none was taken — `npm ls` resolves them deduped against the app's own React with no peer
  warning. The only `react-dom` API `@dnd-kit/core` imports is `createPortal` +
  `unstable_batchedUpdates`, and both are still exported by `react-dom` 19.2.8 (verified by
  requiring it). Its accessibility markup returns `null` until mounted, so it is SSR-safe under
  Next 16.3 / Cache Components; `npm run build` is clean.

**Pass `id` to every `DndContext`.** dnd-kit derives the draggable's `aria-describedby` from it,
and with no `id` it falls back to a MODULE-LEVEL counter (`useUniqueId` in
`@dnd-kit/utilities`) — which counts differently on a server that has rendered other requests
than in a browser that just started, i.e. a hydration mismatch on every server-rendered list.
Every mount here passes one (`project-order`, `design-work-order`, `media-order`,
`taxonomy-<subject>-<axis>`, `gallery-<field>`), and it doubles as what keeps five drag contexts
on one page apart.

### The wire shape: `{ id, afterId }`, not an index and not an ordering

_(Open decision, resolved as recommended.)_ `moveProjectAction` took `{ id, direction }` and a
drag from position 3 to position 17 has no direction, so the shape had to change. **The rule
AGENTS.md recorded for the arrows is unchanged and is the reason this shape and not another:**

- **The SERVER computes the positions.** The client says which record moved and which record it
  now FOLLOWS (`afterId`, `null` = first). Everything else — what number each row gets, which
  rows have to be rewritten — is worked out from the rows the database currently holds.
- **The client never posts an ordering.** Seventy-six ids assembled from a page loaded five
  minutes ago silently revert every change anyone else made in between, and carry seventy-six
  numbers to re-validate. `strictObject` refuses a payload carrying one, and a test asserts it.
- **A relative anchor beats an absolute index under a concurrent edit.** `{ id, toIndex: 17 }`
  means a different position the moment somebody deletes a row above the target in another tab,
  and lands the move one place off with nothing reporting it. An anchor names a RECORD, so it
  means the same thing whatever happened above it — and when the anchor itself is gone, that is
  **detectable**, which an index is not.
- **A stale request is a no-op, not a failure.** Unknown id, anchor since deleted, or a drop
  back where the row already was: `planReorder` answers `null`, the action answers
  `{ ok: true }` and purges nothing, and the client refreshes onto the truth — the same answer
  `moveProjectAction` has always given a no-op. Verified end to end: with a term deleted in a
  second session, the stale page's drop posted, was answered without a crash or an error
  message, and refreshed to the real list.

`planReorder` in `common/utils/reorder.ts` is the whole arithmetic, pure and unit-tested, and it
is now the ONLY copy of it — the four services had four near-identical loops. **It still
renumbers by index rather than swapping**, for the reason `moveProject` always gave: a swap is a
silent no-op the moment two rows share a `sortOrder`, and every taxonomy term starts at the
column default of 0, so ties are the normal state of a freshly seeded axis. Renumbering repairs
them as a side effect.

**Every renumbered row's instance tag is purged, not just the moved one's.** A drag from 3 to 17
rewrites fourteen rows in between and a cached read of any of them now describes a row that
changed. The services return `{ moved, changed }` for exactly that.

### The keyboard path shipped in the same commit as the drag

`RowReorder`'s header was right that a drag handle alone is an accessibility problem, and it
named the parallel keyboard implementation as the fix. That is `KeyboardSensor` +
`sortableKeyboardCoordinates`, and it is not a follow-up:

- The handle is a real focusable button. Tab to it, **space** picks the row up, **arrow keys**
  move it, **space** drops it, **escape** cancels. Verified in a browser: a project moved three
  positions and persisted through a reload with no pointer involved, and escape left the order
  untouched.
- `announcements` and `screenReaderInstructions` are written HERE, once, so five surfaces cannot
  drift. Every step lands in dnd-kit's live region: "Picked up X. It is at position 1 of 76…",
  "X would move to position 4 of 76.", "X dropped at position 4 of 76. Saving the new order.",
  "Reordering cancelled. X is back at position 1." The over-announcement is suppressed while the
  row is over ITSELF, which is the state a keyboard pick-up starts in — otherwise it reads the
  position back over the top of the instructions.
- **This was verified by reading the live region's text in a real browser at each step, NOT with
  a screen reader** — none was available in this environment. The wiring and the wording are
  confirmed; how a given screen reader voices them is not.
- **`PointerSensor` carries an activation constraint of 8px.** Without it the sensor claims the
  gesture on `pointerdown` and swallows the click on the row's Edit link and Delete button — the
  two most common actions on a row — and the table reads as broken. Verified: both still work.
- **The handle names the ROW** ("Reorder Qeytarieh 08 Residence"), the rule the arrows already
  followed. It reaches its row through a React context rather than props, which is what lets it
  sit exactly where the arrows sat — in the row's own actions cell — instead of forcing every
  table to grow a handle column.

### Optimistic, and honest

The row moves on drop, because a row that visibly snaps back for half a second before landing
reads as a bug. **The optimistic order applies exactly while the write is in flight** — that one
rule replaces a reconciliation step: `useTransition`'s `isPending` stays true until the action
has answered AND the `router.refresh()` behind it has re-rendered the list (the same property
`RowReorder` used it for), so the override is never dropped before the truth has arrived. The
instant it clears, the server's answer is the only thing on screen. On failure the row goes back
on its own and `ResultRegion` says why, branching on status and never on message text. Verified
by clearing the session cookie mid-page: 401, the row back in place, the sentence shown, and a
fresh session confirming nothing was written.

### Seventy-six rows

- **`autoScroll` is configured, not defaulted.** Verified: holding a drag against the bottom of
  the viewport scrolled the window from 0 to ~3100px, so a target that was off-screen when the
  drag started is reachable — the third objection the arrows recorded.
- **`canScroll` is the load-bearing option.** `ds/Table` wraps itself in an `overflow-x-auto`
  element, and CSS makes such a box scrollable on BOTH axes, so without a predicate the scroller
  aims at a container with no vertical overflow and the window never moves.
- **One drag context per list**, never per row.
- **Reordering stays DISABLED while a column sort is active**, with the reason SHOWN rather than
  left in a tooltip — the rule prompt 6 already applied to the arrows, carried forward for the
  same reason: "this row now follows that one" in `sort_order` is a position a title-sorted table
  does not display. Verified: all 76 handles disabled and the sentence visible.
- **The filtered view works because the anchor is relative.** The rows the drag sees are the rows
  ON SCREEN, so dropping between two visible rows posts the visible predecessor — and the row
  lands after that record in the full order, which is after everything visible above it and
  before everything visible below. An index could not express that. Verified on a 12-row filter.

### `ds/Table` grew a `renderRows` slot, and why it had to

A sortable row needs its `<tr>` to carry a drag ref and a transform, so the `<tr>` must be
rendered by a Client Component — while the CELLS stay server-rendered. `renderRows` hands the
caller every row already reduced to `{ row, key, className, cells }`; without it the only
alternative is a second copy of the cell markup outside the design system, which is how one
table ends up with a different padding from the rest. The empty state is deliberately not routed
through it: an empty list has no rows to render and no order to change.

**A dev-only artefact found while measuring, and fixed as far as it goes.** Handing 76 rows'
cells to a Client Component as an array of elements made React's Flight payload outline each
CELL separately, and `next dev` staged each streamed segment in a hidden `<table>` left behind in
the DOM — 371 of them on `/dashboard/projects`, about a fifth of the document. Wrapping each
row's cells in one fragment took it to 53. **The production build emits zero**, measured against
`next start` rather than assumed, so this is a `next dev` streaming artefact and not a shipped
defect — but the fragment is kept, because fewer outlined models is the right shape either way.

### Everywhere it applies

ONE component, `SortableList`, exported from `@/modules/dashboard` and mounted five times:
projects, design works, media, the taxonomy terms (one context per AXIS — the table holds every
axis of every subject, so a term dragged across an axis boundary would be moved against options
it never appears beside) and a record's image gallery. Five copies would be five places to fix
the announcement wording, the keyboard protocol or the activation constraint, and four of them
would be missed.

**The gallery is the one that commits differently, and that difference is a parameter rather than
a second component.** `commit.to === 'form'` calls `useFieldArray`'s `move` and posts NOTHING: a
gallery's order is a field of the record being edited, so it moves with the rest of the unsaved
values and is written by the same save — reordering and then cancelling leaves the stored order
alone. `commit.to === 'server'` posts `{ id, afterId }` and refreshes the router. Verified: three
gallery rows reordered from the keyboard alone, with no request made.

`RowReorder.tsx` and its barrel export are deleted, and `grep -rn "RowReorder" src/` returns
nothing — including the prose, which now names the arrow control rather than a symbol that no
longer exists, so that grep stays a real check. `GalleryField`'s local arrows are gone with it.

### The three open decisions, resolved

- **The wire shape is `{ id, afterId }` with `null` for first.** Taken as recommended, for the
  concurrent-edit reason above.
- **A drop writes IMMEDIATELY; there is no explicit save.** Taken as recommended. Every other
  write in this dashboard is immediate, and an explicit save here would be the only unsaved state
  in the tool — a person who reorders and navigates away would silently lose it. The gallery is
  not an exception to this: its order is part of a form that already has a save button.
- **A HANDLE, not a whole-row drag.** Taken as recommended. The row contains a link and two
  buttons, and a fully draggable row fights all three — the activation constraint alone would not
  save it, because a drag started anywhere in the row would still contend with text selection in
  the title cell.

### One incidental fix, stated rather than smuggled

The three dashboard action test files named their `revalidateTag` mock spy `revalidateTag`, which
made `grep -rn "revalidateTag([^,)]*)" src` match three passthrough definitions — the false
positive prompt 7's audit had to explain in prose. The spy is renamed `revalidateTagSpy`; the
mock still forwards the real name, the assertion still proves no action calls it, and that grep
now returns NOTHING, so a real hit would stand out instead of hiding among known noise.

## Touch chrome and the filter drawer (prompt 12)

Three things a phone or a tablet got wrong, fixed together because they are the same
mistake: chrome designed against a mouse and a wide viewport. The footer holds one thing
now, the filter rail collapses to a bar and a drawer below 900px, and the five columns
show their generated artwork without waiting for a hover that a finger never performs.

```
  src/common/components/collection/RailDrawer.tsx   THE new component. The one 'use client' leaf
  src/common/components/layout/SectionHint.tsx      DELETED
  src/common/styles/route.css                       every new rule in this prompt
  src/common/styles/i18n.css                        four rules DELETED (see below)
```

### The footer holds Tehran and the clock, centred

`Footbar` rendered three `.footbar__set` groups. Two are gone and nothing replaced either:

| Was there                        | Now                                                                                            |
| -------------------------------- | ---------------------------------------------------------------------------------------------- |
| `Est. 2007` + the project count  | **Deleted.** Nothing else in the app rendered either figure, so both are off the site entirely |
| `LanguageSwitch` + `SectionHint` | The switch **moved to the masthead** (below); `SectionHint` is **deleted outright**            |

- **`projectCount` went with them, and so did a database read.** `(site)/layout.tsx` called
  `listProjects(locale)` for the sole purpose of feeding that prop. Both the call and the
  `listProjects` import are gone; nothing else in that layout read the result.
- **`SectionHint` rendered the element with `id="hint"`, which `motion/shell.ts` writes
  into** at `:429` and `:488`, having looked it up at `:118` with `getElementById`. Both
  writes are already guarded by `if (hint)`, so deleting the element is a no-op there.
  **The guards stay** — they are what makes the absence safe, not dead code.
  `grep -rn "SectionHint" src/` returns nothing but the prose in `Footbar.tsx` explaining
  the deletion, so that grep is still a real check.
- **`ui.selectSection` and `ui.escToClose` are still in both catalogs.** `escToClose` is
  still written by `motion/shell.ts` into an element that is no longer there; `selectSection`
  now has no consumer at all. Neither was removed, because `catalog.test.ts` asserts the two
  catalogs carry the same key set and nothing asserts the reverse — an unused STRING costs
  nothing, while a removed one is a repo-wide edit if the hint ever comes back. The same
  reasoning keeps `ui.est`.
- **`.footbar` is centred from `route.css`**, not by editing `shell.css:264`'s
  `justify-content: space-between`. `.footbar__set--wide` at `shell.css:325` is now a dead
  selector and is deliberately left in the port.

### The language switch is the masthead's, at every width and every stage state

Not a preference — a consequence. `i18n.css` hid `.masthead .lang` by default and showed it
only under `.stage.is-open`, because the FOOTER carried the switch on the wide index. With
the footer emptied, that default would have left `/en` and `/fa` above 860px with **no
language switch anywhere in the document**. Four rules were deleted in the same commit:
`display: none` on `.masthead .lang`, the `.stage.is-open .masthead .lang` show, and both
halves of the 860px block (`.footbar .lang { display: none }` — an element that no longer
exists — and `.masthead .lang { display: inline-flex }`, now the default). What is left is
one declaration, `margin-inline-start: auto`, and no visibility rule at all.

`Masthead.tsx` already rendered it and did not change. Verified in a browser at 1440px and
375px, in both locales, on the index and on a section route: exactly one visible `.lang`,
in the masthead, every time.

**`i18n.css`'s "PORTED VERBATIM" header is qualified, and the file now says so itself.**
The language-switch block at the end was WRITTEN by prompt 8 (when the closer was deleted)
and cut down by prompt 12; it is marked `NOT PORTED` in place. Everything else in that file
is still byte-identical to `legacy/css/i18n.css` and still may not be touched.

### Below 900px the rail becomes a bar and a drawer

`route.css` stacked `.route__rail` above the grid at 900px and under, which on
`/en/projects` is a count plus four accordions — one open — before the first card. On a
375px phone that is the entire first screen.

**`RailDrawer` is the only component this prompt adds, and both rails use it.**
`FacetRail` (design, media) and `ProjectFilterRail` (projects) hand their existing contents
over as `children`; neither is forked, neither knows what a drawer is, and both stay Server
Components. Two copies of this would be two places to fix the focus return.

- **The width switch is CSS, not `matchMedia`.** Both shapes are rendered and a media query
  displays one. A JavaScript width branch renders the wrong shape on the server, which has
  no viewport, and swaps it after hydration — a visible flash on exactly the slow devices
  this change exists for. **The cost is that `children` appears twice in the DOM**;
  `display: none` keeps the unused copy out of the tab order and off the accessibility
  tree, and the duplication is a few dozen links (34 focusable elements on the projects
  rail, measured).
- **`inert` while closed, plus `visibility: hidden`** — the attribute takes the panel off
  the accessibility tree and out of the tab order (the pattern the shell already uses for
  collapsed columns at `motion/shell.ts:416`), and the visibility rule is what stops a
  closed panel painting over the grid. Opacity alone would do neither. Verified by tabbing
  25 stops through the closed page at 375px in both locales: focus never entered the panel.
- **ESCAPE IS BOUND IN THE CAPTURE PHASE, and that is load-bearing.** `SectionEscape`
  listens on `window` in the bubble phase and navigates out of the section. It is mounted
  in the site layout, so it registers BEFORE the drawer's listener, which only attaches on
  open — a bubble-phase listener in the drawer would run second, after the navigation had
  started. Capturing on `window` runs first and `stopPropagation()` keeps the event from
  ever reaching the bubble phase. Verified: the first Escape closes the drawer and stays on
  `/en/projects`; the second leaves the section for `/en`.
- **Following any filter link closes it.** One delegated `click` on the panel, `closest('a')`
  — a filter is a navigation, and a drawer left standing over the newly filtered grid hides
  the result of the tap that opened it. It covers the conditional "Clear all" for free.
- **`useId`, not a counter**, for `aria-controls`: a module-level counter advances
  differently on a server that has served other requests than in a browser that just
  started, which is a hydration mismatch on every page with a rail.
- **The active-filter state is a dot AND a description, never a colour alone.** The button
  carries `data-active` for the champagne, a 4px square marked `aria-hidden`, and
  `aria-describedby` pointing at the count beside it — so it announces as "Filter, 12
  Projects" rather than relying on a mark nobody hears.
- **No scroll lock.** `base.css:41` already gives `body { overflow: hidden }`; the shell
  never scrolls, `.route__main` does.
- **`role="group"`, not `role="dialog"`.** The drawer is a region of the page, not a modal:
  the masthead and the footer stay above it (`--z-panel` against `--z-head`) and reachable,
  and focus is moved in and returned but not TRAPPED. A `dialog` role without a focus trap
  promises something the component does not do.

### ~~The column artwork appears with no interaction~~ REVERSED IN PROMPT 15

**The rule below was deleted, and its premise was false.** `motion/shell.ts` binds
`pointerover` / `pointerout` and `focusin` / `focusout` on `#cols` UNCONDITIONALLY, with no
`(hover: hover)` guard, so a tap DOES fire `pointerover` and a touch device was never
missing the reveal. What the rule actually did was pin the artwork on permanently below
900px — a background image behind the five columns, and nothing left for an interaction to
reveal. See "Placeholder pictures, touch chrome and RTL cards (prompt 15)" for what was
measured on a real touch context. What follows is the reasoning as it was written:

`shell.css:137` rests `.col__art` at `opacity: 0` and raises it to `0.62` only under
`.col.is-hover` / `.col.is-focus`, both of which come from `pointerover` / `focusin`
handlers in `motion/shell.ts:498`. A touch device fires neither — the first thing a finger
does is tap, and a tap navigates — so the drawing behind each of the five columns was never
seen on a phone or a tablet at all.

One rule in `route.css`, under `@media (hover: none), (max-width: 900px)`, rests both the
art and the caption at their visible values. `(hover: none)` is the precise test and
`(max-width: 900px)` is the one the request named; both are there so a large tablet and a
small laptop window each get it. `0.62` is mirrored from `shell.css:146` rather than
tokenized, because tokenizing it would mean editing the port to read the token.

**Nothing overrides the open state.** `.stage.is-open .col.is-active .col__art` is three
classes to this rule's one, so the transition out of the index is untouched — verified with
a mouse at 1440px in both locales: art rests at 0 and reaches 0.62 on hover, exactly as
before. `.col:hover .col__art > svg` and the vignette were not touched at all.

### The five decisions

- **5.1 — every new rule goes in `route.css`; `shell.css` and `panel.css` are untouched.**
  Taken as recommended. Those two open with "PORTED VERBATIM — rules unchanged" and this
  file exists for geometry they cannot express; `route.css` is imported after both, so an
  override at equal specificity wins on order with no `!important`. The one exception is
  the DELETION in `i18n.css`, whose language-switch block was written by prompt 8 and is
  not part of the legacy port — recorded above.
- **5.2 — the bar is a row of `.route`, NOT sticky inside `.route__main`.** Taken the other
  way from the recommendation, and the reason is structural rather than stylistic:
  `RailDrawer` wraps the RAIL, which is already a sibling row of `.route`, so a bar
  sticky inside `.route__main` would have to be threaded through `ProjectsScreen`,
  `DesignScreen` and `MediaScreen` into a different subtree — three edits to screens this
  prompt otherwise leaves alone. It also needs no sticky at all: `.route` is a grid of
  fixed height and `.route__main` is the only thing in it that scrolls, so an ordinary
  first row IS a fixed bar, and nothing overlaps the grid. Measured at 899, 820 and 375 in
  both locales: the bar's bottom edge and the first card's top edge never overlap.
- **5.3 — the caption comes back below 860px.** Taken as recommended. With the drawing now
  visible the stacked column has a picture and a title and nothing saying what it is about,
  and a stacked row has room for one line at `--fs-xs`. `shell.css:320`'s `display: none`
  is overridden from `route.css`.
- **The drawer FADES rather than SLIDES, and that follows from the RTL rule.** A slide is
  `translateX`, which carries a physical sign; flipping it for Persian needs a
  `[dir="rtl"]` (or `:dir()`) override, which §6 of this prompt bans. Opacity plus a
  uniform `scale(0.98)` has no wrong direction. The panel's POSITION is fully logical —
  `inset-inline-start` — so it opens from the left in English and the right in Persian with
  no direction rule anywhere. Verified flush against the correct edge at 899, 820 and 375
  in both locales.
- **`children` is rendered twice rather than moved by CSS.** The alternative — one copy that
  the media query repositions — cannot carry `inert` correctly, because `inert` would then
  have to be applied on the narrow viewport only, which is the `matchMedia` branch this
  design exists to avoid.

### The copy that changed

Per the content-fidelity policy, every one of these is recorded rather than made quietly.

| Key / string       | Change                                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------------------------- |
| `Est. 2007`        | **Removed from the site.** `ui.est` stays in both catalogs, unused                                             |
| The project count  | **Removed from the site.** `ui.projectsCount` is still the rails' noun                                         |
| `Select a section` | **Removed from the site** with `SectionHint`. `ui.selectSection` unused                                        |
| `Esc to close`     | **Removed from the site**; `ui.escToClose` is still written by the shell into an element that no longer exists |
| `ui.filter`        | **NEW** — `Filter` / `فیلتر`                                                                                   |
| `ui.close`         | **NEW, and a restoration**: prompt 8 removed this exact key when it deleted the closer. `Close` / `بستن`       |

The Persian is authored, not ported — the legacy site had no filter drawer. `فیلتر` is the
spelling the catalog already uses in `filter.noMatch`, so the two agree; `بستن` is what
`ui.escToClose` already says. Both are owed the same native reader the `form.*` keys are.

### Studio's rail is NOT `route--solo`, contrary to the assumption this prompt was written on

The prompt assumed studio and contact both had `display: none` on their rail already. That
is true of **contact** (`route--solo`, `route.css:32`) and false of **studio**, which
renders a plain `.route` with a `.route__rail` of anchors — `StudioScreen.tsx:71`. Checking
it changed nothing about the work, because the new bar and drawer are scoped to
`.route__rail--drawer` and the classes `RailDrawer` renders, none of which the studio rail
carries. Verified at 375px and 1440px: studio's anchor rail behaves exactly as it did.

### Outstanding — owed, not fixed here

**The two rail SKELETONS still draw the wide shape below 900px.**
`GridSkeleton.tsx:26` and `ProjectsScreenSkeleton.tsx:24` render `.route__rail` with four
tall placeholder bars, and the real screen now answers with a one-line bar — so a narrow
viewport gets a layout jump when the content lands, which is exactly what a shape-accurate
skeleton exists to prevent (`references/10-routing-and-app-shell.md`, the `loading.tsx`
invariant). Both files were out of this prompt's scope and neither blocked it. The fix is a
media query on the skeleton's rail, or the skeleton rendering the bar's box below 900px.

## Index cards and the return bug (prompt 13)

Three things: the five columns stopped responding after a round trip to a section and back,
only the title text was clickable, and the words on those columns were not editable by
anybody. The first is a state-cleanup fix in the shell, the second is one CSS rule, and the
third is a new table and a new dashboard area.

```
  src/common/lib/motion/shell.ts                  destroy() reverses what runOpen wrote
  src/common/lib/motion/__tests__/shell.test.ts   THE new test — 8 cases pinning that
  src/common/components/layout/Stage.tsx          who owns `is-open`, written down
  src/common/styles/route.css                     the stretched link + the column photo rules
  src/common/services/schema.ts                   index_cards
  drizzle/0003_bitter_black_bolt.sql              the table + its five rows
  src/common/schemas/index-card.ts                read / locale / write contracts
  src/common/services/index-card-repository.ts    the parse, and the UPSERT
  src/common/services/index-card-service.ts       'use cache' + the degradation
  src/modules/dashboard/{schemas,actions,components}/index-card*   the editor
  src/app/(dashboard)/dashboard/(shell)/index-cards/               two routes
```

### 4.1 — the diagnosis: React never unmounts the columns

**Reproduction, from a fresh document:** load `/en`, click the PROJECTS column, wait for the
transition, click the KAVAN wordmark. `/en` renders and four of the five columns are dead —
no hover, no artwork under the pointer, no click. A reload fixes it until the next trip.

What the DOM said in the broken state, measured over CDP before anything was changed:

| Checked                     | Found                                               |
| --------------------------- | --------------------------------------------------- |
| `#stage`'s class list       | `"stage"` — **correct**, `is-open` had been removed |
| any `.col` with `is-active` | yes — `projects`                                    |
| any `.col` with `inert`     | yes — `design`, `media`, `studio`, `contact`        |
| a console error from `:349` | none; the console was clean                         |
| a second `#cols` or shell   | no. One `#stage`, one `#cols`, one `#wipe`          |

**The cause is candidate (c), with its premise corrected.** `destroy()` released listeners
and the observer and reversed none of the state `runOpen` wrote. The prompt's (c) assumed
the surviving writes were only the ones on layout-owned elements, "which survive the
navigation the columns do not". The columns do not go anywhere either:

> **The App Router keeps a visited segment MOUNTED AND HIDDEN, not unmounted.** On
> `/en/projects` the stage still contains `NAV.cols#cols`, carrying the inline attribute
> `style="display: none !important;"` — React's Activity hide. A hard load of the same URL
> has no `#cols` at all. An expando stamped on the five `.col` elements before the
> navigation is still on them afterwards: they are the same nodes throughout.

So `inert` (`shell.ts:415`) and `is-active` (`:411`) came back with them, and an `inert`
element receives no pointer event, no hover and no focus. The one column that still worked
in every run was the one that had been opened — the only one never marked `inert`.

**This is not a router bug, and the §5 stop-condition does not apply.** Preserving the
outgoing segment is what makes Back instant, and it is not specific to the shell: navigating
`/en/projects` → a project detail page, a plain `next/link` with no shell involved, leaves
two `.route#main` elements in `#stage` the same way. Effects _do_ tear down and re-run
(window `keydown` add/remove counts stay balanced across a round trip), so `destroy()` runs
and `createShell` runs again — over the same, still-dirty, DOM.

The other three candidates, for the record: **(a)** is a real hazard but not this failure —
`Stage`'s className prop genuinely changed, so React rewrote it. **(b)** is reachable but
was not the mechanism: an `inert` column dispatches no click at all. **(d)** is not the
case — the rebuilt shell binds to the right elements; they were simply dirty.

### The three properties, and how each is now guaranteed

- **ONE owner per class.** `Stage` owns the durable `is-open` and renders it from the
  pathname; `shell.ts` may only ANTICIPATE it inside the FLIP's layout mutation, for the
  navigation its own `onChange` is about to cause. `destroy()` therefore deliberately does
  **not** remove it, and a test asserts that it does not. Taken this way round rather than
  the literal "if it stays imperative, `Stage` must not render it", because both halves are
  forced: the FLIP cannot work without the class flipping a second before the route commits,
  and the class cannot leave the server HTML without every deep link to a section route
  painting the index layout for a frame. Removing it in cleanup is what would break it —
  React does not rewrite a `className` prop that has not changed, so the section route would
  lose its chrome with nothing able to put it back. The rule is stated in `Stage.tsx`'s
  header and in `resetColumnState`'s.
- **`destroy()` leaves the document as a fresh load would.** `resetColumnState()` removes
  `is-active`, `is-hover`, `is-focus` and `inert` from every column, clears the inline
  `background` `setRule` painted on the rules, clears the wipe's parked inline transform and
  opacity, cancels the `fill: 'forwards'` mark animations this shell started on the masthead
  and clears the inline opacity it set on the active dot, and resets `openId`. Five of the
  eight cases in `shell.test.ts` are that list.
- **A click either navigates or does not `preventDefault`.** The handler now looks the id up
  in `byId` BEFORE preventing anything, so a `[data-open]` this shell cannot open is left to
  its own anchor. And `runOpen` records the navigation it owes in `pendingNav`; if anything
  throws before `onChange` fires, `pump`'s catch honours it rather than leaving a prevented
  click that goes nowhere.

Verified in a browser: five wordmark round trips per locale, one per section, checking after
each that no column is `inert`, none is `is-active`, `#stage` is clean and every _other_
column is hoverable again — 100 assertions, all passing. Then the browser's Back button,
section-to-section-to-index, and opening a column with Enter from the keyboard. Console
clean throughout.

### 4.2 — the whole column is the link, and the anchor did not move

`.col__hit::after` is a stretched link covering its column. The anchor stays exactly where
it is inside the `<h2>`, so all four things that address `.col__hit` by name keep working
untouched: the per-glyph FLIP reads `.col__title .ch`, `setTitles` rewrites `.col__hit`, the
click delegation matches `[data-open]`, and the cursor's magnet selector lists `.col__hit`.
The accessible name, the tab order and the focus ring are the anchor's own and are
unchanged, and with scripting off the whole column still navigates, because the overlay IS
the anchor.

**The prompt's spelling for it does not work, and the reason is worth keeping.** `position:
absolute; inset: 0` resolves against the nearest POSITIONED ancestor, and that is
`.col__title` (`shell.css:166`), not `.col` — so `inset: 0` reproduces the title's own box.
Every one of `.col`'s children is absolutely positioned, so no descendant pseudo-element
resolves against the column at all. Two workarounds were rejected with measurements:

- **Over-covering with big negative insets** makes column 5's overlay claim every click in
  the row, because the columns are siblings with no clipping between them.
- **Clipping `.col`** to contain that would cut real copy: the captions genuinely overflow
  their columns between about 860px and 1000px — a 190px caption in a 164px column at 900px,
  measured — and `overflow: hidden` there is a visible regression.

So the box is SIZED from the column with container units instead: `.col` is
`container-type: size`, the overlay is `100cqw × 100cqh`, and the offset back to the
column's edges is `calc(50% - 50cq*)` — the percentage half is half the title (the
containing block), the container half is half the column, and the title is centred in the
column, so the difference is exactly the gap. `container-type: size` applies size, layout
and style containment but **not paint**, so nothing is clipped, and `.col`'s own size never
came from its contents anyway. It is written with logical properties and needs no
`[dir="rtl"]` rule.

**No z-index, deliberately.** The overlay inherits `.col__title`'s stacking context
(`--z-title`), which already sits above `.col__art` (`--z-art`) and below `.col__caption` —
a later sibling at the same level. The band the prompt asked for comes from the cascade, so
this adds no z-index literal and no new token. Two consequences, both verified with
`elementFromPoint` and both deliberate:

- The **caption** paints over the overlay and stays selectable, which is the prompt's own
  check that the layer is right. It is therefore not itself a link target — the standard
  trade of a stretched link. Making it one (`pointer-events: none`) would make selecting it
  impossible, which is the failure being avoided.
- The **numeral** is under the overlay, so a tap on `01` opens the section. It is
  transparent, so the numeral looks no different. The prompt asked for both "the numeral
  paints over it" and "a click on the numeral opens that section"; those conflict, and this
  takes the second.

While a section is opening, `.col__title` moves to the column's top-left and stops being
centred, so the arithmetic stops describing the column. `.stage.is-open .col__hit::after`
is `display: none` rather than left somewhere slightly wrong.

Verified: a click on the artwork, the numeral, the title and the far bottom corner of four
different columns opens the right section, at 1440px and 375px, in both locales — sixteen
navigations. Five tab stops, all `tabIndex 0`, names unchanged (`Projects`… `Contact`), the
focus ring still on the title's own box. `hoverIn` was never at risk: it delegates from
`colsWrap` via `closest('.col')` and already fired from anywhere in the column.

### 4.3 — `index_cards`, and the bounded reversal of a recorded decision

> **Prompt 42: the front page no longer RENDERS the card's picture** (nor a banner or a drawing);
> a column shows its own slice of the backdrop. The words, the table and the editor are unchanged.
> See "The card reveal: the background's own slice with a glass sweep (prompt 42)", 42.5.

`src/common/constants/site.ts` says the wordmark and the five section ids are chrome and are
not editable, because a dashboard save could otherwise delete a route. **That reasoning is
correct, stands, and is the reason the reversal is bounded exactly where it is:**

| Editable, in `index_cards`             | NOT editable, still constants in `site.ts` |
| -------------------------------------- | ------------------------------------------ |
| `title_en` / `title_fa`                | `id` — `.col[data-id]`, the shell's lookup |
| `caption_en` / `caption_fa`            | `path` — the route tree                    |
| `cover_image` + `cover_alt_en` / `_fa` | `art` and `seed` — the generated drawing   |

Nothing on the left is referenced by anything but a renderer, so the worst a bad save can do
is show the wrong words on the front page. `section_id` is the PRIMARY KEY and is one of the
five NAV ids, so the table cannot grow a sixth meaningful row and deleting one deletes
content, never a route.

**`labelKey` and `captionKey` stay, and are the FALLBACK now rather than dead copy.** The
five `nav.*` and `cap.*` entries in `en.json` and `fa.json` are unchanged and must not be
deleted — removing them breaks the degradation below. No public copy changed in this prompt.

**It degrades, it does not throw.** `listIndexCards(locale)` walks NAV rather than the
table, so it always returns exactly five cards in column order: a section with no row gets
`emptyIndexCard`, a row for an id NAV does not list is ignored, and an empty column stays
empty and is filled in by `ColumnShell` from `nav.<id>` / `cap.<id>`. That is the same shape
as prompt 9's rails — the table is the canon, and the message catalog is the floor nothing
falls through — and it is what let this ship before the editor was ever opened. The five
rows the migration seeds are a convenience for the editor, never a requirement.

**The migration seeds its own rows.** `drizzle/0003_*.sql` is the generated `CREATE TABLE`
with five hand-written `INSERT OR IGNORE`s appended. There is no seed script, because
`section_id` comes from a constant rather than from content anybody authored — there is
nothing for a script to read and no second source to drift against.

**The repository UPSERTS where the other singletons UPDATE.** `updateStudioAction` answers
404 when its row is missing, correctly: a studio row is content nobody could reconstruct. A
missing index card is not — the column has been rendering from the catalog all along — so a
save writes the row, and an editor on a database migrated before the table existed never
meets a refusal they cannot act on. There is no create and no delete.

**The render.** `(site)/page.tsx` reads the service and passes `cards` into `ColumnShell` as
a prop; the component does not import the service, because `app/` is composition and the
page already owns the locale. The photograph goes INSIDE `.col__art` — `position: absolute;
inset: 0; overflow: hidden` — so `shell.css`'s vignette and hover scale apply over it
unchanged, with two rules in `route.css` mirroring `.col__art > svg`'s resting `scale(1.06)`
and its relaxation under the pointer. `data-art` and `data-seed` stay on the host in BOTH
branches, photographed included, because they are `ensureArt`'s fallback contract and
dropping them makes that path unreachable. `sizes` is `(max-width: 860px) 100vw, 20vw`,
derived from `.col { flex: 1 1 20% }` and the 860px stack rather than guessed.

**The dashboard.** `/dashboard/index-cards` lists the five and marks which are still showing
the site's own wording; `/dashboard/index-cards/[section]` edits one. The route refuses a
segment that is not a NAV id with `notFound()`, and `indexCardSubmissionSchema` refuses it
again — `isNavSectionId` is the single place that question is answered, because an action is
a public endpoint that never passes through a route. `IndexCardForm` is `RecordForm` +
`LocaleFieldPair` + `ImageUploadField`, exactly as `ProjectForm` is, and the alt rule is
`requireAltWithImage` IMPORTED from `schemas/image.ts` on both the form and the submission
side, not restated.

**The Persian half does NOT fall back to English here, and it is the only editor where that
is right.** `withPersianFallback` exists because a blank Persian page is worse than an
untranslated one. There is no blank to avoid on these five: an empty Persian title renders
`nav.<id>`, which is real authored Persian. Copying the English word in would replace good
Persian with English _and_ populate the column, so nothing afterwards could tell the
translation was never done. The alt text is not copied either, for the reason `image.ts`
already gives — that one is about being heard, and applies everywhere.

### The decisions

- **5.1 — a column with no picture KEEPS its drawing.** Taken as recommended, and
  deliberately the opposite of what prompt 14 does for records: these five are chrome rather
  than records, the seed is a constant rather than a slug, and five empty frames is an empty
  front page. It is one branch in `ColumnShell` if that is ever reversed. **Prompt 14 shipped
  and left this exactly as it is** — it is now one of the two places the art layer still
  draws, the other being the studio's portraits.
- **5.2 — the new area is FIRST, above Projects.** Taken as recommended. The navigation
  reads top to bottom as "what is this site made of", and the answer starts with the page
  every visitor sees before any of the others.
- **5.3 — title required, caption optional, both falling back to the catalog.** Taken as
  recommended. The requirement is about the editor, not the renderer — the front page cannot
  break either way. **The cost, stated rather than left to be discovered: a title cannot be
  cleared back to the catalog once it is saved**, so the `nav.<id>` fallback is reachable
  only for a card nobody has edited. Dropping `.min(1)` from `requiredTitle` is the whole
  reversal. Prompt 14's change to what "required" means for the Persian half is likewise one
  line — `persianField` in `schemas/index-card-form.ts`, named for exactly that.
- **No copy on the public site changed.** The five nav labels and captions stay byte-identical
  in both catalogs, because they are the fallback now.

### Verified in a browser, and what could not be

Signed in, edited one card's title and caption in both languages, and confirmed `/en` and
`/fa` showed the new text with no rebuild; uploaded a picture and confirmed it renders in
that column with the vignette over it and the `scale(1.06)` intact, at 1440px and 375px in
both locales, with the other four still drawing; cleared it and confirmed the column returns
to its drawing. An unknown section id answers a real 404.

**Two things could not be verified as the prompt described them, both pre-existing:**

- **"the refusal lands on the Persian field rather than at the top of the form" — half.** It
  does once that field has been touched: `aria-invalid="true"` with the sentence from
  `requireAltWithImage` under it. But in the state right after an upload, `FormButton` gates
  on `isValid` and disables Save while `mode: 'onChange'` has only surfaced an error for the
  field that changed — so the editor sees a **disabled Save with no message**. The server
  side is correct and is pinned by a unit test (422 with `body.coverAltFa`); it is simply
  unreachable through the form. **Reproduced identically on `ProjectForm`, so this is
  pre-existing `RecordForm`/`FormButton` behaviour shared by all five prompt-10 editors**,
  not something this prompt introduced, and `RecordForm` is shared by the areas this prompt
  puts out of scope. Owed, not fixed here: surface the whole error set on the fields when the
  submit is gated, or explain the gate beside the button.
- **A duplicate-key React warning on `/en/contact` and `/fa/contact`.**
  `ContactScreen.tsx:126` keys the socials list on `social.handle`, and the seeded row has
  `@kavanstudio` twice (Instagram, Telegram) and `kavan-studio` twice (LinkedIn, Divisare).
  Pre-existing, untouched by this branch, and out of scope — noted because it is the only
  console output on the public site.

## Galleries and required fields (prompt 14)

Five things: the dashboard rail stays in view, three more tables got galleries, a gallery
longer than two stopped being truncated, the generated drawing behind a missing photograph is
gone, and a required field is required in both languages. **Two of those reverse decisions
this file defended at length; both are amended in place above rather than only recorded here,
so the file does not argue with itself.**

```
  src/modules/dashboard/components/DashboardShell.tsx   the sticky rail — a class list, nothing more
  src/common/services/schema.ts                          9 new columns on media / studio / contact
  drizzle/0004_spotty_nightmare.sql                      nine nullable ADD COLUMNs
  src/common/components/collection/GalleryBand.tsx       THE new component — the truncation lifted
  src/common/components/collection/CardPlate.tsx         the `!image` branch — reversal #1 lives here
  src/common/components/collection/DetailPlates.tsx      no seeds, no captions, no drawings
  src/common/components/collection/__tests__/plates.test.tsx   replaces drawing-identity.test.ts
  src/modules/dashboard/schemas/image.ts                 requireGalleryAlt + requireTranslatedList
  src/modules/dashboard/schemas/shared.ts                fallbackText/fallbackList DELETED; requiredText
  src/common/styles/route.css                            the band's geometry + the head's own height
```

### 4.1 — the rail sticks at `md`, and nothing else moved

`DashboardShell`'s nav gained `md:sticky md:top-0 md:h-screen md:overflow-y-auto`. On a
76-row projects table the navigation used to scroll away with the content, so reaching
another area meant scrolling back to the top first.

**Sticky rather than fixed**, as specified, and the reason is worth keeping: `fixed` takes
the element out of flow, so the content column would need a matching inset — a second number
to keep in sync with `md:w-64` forever. Sticky stays in flow, so the content column's width
is still computed from the rail's.

`md:h-screen` and `md:overflow-y-auto` are not decoration. Without a height the sticky box is
only as tall as its content and `top-0` has nothing to pin; without its own scroller a
navigation longer than the viewport would have entries no one could reach.

**Below `md` nothing sticks** — every utility is breakpoint-prefixed, so the narrow layout is
byte-identical. Verified in a browser: at 1440px `position: sticky`, height 900px, and the
nav's `getBoundingClientRect().top` is 0 both before and after scrolling 2000px down a
5414px document. At 375px `position: static`, and the same measurement reads -2000.

`DashboardShell` is and stays a Server Component.

### 4.2 — `media`, `studio` and `contact` got galleries; `contact` got pictures at all

| Table     | Added                                                                             |
| --------- | --------------------------------------------------------------------------------- |
| `media`   | `gallery_en` / `gallery_fa` — reversing "a media entry carries one image at most" |
| `studio`  | `gallery_en` / `gallery_fa` — the PAGE's gallery, not a founder's portrait        |
| `contact` | `cover_image` + `cover_alt_en` / `_fa`, AND `gallery_en` / `gallery_fa`           |

Six of the seven content tables now carry the same image shape. The exception is
`index_cards`, which takes a cover and no gallery because a column of the front page shows
exactly one picture.

Each follows the path `projects` already walked, copied rather than invented: `galleryColumn`
on the row schema, `toLocaleGallery` in the locale mapper, `z.array(galleryItemWriteSchema)`
on the create schema, `galleryField` + `toGalleryColumns` / `toGalleryFormItems` in the form
and submission schemas, and a `GalleryField` in each form. **No new cache tag** — a gallery is
a column of an existing record, so the actions purge exactly what they already purged.

**THE BAN AT THE FOOT OF THIS FILE WAS THE FIRST THING CHECKED, NOT THE LAST.** Every row in
all three tables predates these columns and `ALTER TABLE ... ADD COLUMN` leaves NULL, so the
first read hands each schema a NULL where a JSON string is declared — and `jsonArray` degrades
what it cannot read to `[]`, which is precisely how a section of a page disappears with all
four gate commands green. `galleryColumn` was already built to tolerate it
(`common/schemas/image.ts`), and that tolerance is now pinned PER TABLE, by name, in
`common/schemas/__tests__/image.test.ts` — a column declared with the wrong leaf is a
per-table mistake, so an abstract test of `galleryColumn` would not catch it. The same block
also asserts each column reads a real stored gallery back, because tolerating NULL is
worthless if the column cannot do its job.

**Studio and contact take ONE gallery each, at the page level**, as the prompt assumed.
Per-founder portraits stay inside the founders JSON where prompt 10 put them: a portrait
belongs to a person, this belongs to the page.

**`MediaScreen` stopped reading the project archive**, and that is a consequence rather than a
tidy-up. It read all 76 projects to render 14 cards, purely to seed each card's drawing from
the related building's types (`legacy/js/ui/panel.js:264`). With the drawings gone nothing
needs the seed, so `media/page.tsx` makes one cached call instead of two and `MediaCard` lost
its `projectTypes` prop. **The RULE that rail served is genuinely lost, not relocated**: an
entry with no cover of its own no longer borrows the building's picture, because there is no
picture to borrow. An editor who wants the building on a cutting uploads it.

### 4.3 — the generated drawing behind a missing photograph is gone

**This reverses a decision this file defended at length, and the consequence is exactly the
one that decision predicted.** `CardPlate`'s header argued that "a grid where a third of the
cards are grey rectangles reads as broken"; it is right, and it is what the site looks like
until photographs are uploaded. Stated plainly, as owed:

> **Until photographs are uploaded, the projects, design and media grids and detail pages
> are largely empty of imagery.** 76 projects, 9 design works and 14 media entries have none
> today. Measured after this shipped: 77 project cards, 2 photographs, 75 empty frames.

**The one place to reverse it back** is `CardPlate`'s `!image` branch plus `DetailPlates`'
early return — two branches, both in `common/components/collection/`.

What each slot does now:

| Slot                                | Was                                     | Is                          |
| ----------------------------------- | --------------------------------------- | --------------------------- |
| `CardPlate` (three grids)           | drawing seeded from the slug            | empty `.card__frame`        |
| `DetailPlates` (three detail heads) | three drawings, per slot                | as many plates as pictures  |
| `MediaDetail`'s related thumbnail   | drawing seeded from the project's slug  | the project's own cover     |
| `StudioScreen`'s hero band          | `elevation` at `kavan-studio-house`     | the studio gallery's first  |
| `ContactScreen`'s hero band         | `elevation` at `kavan-dezashib-street`  | the contact record's cover  |
| `ContactScreen`'s site plan         | `court` at `kavan-dezashib-site`, + pin | the contact gallery's first |

**The three constant-seeded band drawings are gone with it**, as are their fixed seeds. Those
three depicted no particular building — that was the point of a fixed seed, and prompt 5's
reasoning that seeding from the address would "silently redraw the plan the first time an
editor fixes a typo" was correct for exactly as long as the alternative was another generated
picture. **The site plan's PIN went with the drawing**: a pin marks a point on a plan, and
over a photograph it would assert the studio is at the centre of whatever was photographed,
which nothing in the record says. The coordinates stay — they were always the caption, and
they are the fact the pin stood for. There is still no embedded map, and that half of prompt
5's decision is untouched.

**`src/common/lib/art/` is NOT deleted** and is not even edited. It is pure, tested, and still
called in two places, both deliberate: the five index columns (prompt 13's 5.1, chrome rather
than records) and the studio's portraits.

**THE STUDIO'S PORTRAITS ARE A DELIBERATE EXEMPTION, and it is bounded here.** `studio.team`
is twenty-two NAMES — a `string[]` column with nowhere to put a photograph — so removing
`portrait()` there would leave twenty-two permanently empty boxes no editor could ever fill.
That is not "an absent picture", it is a broken section. The two founders keep theirs for
consistency with the twenty-two beside them, and a founder who has a real portrait already
shows it. Section 4.3's own list did not name these, and this states why they were left.

**`.detail__plate` HAS NO HEIGHT OF ITS OWN, AND NEVER DID** — the second half of this change,
and the one that nearly shipped broken. That element has no `aspect-ratio` and no `height` in
`panel.css`; its box was sized by its CHILD, because the generated `<svg>` carried an intrinsic
ratio from its `viewBox`. `next/image`'s `fill` is `position: absolute` and contributes nothing
to layout, so with the drawings gone the plates collapsed. Measured in a browser at 1440px
before the fix: **853×20 and 426×2** — a page that renders, passes every gate command, and
shows slivers where three photographs are. `route.css` now gives every plate an explicit
`4 / 3`, matching `PLATE_RATIO` (0.75), so a three-plate head keeps the proportions the ported
layout produced. Nothing in the four-command gate would have caught this.

### 4.4 — a gallery longer than two is no longer truncated

`GalleryBand`, new in `common/components/collection/` and promoted on arrival exactly as
`CardPlate` was: projects, design and media render it, and studio and contact render it too.
`DetailPlates`' header had recorded the limit honestly and named the fix — "a second band
below the specs with its own geometry, which is a design decision this prompt had no mandate
to make". This is that band.

The defect it closes is not cosmetic: an editor could upload eight photographs, watch the save
succeed, and find five of them on no page at all.

- **`HEAD_PLATE_COUNT` is exported and shared.** The head takes the first three, the band
  takes `images.slice(HEAD_PLATE_COUNT)`. Two copies of that number is one page rendering its
  third photograph twice.
- **No carousel. A lightbox since prompt 16.** A carousel hides photographs behind an
  interaction on a page whose purpose is showing them; Embla is not warranted and was not
  added. This bullet originally also ruled out a lightbox, as too much protocol for a bigger
  image the browser can already open. The site's owner asked for one in prompt 16, so every
  plate here is now a `LightboxTrigger`. See "The lightbox, the tab switch and the
  dashboard's sideways scroll (prompt 16)".
- **Its geometry is in `route.css`**, not `panel.css`, which stays a byte-identical port.
  `repeat(auto-fill, minmax(18rem, 1fr))`, one column below 700px, and `sizes` derived from
  exactly those two numbers with the arithmetic written into the component header the way
  `CardPlate` does it.
- **A `<section>` with `aria-labelledby`** pointing at its own visible heading, so it is a
  real landmark and one string does both jobs.

### 4.5 — required means required, in both languages

**(a) The Persian half of a required pair is required, and NOTHING is copied between locales.**
`withPersianFallback` is gone from all six editors and is renamed `to<Resource>Columns`,
because a function called `withPersianFallback` that applies no fallback is a name that
survives three prompts and misleads every reader of them.

> **The consequence, stated rather than discovered: an editor can no longer save an
> English-only record.** The next edit of any record requires real Persian in every required
> field — which today means the title, on projects, design works, media entries and index
> cards, and nothing at all on studio or contact.

**Existing rows are safe, and that was VERIFIED AGAINST THE DATABASE rather than assumed** —
one query per table, as the prompt asked. Every required Persian text column is populated in
all 77 projects, 9 design works, 15 media entries and both singletons. Two exceptions turned
up and neither is a problem:

- **`media.author_fa` is empty on five rows.** Those are the five AWARD records, and
  `author_en` is `NULL` on the same five: an award has no byline. It is the one nullable text
  pair in the content model, it is not required in either language, and it stays that way.
- **`index_cards.title_fa` and `caption_fa` are empty on all five rows.** Those are the rows
  the migration seeded; nobody has edited a card. They render `nav.<id>` / `cap.<id>` from the
  message catalog, which is real authored Persian — prompt 13's whole design — and the new
  `.min` is reached only by an editor SAVING a card, never by rendering one.

`requiredText` in `schemas/shared.ts` is how "required" is spelled, not `.min(1)`: `.min(1)`
counts characters, so three spaces pass it. It refines on a trimmed COPY and never trims the
stored value, because several stored Persian values carry meaningful ZWNJs.

**`fallbackList` went too (decision 5.4), and `requireTranslatedList` is what makes that
safe.** Removing it alone would have been a NEW way to blank a page section in silence. Now an
English list beside an empty Persian one is REFUSED, at the Persian control. It is
one-directional on purpose — a Persian list beside an empty English one is fine, because
English is what every remaining fallback leans on and an editor working Persian-first is doing
nothing wrong — and it is not a length check, because translating three names as two is
legitimate.

**(b) Conditionally-required fields now say so.** `requireAltWithImage` has refused a save
whenever an image had no description since prompt 10, and nothing on screen said so: the
editor was told at save time about a rule the form never showed them.

- `LocaleFieldPair` gained `requiredWithImage`, which `useWatch`es one path and marks BOTH
  sides required exactly while that path holds an image.
- `GalleryField`'s row descriptions do the same on the row's OWN path, and their labels became
  VISIBLE — a required marker inside an `sr-only` label is invisible, which is the whole
  defect. That also fixed something the hidden label was papering over: the two boxes were
  told apart only by a placeholder, which disappears the moment either is typed into.
- `RepeatableGroupField` gained `imageAltKey`, for the founders.
- Every marker is associated with `htmlFor`/`id`, never by nesting. `ds/Label` renders a
  `<label>` itself, so wrapping it in another one is invalid markup with no unambiguous
  control — caught in a browser during this prompt's own verification, after being written
  that way first.

**The label-versus-schema sweep, and everything it found:**

| Where                                | Mismatch                                                                   | Fixed |
| ------------------------------------ | -------------------------------------------------------------------------- | ----- |
| `ContactForm` — `phoneHref`          | schema `regex(/^\+?\d+$/)` refuses `''`; label unmarked                    | ✓     |
| `ContactForm` — `email`              | `z.email()` refuses `''`; label unmarked                                   | ✓     |
| `ContactForm` — `press`              | `z.email()` refuses `''`; label unmarked                                   | ✓     |
| `ContactForm` — `lat`                | decimal pattern refuses `''`; label unmarked                               | ✓     |
| `ContactForm` — `lng`                | decimal pattern refuses `''`; label unmarked                               | ✓     |
| Every cover-description pair (5)     | conditionally required by `requireAltWithImage`; nothing marked            | ✓     |
| Every gallery row's descriptions     | same rule, per row; nothing marked                                         | ✓     |
| Every gallery row's uploader         | `galleryFormItemSchema.path` refuses `''` outright; label unmarked         | ✓     |
| **`StudioForm` — founder portraits** | **the reverse: the SCHEMA never required the alt text at all** — see below | ✓     |

The last one is the interesting one, and the sweep is what surfaced it. Prompt 10 made alt text
required wherever there is an image and wired the rule into four editors — but not this one,
because a founder's picture is a key inside a repeatable row rather than a `coverImage` field.
So a portrait could be saved with no description, in either language, with nothing refusing it,
and `StudioScreen` then fell back to the GENERATED portrait (it requires `imageAlt.trim()`
before rendering the photograph). **The symptom was an uploaded photograph that simply never
appeared on the page.** `requireStudioImages` in `schemas/studio-form.ts` refuses it now, per
founder and per language.

No field was found marked required that the schema would accept empty.

**`schema-agreement.test.ts` was NOT extended to pin the label markers**, and that is a
decision rather than an omission: those markers are computed at render time from `useWatch`,
so pinning them means rendering each of the six forms with react-hook-form and a resolver —
a component test, not a schema test, and it belongs beside the components if it is written.
The condition itself has exactly one implementation per control (`LocaleFieldPair`,
`GalleryField`, `RepeatableGroupField`), which is what the sweep was really protecting. The
markers were verified in a browser instead; see below.

`TaxonomyEditor` needed no change — both its labels were already required — but its comment
explaining why it could not use `LocaleFieldPair` ("that component never marks the Persian
side required") had expired, and is rewritten. Its schema header made the same argument and
is now the general one rather than a local exception.

### The decisions

- **5.1 — contact DOES get a cover and a gallery.** Taken as recommended. It had no image
  column of any kind, but it had two picture-shaped boxes already: the hero band and the site
  plan. Both take a real photograph now, so the plumbing landed on slots that existed rather
  than inventing a place to put a column nothing renders.
- **5.2 — an empty card frame keeps its hairline, its `--s-1` ground and its aspect ratio.**
  Taken as recommended. Verified at 1440px and 375px: every frame is exactly 4:3 whether it
  holds a photograph or nothing, photographed and empty cards measure identically, and there
  is no horizontal overflow. An absent picture, not a broken one — and nothing reflows the
  first time somebody uploads.
- **5.3 — the detail head renders as many plates as there are photographs, up to three, and
  none at all when there are none.** Taken as recommended. Keeping three empty boxes at the
  top of all 76 project pages is the "grey rectangles" failure `CardPlate`'s header warns
  about, arriving through a different door. `data-count` on the container carries the number
  and `route.css` styles the one- and two-plate cases; the component states the fact rather
  than a `:has()` selector inferring it, so the rule is findable from either file.
- **5.4 — `fallbackList` goes too**, with `requireTranslatedList` in its place. See 4.5(a).
- **`drawing-identity.test.ts` is REPLACED, not deleted**, by
  `common/components/collection/__tests__/plates.test.tsx`. The prompt offered "keep it
  pinning `drawingSet` for the index columns" as the alternative, and that option rests on a
  false premise worth correcting: the index columns call `draw()` with constants from
  `site.ts` and have never touched `drawingSet` or `kindFor`. Nothing in the application
  performs that arithmetic any more, so the new file pins the rule that took its place —
  including the two halves that were argued over, the card keeping its frame and the head
  keeping nothing — and it moved to `common/`, beside the components that own the rule,
  rather than staying in `projects`.

### The copy that changed

Per the content-fidelity policy, every string this prompt touched:

| Where                                   | Was                                                               | Is                                                                   |
| --------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------- |
| `ui.photographs` (en / fa)              | **new key** — the only one added                                  | "Photographs" / «تصاویر»                                             |
| Every gallery field's help text         | "Use the arrows to reorder"                                       | names the DRAG and its keyboard path — prompt 11 replaced the arrows |
| Gallery empty state                     | "The detail page shows its generated drawings."                   | "The page shows no pictures until one is added."                     |
| Gallery row description labels          | `sr-only` "Image 3 description · English"                         | visible "Description · English"                                      |
| Every "Content" section blurb (5 forms) | "A Persian field left empty is stored as its English counterpart" | names the asterisk and the refusal                                   |
| Every "Photographs" blurb               | "keeps the drawing generated from its slug"                       | "empty is a normal state — it simply shows none"                     |
| `ProjectForm`'s slug help (create)      | "Also the seed for this project's generated drawings."            | describes the URL, which is what it still is                         |
| New required messages                   | —                                                                 | name the field AND the language, and say it is no longer copied      |
| `requireTranslatedList`'s message       | —                                                                 | names the list and why an empty one is refused                       |

**`ui.photographs`' Persian is AUTHORED, not ported**, and joins the list this file already
keeps for a native reader: `ui.sections`, `ui.retry`, `error.title`, `error.notFound` and the
fifteen `form.*` keys. **No public copy was removed** — the five `nav.*` and `cap.*` fallbacks
prompt 13 depends on are untouched.

### Verified in a browser, and what could not be

Driven over CDP against `npm run dev` in real Chrome — **with no dependency added**: Node 24
ships a `WebSocket` global, so a ~40-line CDP client speaks the protocol directly. The four
gate commands pass.

- **The rail.** Measurements above. Sticky at 1440px, static at 375px.
- **A full editor round trip on a project**: a cover and four gallery images uploaded through
  the real `<input type="file">`, each preview swapping to its STORED `/api/media/<path>`,
  saved through the real Server Action. The database holds four index-aligned items — same
  paths, same order, distinct per-locale alt text.
- **`/en` and `/fa` for that project**: the cover and gallery 1–2 in the head
  (`data-count="3"`), gallery 3–4 in the band under "Photographs" / «تصاویر», in the order the
  editor set, none dropped, zero drawings, zero broken images.
- **A project with no images at all**: no plates, no band, no drawings; the page starts at its
  title. The grid at 1440px and 375px: 77 cards, 2 photographs, 75 empty frames, every frame
  exactly 4:3, no horizontal overflow.
- **A design work and a media entry**, both the same round trip, both languages. The media
  entry's gallery field saves.
- **`/en/studio` and `/en/contact`** with and without a gallery: the hero bands take the
  record's picture and are empty without one, the site-plan slot takes the contact gallery's
  first image, the 24 studio portraits still draw.
- **Plate geometry** at `data-count` 1, 2 and 3, at 1440px and 375px — the collapse described
  in 4.3 was found here and fixed here.
- **The Persian refusal**: clearing a required Persian title puts `aria-invalid="true"` on
  that input, binds the message to it through `aria-describedby`, and the message names the
  language. Nothing at the top of the form.
- **The asterisks**: absent with no cover, present on BOTH descriptions the moment one is
  uploaded, on every gallery row that holds a path, and on all five contact fields the sweep
  found — with `postcode` and `phone`, which are genuinely optional, correctly unmarked. Every
  new label's `htmlFor` resolves to its own control and there are zero nested labels.

**What could NOT be verified, and why:**

- **No screen reader was available in this environment.** The markup was checked instead —
  every asterisk is `aria-hidden` beside a real `sr-only " (required)"` from `ds/Label`, every
  label resolves to its control, and no field announces required that the schema will accept
  empty. How a given screen reader voices it is unconfirmed.
- **Seven `<label for>` attributes on the dashboard resolve to no element** — "Types",
  "Cover image", "Gallery" and the four "Image N file" labels. These are `FormLabel`s on
  COMPOSITE controls (a checkbox group, an uploader, a list), where `FormItem`'s generated id
  has no single control to land on. **Pre-existing** — `FormCheckboxGroup` is prompt 6's,
  `ImageUploadField` and `GalleryField` are prompt 10's, and this prompt only added more
  instances of the same components. Out of scope here; owed, and it belongs in the `form/`
  tier's `FormLabel` wiring rather than in any one editor.
- **Prompt 13's `RecordForm` / `FormButton` finding still stands**, unchanged and untouched:
  in the state right after an upload, Save is disabled while `mode: 'onChange'` has surfaced
  an error only for the field that changed. It is not reachable in the Persian-title case
  above, because clearing a field touches it.

## Placeholder pictures, touch chrome and RTL cards (prompt 15)

Four changes, four commits. A shipped bitmap fills every empty image slot on the public
site; the five front-page columns stop showing their artwork at rest on small screens; the
studio's numbered rail stops occupying the viewport on phones and tablets; and two ported
`text-align: left` rules get logical overrides so Persian cards and row tables align right.

```
  public/placeholder.webp                                the file — 1080 × 675, now tracked
  src/common/constants/uploads.ts                        PLACEHOLDER_IMAGE_PATH
  src/common/components/collection/CardPlate.tsx         the `!image` branch — reversal #1
  src/common/components/collection/DetailPlates.tsx      the empty branch — ONE plate
  src/modules/studio/components/StudioScreen.tsx         the band, and the founders' plates
  src/modules/contact/components/ContactScreen.tsx       the band, and the site-plan slot
  src/modules/media/components/{MediaCard,MediaDetail}.tsx  the relate thumb + `<Lat auto>`
  src/common/components/layout/Lat.tsx                   the `auto` mode
  src/common/styles/route.css                            EVERY css change in this prompt
  src/common/components/collection/__tests__/plates.test.tsx   two assertions inverted
  src/common/components/layout/__tests__/lat.test.tsx     new — pins the cascade fact
```

**`shell.css`, `panel.css` and `i18n.css` were not edited.** Every rule here is in
`route.css`, which `src/app/[locale]/layout.tsx:43-48` imports after `panel.css` and before
`i18n.css`, so each override wins at equal specificity on source order alone. No
`!important`, no `[dir="rtl"]` selector, no inline `<style>`, and nothing new under
`common/lib/art/`.

### 4.1 — one shipped bitmap behind every empty slot

`PLACEHOLDER_IMAGE_PATH` is a single exported constant beside `mediaUrl`, because the string
otherwise appears in seven files and a rename would 404 silently behind a frame that already
looks empty. It is a same-origin static file, so `next/image` optimises it with no
`remotePatterns` entry.

**It is DECORATIVE and takes `alt=""` at every call site.** It describes no record, and
"placeholder" announced 76 times down a projects grid is noise to listen through. The rule
that a REAL photograph is never undescribed — `toLocaleImage` answering `null` for a path
with no alt text in the rendered locale — is untouched, and each call site's other branch
still carries the record's own sentence.

**1080 × 675 is 8:5, and every frame on this site is 4:3.** Nothing's `aspect-ratio` was
changed to suit it: `fill` + `object-fit: cover` crops it top and bottom exactly as an
uploaded photograph of the same shape is cropped. Measured at 1440px, a placeholder card and
a photographed card are 309 × 285 with a 309 × 232 frame — identical to the pixel.

Seven slots took it; two deliberately did not:

| Slot                                   | Before               | After                         |
| -------------------------------------- | -------------------- | ----------------------------- |
| `CardPlate` — all three grids          | empty frame          | placeholder in the same frame |
| `DetailPlates` — empty head            | nothing at all       | ONE plate at `data-count="1"` |
| `StudioScreen` — hero band             | empty `.band__art`   | placeholder                   |
| `StudioScreen` — founders' plates      | `portrait()` drawing | placeholder                   |
| `ContactScreen` — editorial band       | empty                | placeholder                   |
| `ContactScreen` — site plan (`.cmap`)  | empty                | placeholder                   |
| `MediaDetail` — related-project thumb  | empty `.relate__f`   | placeholder                   |
| **`GalleryBand`**                      | renders nothing      | **unchanged**                 |
| **`ColumnShell`** — the five columns   | `draw()` SVG         | **unchanged**                 |
| **`StudioScreen`** — 22 team portraits | `portrait()`         | **unchanged**                 |

`GalleryBand` is not a slot: a gallery with zero photographs is an ABSENT SECTION, and
filling it would put a heading and a fake picture on every detail page on the site. The five
index columns and the twenty-two team portraits keep their generated art for the reasons
prompt 13 and prompt 14 recorded — chrome rather than records, and a column with nowhere to
put a photograph.

**One incidental correction, stated rather than smuggled.** `DetailPlates` handed the first
plate `COVER_SIZES` (`… 60vw`) whatever the count, but `route.css` collapses a
`data-count="1"` head to a single full-width column — so a record with exactly ONE
photograph was served an image hinted at half the box it renders in. A derived `SOLO_SIZES`
of `92vw` now covers both one-plate heads, the placeholder's and a photograph's. Pre-existing,
found while writing the empty branch, fixed in the same file.

**Owed, not fixed here.** `StudioSeeds.founders` — the founder portrait SEEDS — is computed,
exported through the module barrel and unit-tested with nothing rendering from it, now that
the founders' drawing is gone. It is index-aligned infrastructure a reversal would want
back, and `team` beside it is still very much in use, so it was kept and documented in
`modules/studio/lib/seeds.ts` rather than deleted in a prompt scoped to the screen.

### 4.2 — the front-page columns hide their artwork at rest again

Prompt 12 added, under `@media (hover: none), (max-width: 900px)`, `.col__art { opacity:
0.62 }` and `.col__caption { opacity: 1 }`. **Its stated premise was false**: `shell.ts`
binds `pointerover`/`pointerout` on `#cols` unconditionally at `:539-540` and
`focusin`/`focusout` at `:575-576`, with no `(hover: hover)` guard anywhere. A tap fires
`pointerover`. What the rule did was show the artwork permanently on every phone, tablet and
narrow laptop window, and leave an interaction with nothing to reveal.

Both halves were deleted and no touch handler was added. `shell.css:145-146` governs at
every width again: `.col__art` rests at `opacity: 0`, rising to `0.62` under `.col.is-hover`
or `.col.is-focus`. The caption's `@media (max-width: 860px) { display: block }` override
SURVIVES — `display` and `opacity` are independent, so keeping it returns the caption to the
hover reveal in the stacked layout instead of hiding it outright as `shell.css:320` would.

### 4.3 — below 900px the whole route scrolls, not just its main column

The studio's eight numbered steps held the top of the viewport permanently on a phone. Not a
`position` bug: `shell.css:26-33` makes `.stage` `position: fixed; inset: 0` with
`grid-template-rows: var(--head-h) 1fr var(--foot-h)`, and `.route__main` owned the only
scroller — so the rail was a grid row of a NON-scrolling box while the content moved
underneath it.

The fix moves the scroller up rather than unpinning the rail: below 900px `.route` takes
`overflow-y: auto` + `overscroll-behavior: contain` and `.route__main` goes back to
`overflow: visible`. One scroll region for the whole route, and the rail becomes an ordinary
block that scrolls away with the page.

**THE CONSEQUENCE IS CROSS-ROUTE AND IT IS REAL.** `.route` is the shared two-pane layout,
so this changes scrolling below 900px on `/projects`, `/design`, `/media` and `/contact` as
well as `/studio`. On `/projects` that means `RailDrawer`'s `.railbar` — the filter row —
now scrolls away with the grid instead of holding its place; the drawer itself is
`position: fixed` and is unaffected. Two comments that asserted the old behaviour
(`RailDrawer.tsx` and the `.railbar` rule in `route.css`) were corrected rather than left to
mislead.

Nothing in JavaScript was bound to `.route__main` as a scroll host, re-confirmed by grep
before relying on it: there is no scrollspy on the studio rail (the anchors are plain
`href="#s-…"` links and the legacy scrollspy was dropped in the port), and `useSmoothScroll`
in `SiteMotion.tsx:144` is exported with no consumer anywhere in `src/`.

### 4.4 — `.card` and `.row` align to the start, not the left

`panel.css:144` (`.card`) and `panel.css:437` (`.row`) both say `text-align: left` and
`i18n.css` never mirrored either, so on `/fa` every card's title, year, meta and note — and
every cell of the row tables, the awards list on `/fa/studio` being the visible one — aligned
left inside a right-to-left column. Two rules in `route.css` fix it:

```css
.card {
  text-align: start;
}
.row {
  text-align: start;
}
```

**The sweep behind this is complete.** `grep -n "text-align" src/common/styles/*.css` returns
eight hits: these two, `.spec__v` and `.row__k` (`right`, already mirrored at
`i18n.css:115-116`), `.jump__b` and `.relate` (already `start` — the project's own answer to
this question, and the reason the fix is `start` rather than an override), and
`chrome.css:42` (`center`, direction-neutral).

**A second instance of the same complaint, on the media outlet.** `MediaCard` and
`MediaDetail` wrapped `entry.outlet` in `<Lat>`, whose ported rule is `html.is-fa .lat {
direction: ltr }` — correct for a phone number, wrong for a column that holds "ArchDaily" in
some records and «مجله معمار» in others. `Lat` gained an `auto` mode that renders
`<span dir="auto">` with NO `.lat` class, used for the outlet in those four places only.

**The class must go with the attribute, and that is the whole subtlety.** `dir="auto"` works
through a UA rule; `html.is-fa .lat { direction: ltr }` is an AUTHOR rule and beats it, so
`<span class="lat" dir="auto">` would render left-to-right and the attribute would do
nothing. Nothing is lost by dropping the class: both modes end at `unicode-bidi: isolate`,
so the line-boundary scramble `Lat` exists to prevent is still prevented. `lat.test.tsx`
pins exactly this, because a change adding the attribute while keeping the class would look
correct in a diff and pass every gate. Every other `<Lat>` call — the phone, both emails, the
social handles, the coordinates — is always Latin and stays on the ported rule.

The dashboard is untouched: its document is `dir="ltr"` by decision and its Persian table
cells already carry `dir="rtl" lang="fa"` individually.

### The five decisions

- **(i) An empty detail head renders ONE placeholder plate**, at `data-count="1"`. Taken as
  recommended. It gives the page a picture at its head instead of opening at a title, and it
  avoids the failure `DetailPlates`' own header names — three identical bitmaps in a
  `2fr 1fr` grid reads as a broken page, not a finished one. `route.css:456-458` already
  describes that geometry as the full-width `3 / 2` box, so no rule was added for it.
- **(ii) A tap DOES reveal the artwork, and the reveal is cut short by the navigation the
  same tap starts. ACCEPTED, as recommended, and MEASURED rather than inferred** — see below.
- **(iii) The caption's `opacity: 1` override went with the artwork rule; its
  `display: block` at 860px stayed.** Taken as recommended. That returns the caption to the
  same hover-revealed state it has on a wide screen instead of pinning it on, while leaving
  it reachable in the stacked layout.
- **(iv) The founders' plates took the placeholder; the twenty-two team portraits kept
  `portrait()`.** Taken as recommended, and the line between them is whether the SCHEMA has
  somewhere to put a photograph. A founder has an image field and an uploader, so an empty
  one is pending and the placeholder says so; `studio.team` is twenty-two names in a
  `string[]` column, so a placeholder there would be permanent and unfillable.
  `FOUNDER_RATIO` went with the founders' drawing and its value is recorded beside
  `TEAM_RATIO` rather than left as dead code.
- **(v) `text-align: start`, unscoped, not `[dir="rtl"] … { text-align: right }`.** Taken as
  recommended. It is what `panel.css:539` and `:698` already do, it is what both stylesheet
  headers instruct, and it is a no-op in English.

**No user-visible copy changed** — no dictionary string, no record text. The one new string
in the DOM is `alt=""`, which is the absence of one.

### Verified in a browser, and what could not be

`npm run typecheck && npm run lint && npm run build && npm run test` all pass — 50 test
files, 564 tests. The rest was driven with `playwright-core` against the cached Chromium in
`~/.cache/ms-playwright`, installed in a scratch directory so **no dependency was added to
this project**.

- **The placeholder, per slot.** `/en/projects`: 77 `<img class="card__photo">`, 2 real and
  75 placeholder, every placeholder `alt=""`. `/en/design` 1 + 8, `/en/media` 1 + 14,
  `/fa/media` 1 + 14. A project with no photographs opens at
  `<div class="detail__plates" data-count="1">` holding one placeholder; one with five opens
  at `data-count="3"` with two more in the band. A media entry whose related project has no
  cover shows the placeholder in `.relate__f`. The founders' two `.person__plate`s are
  placeholders and the 22 team portraits are still `<svg>`.
- **Grid rhythm.** A photographed card and a placeholder card both measure 309 × 285 with a
  309 × 232 frame at 1440px. Nothing reflows when a photograph arrives.
- **The columns, at 375, 768, 1024 and 1440 in both locales.** At rest `.col__art` computes
  `opacity: 0` at EVERY width — the always-on artwork is gone. Keyboard focus (5 Tabs from
  the top, or focusing `.col__hit`) gives `col is-focus is-hover` and `opacity: 0.60`, rising
  to 0.62. A mouse at 1024 and 1440 gives `col is-hover`.
- **(ii), the real observation.** In a `hasTouch: true, isMobile: true` context at 375px,
  `page.touchscreen.tap()` on a column: `is-focus` is added within 30ms and the artwork rises
  through `0.054` at +30ms to `0.277` at +100ms — then the shell's own open animation takes
  over (`is-active` at +200ms) and drives it back to 0 as the section expands, landing on
  `/en/projects` by +1200ms. **So the reveal fires on touch and is visible for roughly
  150–200ms before the navigation the same tap started overtakes it.** It never reaches 0.62.
  This is exactly the "too brief to see before navigation" case, and it is accepted rather
  than fixed: making the first tap reveal and the second navigate changes what a tap on the
  front page MEANS, which is a navigation-semantics decision this change had no mandate to
  make. **The one-line reversal, if the studio wants the old behaviour back, is the deleted
  `@media` block, whose text is quoted in full in `route.css` where it used to sit.**
- **The scroller, at 375 and 768 in both locales, on all five routes.** `.route` computes
  `overflow-y: auto`, `.route__main` `visible`, and exactly ONE element on the page is a
  scroller — no double scrollbar. Scrolling `.route` to 1500px moves the rail's
  `getBoundingClientRect().top` from `84` to `-1416`: it scrolls away with the page. At 1440px
  the arrangement is unchanged (`.route` visible, `.route__main` auto). The filter drawer on
  `/en/projects` opens on the bar button, closes on Escape, and stays on the page.
- **RTL.** `/fa/projects`: `.card` computes `text-align: start` with `direction: rtl` and the
  title is flush to the card's RIGHT edge (0px gap); `/en` is flush left. `/fa/studio`: the
  awards `.row` is `start`/`rtl`, and `.row__k` still computes `text-align: left` — the
  opposite edge, as `i18n.css:116` intends. `/fa` columns are `row-reverse` at 1440 and 900
  and `column` at 800, as `i18n.css:104` and `:128-130` intend.
- **The outlet.** On `/fa/media`, "ArchDaily", "Dezeen" and "Divisare" compute
  `direction: ltr; unicode-bidi: isolate`; «مجله معمار» and «جایزه معمار» compute
  `direction: rtl; unicode-bidi: isolate` — same class, same container. On `/fa/contact` the
  phone, both emails and the handles still carry `.lat` with forced `ltr`.
- **Horizontal overflow.** 10 pages × 4 widths × 2 locales = 80 combinations, checking the
  document and `.route`, `.route__main`, `.sheet`, `.grid` and `.stage`. **Zero.**

**What could NOT be verified, and why:**

- **Three placeholder branches are unreachable with the seeded database.** The studio hero
  band, the contact editorial band and the contact site-plan slot all have real uploads in
  this database, so their `: (` half never rendered. They are the same ternary shape as the
  four that were exercised, use the same `sizes` constants and the same `object-fit: cover`
  rules, and they typecheck and build — but they were confirmed by reading, not by seeing.
  Clearing an image through the dashboard would have exercised them at the cost of editing
  the studio's real content, which is not this change's to edit.
- **No physical touch device.** The touch observations above are Chromium's
  `hasTouch`/`isMobile` emulation driving a real `touchstart`/`touchend` pair through the CDP
  touchscreen API — which is what fires `pointerover` — not a finger on glass. The event
  sequence is the real one; how a given phone's browser paces it is unconfirmed.
- **The duplicate-key React warning on `/contact`** (`ContactScreen.tsx` keys socials on
  `social.handle`, and the seeded row repeats `@kavanstudio` and `kavan-studio`) is still
  there, still pre-existing, still out of scope. Noted because it is still the only console
  output on the public site.

## The lightbox, the tab switch and the dashboard's sideways scroll (prompt 16)

Four changes requested together by the site's owner. No prompt file drove them; the
decisions are recorded here instead.

### 16.1 — the language switch is a `ds/TabSwitch`

`LanguageSwitch` was two bare words and a slash, coloured by the ported `.lang` rules. It is
now `ds/TabSwitch` + `TabSwitchItem asChild` around the same next-intl `<Link>`s: a hairline
track with the current locale FILLED (`bg-a-1 text-s-0`). Style lives in
`variants/tab-switch.ts`, per the architecture. Hrefs, `hrefLang`, `lang` and
`aria-current="true"` are unchanged.

- **Not an ARIA tablist.** Each segment NAVIGATES; there are no tab panels and no roving focus,
  so it is a named `group` with `aria-current`, as before.
- **The colour is on a wrapping `<span>`, not on the link.** The ported `base.css` has an
  UNLAYERED `a { color: inherit }`, and an unlayered declaration beats every Tailwind
  utility (utilities are in `@layer utilities`), whatever the specificity. The span paints;
  the link inherits the colour through that same rule. **Any future Tailwind-styled `<a>` on
  the public site hits this wall.**
- **The switch no longer carries `.lang`.** The four ported `.lang*` rules in `i18n.css` are
  unlayered too (their `gap` would beat the track's utilities), and they stay byte-identical
  and match nothing. The written `.masthead .lang { margin-inline-start: auto }` block is
  emptied and says why; the same logical margin is `ms-auto`, passed by `Masthead`. The
  prompt-4 rule `.lang__b[aria-current]` in `route.css` is deleted.

**~~THE SWITCH IS A `ds/TabSwitch`~~ THE SITE'S SWITCH IS NOT ONE, AS OF PROMPT 20.** Both
masthead controls became single buttons (see "Index cards, Morabba, the primary grey and
single-button toggles" below): `LanguageSwitch` is one `<Link>`, `ThemeSwitch` is one
`<button>`, and neither renders a `ds/TabSwitch` or a `TabSwitchItem` any more. `ds/TabSwitch`
and `variants/tab-switch.ts` themselves are untouched and still serve the dashboard's
language switch (`DashboardLanguageSwitch`) and the sign-in form — this section's argument
for painting colour on a wrapping span, not the control, is exactly the argument the new
`variants/masthead-switch.ts` makes too, so read it as the origin of that pattern rather
than as a description of the site's current markup.

### 16.2 — every real photograph opens in a lightbox, with previous and next

`common/components/lightbox/`: `LightboxGroup` (mounted ONCE per surface, in the site layout
and the dashboard `(shell)` layout) and `LightboxTrigger` (a button around a
server-rendered `next/image`). Triggers REGISTER with the group, and the group orders the set by
DOCUMENT ORDER when one opens. So a detail page's head plates and its `GalleryBand` are one set
without the page building a slide list, and "next" is always the next picture down the page.

- **Wrapped:** `DetailPlates`, `GalleryBand`, the studio band and founders, the contact cover
  and site-plan photo, and the dashboard's stored upload preview (the cover and every gallery
  row on a form are one set).
- **NOT wrapped, on purpose:** placeholders (a bigger "not uploaded yet" is not a picture, and
  it would sit in the set between real photographs), and every picture that is already a LINK
  (grid cards, the five index columns, the related-project thumbnail). The click there
  navigates, and it keeps doing so.
- **The slide is the original upload** (`mediaUrl(path)`), not the frame-sized `next/image`
  variant.
- **Re-skin by custom property only** (`variants/lightbox.ts`): the library reads every
  colour and its z-index through `var(--yarl__…)`, so they point at tokens. **`--z-lightbox:
90` is new and sits BELOW `--z-cursor`.** `base.css` hides the native pointer while the
  custom cursor is live, so an overlay above the cursor leaves no pointer at all.
- **Escape:** the library closes on Escape and stops propagation at the React root, so
  `SectionEscape`'s `window` handler does not also navigate back. One press closes the photo,
  a second leaves the section.
- **Two CSS consequences in `route.css`:** `.detail__plate > img` and `.person__plate > img`
  became DESCENDANT selectors (a real photograph is now inside the button), and
  `.band::after { pointer-events: none }` (the caption scrim covered the whole band and
  swallowed the click).
- Labels come from a new `lightbox` catalog group plus `ui.close` and `ui.photographs`. The
  "{index} of {total}" template is assembled in the layout, because the catalogs may not
  contain `{`/`}`.

**The plugins, after two rounds of requests.** The owner first asked for the thumbnail strip,
zoom and "all the features that library has", then cut the toolbar back to ~~**zoom in, zoom
out, fullscreen and close**~~ — **AMENDED IN PROMPT 33: fullscreen and close, and fullscreen
alone where the sidebar is shown** (see "The viewer's chrome and videos that stop (prompt
33)"). Current state, `LightboxGroup`:

- **Loaded:** Zoom, Thumbnails (no toggle), ~~Captions (no toggle), Counter,~~ Fullscreen.
  **AMENDED IN PROMPT 22: Captions and Counter are dropped**; their text is the viewer's header
  row (see "The viewer's header row and the freeze (prompt 22)"). Removed
  after the second request: Download, Share, Slideshow, and the thumbnail and caption
  toggles. `Inline` and `Video` were never loaded: one replaces the modal with an in-page
  carousel, the other renders video slides, and there are none.
- **AMENDED IN PROMPT 19: the strip is hidden at ≥80rem when a detail page has registered a
  sidebar** (`.lbx--aside .yarl__thumbnails_container { display: none }`), because the
  sidebar's grid replaces it. The plugin is still loaded and its options are unchanged;
  every other viewer (studio, about, contact, the dashboard) keeps its strip at every width,
  and below 80rem nothing changed. See "Detail order and the viewer's sidebar (prompt 19)".
- **One picture:** no strip and no counter (no strip of one, no "1 of 1"). Since prompt 22 the
  counter is the header's first segment, left out for one picture.
- **Toolbar order is the plugin array REVERSED.** Each plugin puts its button in front of
  the ones already there, so the array lists Zoom last. (Since prompt 33 Zoom renders no
  button; the order of what is left is fullscreen, close.)
- **Zoom:** `scrollToZoom: true` (the default `false` makes the wheel do nothing) and
  `maxZoomPixelRatio: 2` over the largest copy (2048 since prompt 22, so 4096 px at most).
- ~~**The counter sits under the toolbar (`--yarl__counter_top: 3.5rem`).** In its default
  corner it covered Zoom in at 360 and 390px.~~ **REPLACED IN PROMPT 22:** the counter is the
  first segment of the header row, a band above the photograph that the toolbar moved into.
  Its separator is still `lightbox.of` ("۱ از ۶"): a slash between numbers is mirrored on the
  Persian site. Its digits are Persian on `/fa` since prompt 22 (the library's were Latin).
- ~~**Captions are the photo's `alt`.**~~ **REPLACED IN PROMPT 22:** the `alt` is the header's
  image title, left out when it is only digits ("1", "۱") or repeats the record title.
- Fullscreen hides itself where the browser has no Fullscreen API, including jsdom, so the
  unit tests expect ~~`Zoom in | Zoom out | Close`~~ `Close` (prompt 33).

**THE CRASH ON A FAST SWIPE, AND WHY THE SLIDES ARE NEVER THE ORIGINAL (`slides.ts`).** The
first version handed every slide the original upload. Three live uploads are 9449 × 7087
(67 MP, ~270 MB each decoded), and the carousel keeps the current slide plus two on each side
decoded. A fast swipe asked a phone for over a gigabyte of bitmaps, and the browser killed
the tab. No JavaScript error is thrown, so nothing is logged. Headless Chrome on the server
never reproduced it, through keys, drags, touch flicks, pinches and wheel swipes; the file
sizes are the evidence. Now:

- **Every slide is `next/image` optimizer URLs**, built by `buildSlide` when the lightbox
  OPENS. There is a `srcSet` at 640/1080/1920/~~3840~~ 2048 (prompt 22; all in the default `deviceSizes`) with
  each entry's width and height, from the ratio of the page copy's `naturalWidth` and
  `naturalHeight`. A picture not yet loaded gets a single 1920 copy.
- Measured live: a slide opens at 1080w, and zooming in loads the 3840w copy (**2048w since
  prompt 22**: the cold 3840 AVIF took 17 to 20 s of server CPU per photograph). The lightbox
  fetched **zero** originals across 80 fast flicks.
- **Thumbnails** are the optimizer's 192w copy (2× the 96 × 64 frame). Since prompt 19 the
  sidebar's grid shows the same `thumbnail` URL, so it adds no request for an original either.
- The option objects are module constants, so a layout re-render hands the open lightbox
  the same objects.

### 16.3 — no cursor label on the front-page columns

`ColumnShell`'s `.col__hit` links lost `data-cursor={t('ui.open')}`. The ring still magnetises
and grows; it just says nothing. `ui.open` is removed from both catalogs, since this was its
only render. The grid cards' `ui.view` label is untouched.

### 16.4 — the dashboard no longer scrolls sideways on a phone

**Measured, not guessed:** at 360px, `/dashboard/projects` was 727px wide, and design and
media were ~690px. The cause was the `sr-only` "Actions" header each list screen puts in its
last column. `sr-only` is `position: absolute`, and `ui/table`'s `overflow-x-auto` wrapper is
not positioned, so the span's containing block was OUTSIDE the scroller. It escaped the clip
and sat at its static position at the far end of the unscrolled table. The fix is
`relative` on the `<table>` in `variants/table.ts` (not in the regenerable `ui/`). A
positioned table contains its absolutely positioned descendants inside the scroller.

`MessageDetailScreen` also got `wrap-anywhere` on every visitor-typed string (subject, name,
email, body). One pasted URL was one unbreakable line.

Every other dashboard route measured clean at 360px before the fix: overview, index cards,
all three create forms, all three edit forms, studio, contact and the messages list.

### 16.5 — no skeleton on the way into a list

**Measured on the Docker build:** home → `/projects`, and detail → back to the list, painted
`projects/loading.tsx`'s skeleton for ~300ms. The three list routes read `searchParams`, so
they are DYNAMIC, and a default (`auto`) `<Link>` prefetch of a dynamic route stops at the
nearest `loading.tsx`. The click then shows the skeleton while the server renders the rest.
Detail pages never showed it: they are prerendered for every slug.

**Fix: `prefetch` (full) on the two links that lead INTO a list,** `ColumnShell`'s
`.col__hit` and `BackLink`. The rendered list is in the router cache before the click. After
the fix, all 18 measured navigations (three lists × in, to an item, back × two locales)
showed no skeleton. The `loading.tsx` files stay: Cache Components needs the boundary, and a
cold click before the prefetch lands still uses it.

**Not changed:** the filter links. They also navigate to a dynamic URL, but a filter click
keeps the current list on screen until the new one arrives (React transition), so there is
no skeleton to remove. Measured: 8 filter clicks across the three lists and both locales,
no skeleton. Full-prefetching every option would render a list on the server for
each one in view. **If the owner asks for instant filters,** the next step is filtering on
the client from `useSearchParams`, which makes the lists static.

### 16.6 — ten photographs, then "See more photos"

`GalleryBand` shows `GALLERY_INITIAL_COUNT` (10). Past that, `GalleryReveal` (client) holds
the rest behind a `.gband__more-btn`. The extra figures are **not mounted until the press, not
hidden**: a hidden figure would still download and would still join the lightbox set. They
are server-rendered and travel in the RSC payload. On the press they mount in the same grid,
register with the lightbox in page order, and focus moves to the first new photograph. All
five callers (projects, design, media, studio, contact) pass `moreLabel={t('ui.morePhotos')}`.

- **The button is a `route.css` class, not `ds/Button`.** `base.css`'s UNLAYERED `button`
  reset beats every Tailwind utility, which is the same wall 16.1 hit with `a`.
- **No live record has more than 5 gallery photographs**, so the button does not appear on
  the live site today. Verified on a local production build against a COPY of the dev
  database, with one project's gallery set to 19 (the copy was deleted afterwards). Result:
  exactly 10 band figures and no more `<img>` even after scrolling to the bottom; 17 after the
  press; focus on #11; the 11th band photograph opens as "14 of 20"; no sideways scroll at
  390px in Persian.

### Verified

- `npm run typecheck`, `npm run lint` and `npm run test` pass (52 files, 580 tests, including
  the new `ds/TabSwitch`, lightbox and "See more photos" suites). `npm run build` passes and every route
  prerenders.
- **Re-measured after the fix:** all 15 dashboard routes (overview, index cards, the three
  lists with their create and edit forms, studio, contact, messages) have `scrollWidth ===
viewport` at 360px and 390px. The message detail page was not measured; there were no
  messages to open.
- **Lightbox, in a browser, on a project detail page (5 photographs):** opens on the clicked
  plate ("2 of 5"), the arrow keys step through the set (ArrowRight goes BACK on the Persian
  site, as it should in RTL), one Escape closes it and stays on the page, and the dialog and
  its buttons are labelled in Persian on `/fa`. No page errors.

**If `next build` hangs at "Creating an optimized production build", or `--webpack` dies
with `Bus error`:** a native `.node` binary in `node_modules` is truncated. It happened here
after the host's disk filled mid-install. `lightningcss` (Tailwind's CSS pass; under
Turbopack its worker dies silently and the build waits forever) and `@libsql` (the database
driver) were both cut short. `npm install` does NOT repair it: the version has not changed, so
npm never re-checks the file. `rm -rf node_modules && npm ci` does.

## Design and Media back, a grey palette, the real logo (2026-09-19)

Four changes requested together by the site's owner.

- **Design and Media are live again**, on the site and in the dashboard. The twelve
  `HIDDEN FOR NOW` stubs were replaced by their commented originals (which already carried
  the `localeSlugParams` fix), and the `NAV`, `DASHBOARD_AREAS` and sitemap entries were
  uncommented. The front page has five columns: Projects, Design, Media, About, Contact.
  **Studio stays hidden** (its `/dashboard/studio` stub and its commented `NAV` entry), because
  About replaced it.
- **~~Black, white and one grey.~~ ~~SAGE SINCE PROMPT 36~~ BLACK AND WHITE AGAIN SINCE PROMPT
  38**, with the sage kept only on the dark theme's logo tile — see "The viewer's frame, contact
  groups, no index dots, About us, black and white, the founder as co-founder (prompt 38)" and,
  for the sage, "Sage surfaces, the footer's copyright and the contact maps (prompt 36)". ~~Only the tokens in `globals.css` changed. The
  surface ramp and the text ramp are neutral now, not warm. `--a-1` is `#c4c6bc` (platinum) and
  `--a-2` is `#8e9288` (pewter), from the grey on the studio's business card
  (`public/assets/mansoure FINAL-0*.png`). Every step's contrast is equal to or better than
  before. It is written beside each token. `--danger` is unchanged.~~ The four
  `rgba(12, 11, 10, …)` scrims in the ported `shell.css`/`panel.css` were left alone: they
  are byte-identical ports, and the difference from neutral black cannot be seen.
- **"Moslehi" is "Moslehi Fard"** (Persian "مصلحی فرد") in both catalogs, `BRAND.short` and the
  dashboard title. The project descriptions in the DATABASE still say "Mansoureh Moslehi".
  That is content, edited through the dashboard or the importer, not here.
- **The masthead shows `public/assets/Moslehi LOGO-3.png` as the file is.** There is no
  mask and no accent colour. It is the only logo asset drawn light-on-dark; the other logo
  files are black on transparent. `.wordmark__logo` crops the file's transparent margin
  with CSS. `public/brand/moslehi-mark.png` is no longer referenced.
- **Projects, design works and media are ordered by `year` DESC, then `sort_order`.** The
  change is in each repository's `list()`, so the public lists, the sitemap and the dashboard
  all share it. Before, the order was `sort_order` alone, which was import order, and 2026 work
  sat below 2016 work. Dragging in the dashboard still orders projects WITHIN a year:
  `planReorder` renumbers by position in this list. A drag across years is overruled by the
  year. `project-repository.test.ts` pins the order.

### The dashboard in English and Persian (2026-09-19)

This reverses prompt 6's "the interface language is English". The owner asked for Persian with
a switch. Everything is in `modules/dashboard/i18n/`.

- **The language is a COOKIE (`dashboard_locale`), not a URL segment.** The site refuses a
  cookie because its links are shared and crawled. The dashboard is private and has one user,
  and a segment would split it into `/en/dashboard` and `/fa/dashboard`. The switch
  (`DashboardLanguageSwitch`, the same `ds/TabSwitch` as the masthead) is a native form
  posting `setDashboardLocaleAction`. It sits in the shell header and on the sign-in page.
  The action checks no session, on purpose: it writes a preference on the caller's own browser.
- **The catalog is keyed by its ENGLISH (`i18n/fa.ts`), not by path.** Much of what the
  dashboard shows is English written by code it only displays: Zod messages, Server Action
  refusals, `mapError` defaults. Keying by that English translates them where they are
  shown (`ResultRegion`, `FormMessage`), with no schema or action edited. It also keeps
  admin strings out of the public client bundle. Messages carrying a value use `FA_PATTERNS`.
  **`__tests__/fa-coverage.test.ts` is the completeness check:** it scans every `tr('…')`
  literal, the data-driven labels and the schema messages. Add a string, add its Persian.
- **Server Components** call `getDashboardIntl()` (cookie, memoised per request) and pass
  `intl` down. **Client Components** call `useDashboardIntl()`. `DashboardIntlProvider` is
  mounted by the `(shell)` layout and the sign-in page.
- **`<html>` stays `lang="en" dir="ltr"` on the server.** A request read in the dashboard's
  ROOT layout has no Suspense boundary above it under Cache Components. The provider's wrapper
  carries the right `lang`/`dir` for first paint and mirrors them, plus
  `data-dashboard-locale`, onto `<html>`, so portalled dialogs follow. `globals.css` keys the
  Persian font on that attribute, with zero tracking and the nudged type scale. _(Corrected in
  prompt 17: this line said Vazirmatn, which was already stale — the font was Morabba from the
  same day. It is now **B Nazanin**, loaded by the dashboard layout with `preload: false`,
  with Futura Bk BT behind it for Latin runs.)_
- **`ds/UiText` is new.** It is an identity-by-default translator for the words the design
  system writes itself: `Label`'s "(required)", `FormMessage`, `ErrorState`. The public site
  mounts no provider, so it is unchanged.
- **Lists show the Persian title first** on a Persian screen, and taxonomy values by their
  Persian label (`termLabel`, `axisOptions(…, intl)`). Dates are Solar Hijri, in Tehran time
  (`intl.dateTime`), which replaced `lib/format-date.ts`. Latin-only inputs (slug, year,
  email, coordinates, a term's value) are `dir="ltr"`.
- **Digits written inside a message stay Latin** (`qeytarieh-08-residence`, `35.8112`): they
  are examples of what to type, and those inputs accept Latin digits only. Only numbers
  passed as `vars` are shaped into Persian digits.
- **Two error boundaries.** `dashboard/(shell)/error.tsx` is inside the provider and speaks
  the chosen language through `useUiText`. It stays off the module barrel, which re-exports
  `server-only` code. `(dashboard)/error.tsx` still catches the shell layout and the sign-in
  page, in English.
- **Not translated:** `StudioForm`, whose route is still hidden, and the "Loading" status in
  `(dashboard)/loading.tsx`. That file is a static Suspense fallback, so it cannot read the
  cookie; it says both words.
- Verified in a browser on a COPY of the live database: sign-in, overview, projects list,
  taxonomy, the edit form, Persian validation messages, the delete dialog, messages and index
  cards, switching back to English, and 390px in Persian. `lang`/`dir` were correct at each
  step, with no page errors and no sideways scroll.

## Type, themes and the scrollbar (prompt 17)

The site's owner wants it to read like pargar.studio: same type, same shapes, same spacing,
with every piece of this site's own content and layout kept. This is the first of three
prompts (17, 18, 19), and it changes only what the whole site shares: the English face, the
Persian face, a light and a dark theme, and the scrollbar. **No layout changed.** Tracking,
sizes and the fluid scale are untouched; only the FAMILY changed.

### 17.1 — English is Futura Bk BT

pargar.studio sets `'Futura Bk BT'` (Book) on `html` and `body`. The owner supplied the
licensed file. It arrived as `Futura Bk BT Book.woff2` and was renamed, not converted, to
`public/fonts/FuturaBkBT.woff2`. Nothing was downloaded from pargar.studio or a font site.

- **`common/styles/fonts.ts` exports `futura`**: `localFont`, weight 400, `display: 'swap'`,
  `variable: '--f-futura'`, and **`preload: true`**. That is right for this face and wrong for
  Persian: Futura is the primary face of every English page AND the Latin face inside Persian
  ones, so the preload the shared layout emits is never wasted. Next sends it as an HTTP
  `Link: rel=preload` header on both locales.
- **`futura.variable` is on `<html>` in BOTH locales**, and in the dashboard's root layout.
- **`--font-sans` (`@theme`) and `--f-sans` (`:root`) lead with `var(--f-futura, 'Futura Bk BT')`**,
  with the old geometric system stack kept behind it as the fallback.
- **So do `--font-serif` and `--f-serif`.** This goes further than the prompt's 4.1.4, and it
  follows from its goal and its verification step, which both require English BODY text to
  render in Futura. `panel.css` sets the reading copy (descriptions, bios, blurbs, the
  timeline; nine rules) in `--f-serif`. Before this change, `/en/projects/<slug>` body text
  measured as Noto Serif on the test machine. pargar.studio uses one face everywhere, and the
  Persian stacks already pointed both tokens at one face. The token keeps its name because
  `panel.css` reads it by name. Italic text (`panel.css:448`) is synthesized: there is no
  Futura italic file.
- Measured with `CSS.getPlatformFontsForNode` on a production build: every English node
  checked renders in `Futura Bk BT` (web font), prose included.

### ~~17.2 — Persian is B Nazanin~~ REVERSED IN PROMPT 20

Morabba (which had replaced Vazirmatn on 2026-09-19) is gone. The nine `Morabba-*.woff2`
files are deleted, and `grep -rni morabba src public` returns nothing. The owner supplied
`B-Nazanin.woff2`, renamed to `public/fonts/BNazanin.woff2`.

- **`bNazanin`**: the loading options Morabba had (`display: 'swap'`, **`preload: false`**,
  one variable, `--f-bnazanin`), and one addition, below. The variable is still on the
  Persian `<html>` only, so `/en` makes no B Nazanin request (measured: zero).
- **REGULAR ONLY. The prompt expected a Bold file too, and none was supplied.** Nothing on the
  public site asks for bold, and `base.css` sets `font-synthesis-weight: none` there, so
  nothing renders differently. Add the file as a second `src` entry at weight 700 if one
  arrives.
- **What the file covers**, read with `fc-query`: the Arabic block plus پ چ ژ گ ک ی, Persian
  and Arabic-Indic digits, ZWNJ, Latin digits and basic punctuation. **It has no Latin
  letters.**
- **THE PERSIAN STACK HAS FUTURA SECOND, which the prompt's literal stack (4.2.3) did not.**
  In `i18n.css` and `globals.css` the order is now B Nazanin (the variable, then the bare
  `'B Nazanin'`), then `var(--f-futura, 'Futura Bk BT')`, then `'IRANSansX'` onward. Without
  Futura there, a Latin run on a Persian page would never reach it, and the goal says it
  should.
- **`adjustFontFallback: false` on `bNazanin`**, for the same reason. By default next/font
  folds a size-adjusted local **Arial** into the variable (`'bNazanin', 'bNazanin Fallback'`).
  Arial has Latin letters, so every Latin run would stop there, one step before Futura. The
  cost is that Persian swaps from an unadjusted fallback: a small reflow on a 20KB file.
  Measured on `/fa/projects/adib-apartment`: `۱۰۴ m²` renders as Futura ×2 + B Nazanin ×4.
- **The Persian size nudge was NOT retuned** (see decision ii below).

### 17.3 — A light theme and a dark theme

**THE MECHANISM.** The theme is an attribute on `<html>`, `data-theme="light" | "dark"`. CSS
keys ONLY on `html[data-theme='light']`; dark stays the `:root` default. **There is no
`prefers-color-scheme` query in any stylesheet.** The OS preference is turned into a concrete
attribute by a script, and that is what keeps the dashboard dark: its root layout never runs
the script, so its `<html>` never matches the light block, whatever the OS says. Measured
with a light OS and `theme=light` stored: `/dashboard/login` had no `data-theme`, a
`#0a0a0a` body, `color-scheme: dark`, and Futura.

**THE SCRIPT.** `THEME_SCRIPT` in `common/lib/theme/theme-script.ts` runs inline in `<head>`
(`app/[locale]/layout.tsx`). It reads `localStorage["theme"]` inside `try/catch`, because
private windows throw. Without a stored value it falls back to
`matchMedia('(prefers-color-scheme: light)')`, then sets `document.documentElement.dataset.theme`.

- The key and the media query are module constants shared with the switch. `resolveTheme` is
  the same rule as a function, and `__tests__/theme-script.test.ts` evaluates the STRING
  against the function's cases so the two cannot drift.
- **`suppressHydrationWarning` is on `<html>` and nowhere else.** `data-theme` is the one
  attribute the server cannot know.
- **No cookie, no `headers()`.** Under Cache Components, either would turn every prerendered
  page dynamic. The build's prerender manifest is IDENTICAL, route for route, to the build
  from before this prompt.
- **No CSP is configured** (`next.config.ts` and `src/proxy.ts` have no
  `content-security`/`script-src`/`nonce`), so the inline script needs no nonce. **If a CSP is
  ever added, this script needs a nonce or a hash, or the theme silently stops applying.**
- **No flash, measured.** Headless Chromium on Slow 4G was screencast with a light choice
  stored on a dark OS, and the other two combinations. Every page frame was the right
  canvas colour. The only other frame was `about:blank` before the response arrived, which
  Chrome itself paints dark on a dark OS.

**THE SWITCH.** `layout/ThemeSwitch.tsx`, the one new client leaf, sits in the masthead
before `LanguageSwitch`. `ThemeSwitch` takes `ms-auto`, the language switch `ms-2`, so the
language switch stays outermost in both directions.

- It is **`ds/TabSwitch`, extended rather than forked**: `TabSwitchItem` has a new
  `announce="pressed"` mode. Items are real `<button>`s with `aria-pressed` true/false, and
  none carries `aria-current`, because a theme is not a page. The default mode is unchanged
  for the two language switches.
- It READS the attribute through `useSyncExternalStore` with a `null` server snapshot, so the
  server HTML has no segment filled and the right one fills on hydration. The PAGE is the
  right theme from the first frame; only the switch's fill waits.
- A press sets the attribute and `localStorage`. **The OS preference is followed live only
  until the visitor chooses**, and ignored after. A `storage` listener applies a choice made
  in another tab.
- A `useLayoutEffect` re-applies the theme if the attribute is missing at mount, because
  React's dev Strict Mode remount resets `<html>` attributes. It does nothing in production.
- **Its padding is in `route.css`** (`.theme-switch button`). `base.css`'s unlayered
  `button { padding: 0; font: inherit }` beats `px-2.5 leading-none`, the same wall 16.1 and
  16.6 hit. The colour needs nothing: `TabSwitch` paints the wrapping span.
- Labels: `ui.theme`, `ui.themeLight`, `ui.themeDark` (fa: پوسته، روشن، تیره).

**THE TOKENS** are in one `html[data-theme='light']` block in `globals.css`, redefining BOTH
names of every colour token. Ratios are on the light `--s-0`, `#f7f7f5`. **The surfaces, `--t-lo`,
the rules and `--danger` were re-tinted in prompt 36** (struck through below; the current values
are in that prompt's section):

| token                    | light                                         | ratio                   | note                                           |
| ------------------------ | --------------------------------------------- | ----------------------- | ---------------------------------------------- |
| `--s-0 … --s-4`          | ~~`#f7f7f5 #f0f0ed #e8e8e4 #e0e0db #d6d6d0`~~ | —                       | as proposed; sage since prompt 36              |
| `--t-hi / md / lo / xlo` | `#111111 #3d3d3d` ~~`#555555`~~ `#666666`     | 17.6 / 10.1 / 6.9 / 5.3 | as proposed; all AA; `--t-lo` #4f4f4f (36)     |
| `--a-1`                  | **`#262922`**                                 | 13.8                    | NOT the proposed `#4f5249`; see decision iii   |
| `--a-2`                  | **`#4a4e44`**                                 | 7.9                     | NOT the proposed `#6d7167`                     |
| `--rule / -md / -hi`     | ~~`rgba(10,10,10, .09 / .16 / .34)`~~         | —                       | as proposed; sage ink since prompt 36          |
| `--danger`               | ~~**`#9a4225`**~~                             | 6.2 (4.5 on `--s-4`)    | the dark `#d97757` is 2.9:1 here; #8c3a1f (36) |
| `--danger-quiet`         | `#f6e4dc`                                     | —                       | a pale clay under the light danger             |
| `--row-hover`            | `rgba(10,10,10,.03)`                          | —                       | NEW token; see below                           |

**DARK BY DECLARATION, NOT BY TOKEN. Each place, and what was done:**

- **The viewport:** `colorScheme: 'light dark'`, and `themeColor` in the two-entry media form
  (`#0a0a0a` / `#f7f7f5`). It is the one sanctioned colour literal outside `globals.css`, and
  a comment says each value must equal `--s-0`. **The meta follows the OS, not the switch.**
  A visitor who picks Light on a dark OS gets dark browser chrome on mobile.
- **`color-scheme`**: `dark` on `html` as before, and `light` inside the light block.
- **The logo:** LOGO-3 is a white "M" on a black tile. `Moslehi LOGO-2.png` is the same mark
  and the same 313px tile in dark ink, with the "M" knocked out to transparent. LOGO.png and
  LOGO-1 are the wordmark with "osleh", a different crop. Both tiles are rendered, and
  `route.css` shows one per theme; there is no JavaScript swap. **LOGO-2 has its own crop:**
  its tile is at (72, 80) in 454 × 495, where LOGO-3's is at (39, 65) in 457 × 468.
- **The scrims:** `panel.css:186`, `:577` and `shell.css:166` darken a photograph, which looks
  the same in both themes, so they are left alone. The row hover (`panel.css:440`) is
  invisible on paper, so it is restated in `route.css` under the light theme through the new
  `--row-hover` token, whose dark value is that literal. `panel.css` is not edited.
- **THE BAND CAPTION — found by eye, not in the prompt's list.** `.band__k` / `.band__v` sit
  on the `:577` scrim coloured `--a-1` / `--t-hi`, which in the light theme is dark text on
  a dark scrim (`/contact`, `/studio`). Two new tokens, `--t-on-image` and `--a-on-image`,
  hold the dark theme's values and are deliberately NOT redefined for light. `route.css`
  points the caption at them under the light theme.
- **The cursor** is unchanged: `mix-blend-mode: difference` inverts it on paper, and it was
  checked by eye in the lightbox. **The lightbox** is unchanged: every colour is a `var(--…)`,
  and it opens with a paper backdrop.
- **Literals the colour grep still finds, and why each stays:** the `chrome.css` cursor
  (`#fff`, blended); `shadow-black/60` and `/40` in `variants/dialog.ts` and `_shared.ts`
  (a shadow is dark in both themes, and neither is on a public page); a comment in
  `variants/table.ts` (the dashboard, dark only); and the viewport values above.

### 17.4 — A hairline scrollbar everywhere

`base.css`'s `.scroll-host` hairline (3px) matched nothing, because no element carries the
class. Every real scroller showed the browser default: `.route__main` above 900px, `.route`
below it, `.route__rail`, the document and the dashboard's panes. `globals.css`, which both
root layouts import, now styles `::-webkit-scrollbar` globally: 3px, a transparent track, a
`--rule-md` thumb turning `--rule-hi` on hover, radius 0. `.scroll-host` stays in `base.css`
(it is a port), with a comment in `globals.css` saying the global rule supersedes it.

- **THE CHROMIUM TRAP.** Chromium 121+ ignores every `::-webkit-scrollbar` rule on an element
  that has `scrollbar-width` or `scrollbar-color`, and its `thin` is about 11px. So the
  standard properties are ONLY inside `@supports not selector(::-webkit-scrollbar)`, which
  means Firefox, where `thin` is the thinnest bar there is. Setting them unguarded would
  give Chrome back the fat bar.
- There is no auto-hide and no scrollbar library (pargar uses mCustomScrollbar).
- Measured: Chromium 3px on `.route__main` at 1440 and on `.route` at 375, with computed
  `scrollbar-width: auto`, which proves the guard holds. Firefox 156 at 1440: `thin` (6px),
  hairline colour. **Playwright hides scrollbars by default** (`--hide-scrollbars` in
  Chromium; the same in its Firefox), so any scrollbar measurement there reads 0 until that
  default is removed.

### The decisions

- **(i) Two segments, Light and Dark.** Recommended, chosen. The brief names two modes, and
  the OS is still honoured until the visitor chooses.
- **(ii) The Persian size nudge is left as it was, OPEN FOR THE OWNER.** B Nazanin is a naskh
  face and sets visibly smaller and lighter than Morabba at the same tokens. Compared by
  screenshot on `/fa` and `/fa/projects/adib-apartment`: the prose and titles read
  comfortably, and the spec keys (`--t-xlo`) and spec values are at the small edge. If the
  owner wants parity, the lever is the four `--fs-*` overrides in `i18n.css` and their
  `--text-fs-*` twins in `globals.css`.
- **(iii) The accent stays grey, with the business card's sage cast, and does not invert to
  near-black, as recommended. But not at the proposed value.** `#4f5249` (7.4:1) failed the
  rule the dark ramp records: an active state reads by lightness, beyond `--t-md`. The filter
  option goes rest `--t-lo` → hover `--t-md` → active `--a-1`. At 7.4:1 against `--t-md`'s
  10.1:1, the active option would have been fainter than its own hover and barely darker
  than rest. `--a-1` is `#262922` (L* 16 against `--t-md`'s 26, mirroring 80 against 67 in
  the dark theme), and `--a-2` is `#4a4e44`, between `--t-md` and `--t-lo` as in the dark
  theme. ~~"Black, white and one grey" still holds in both themes.~~ (Sage since prompt 36.)
- **Assumptions confirmed:** licensed files supplied (with Bold missing, above); only the
  public site has a light theme; the first visit follows the OS and a choice overrides it.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass. The build
  generated **126** static pages and a prerender manifest identical to the pre-change
  build's. The prompt's "163" is a count from a larger database; the routes did not change.
- In a production build, on Chromium: the font requests per locale and the rendered faces
  (above); the first visit on a light and on a dark OS; a choice surviving reload in both
  directions; the OS followed live before a choice and ignored after; the switch's
  `aria-pressed` after hydration; the theme surviving a language switch; the Slow 4G frames;
  light mode on `/en`, `/en/projects`, a project, `/en/design`, `/en/media`, `/en/about`,
  `/en/contact`, `/fa` and a Persian project, at 1440; `/en/projects` and `/fa/projects` at
  375; the lightbox; `/dashboard/login` under a light OS.
- **Not verified:** the dashboard's authenticated panes (only sign-in was opened); Firefox at
  375 (its window did not resize over WebDriver BiDi, so only the computed `thin` was
  read); Safari; a real phone's `theme-color`. Photographs are missing on the test machine
  (the uploads directory is absent), so every frame showed the broken-image state in both
  themes.
- **Harmless and pre-existing:** after a soft navigation the previous route stays mounted
  and hidden, so for a while there are two masthead switches in the DOM. They read the same
  attribute and cannot disagree.

## Pargar's margins, two-up cards and true aspect ratios (prompt 18)

The owner wants the site to read like https://pargar.studio/ in shape and spacing while
keeping every piece of its own content. Prompt 17 did type, themes and the scrollbar; this
one did the shell's margins, the list cards on `/projects`, `/design` and `/media`, and how
every photograph on those three sections is framed. Prompt 19 does the order of blocks on a
detail page and the lightbox. Three commits, one per change, plus this record.

```
  src/app/globals.css                                    --head-h, --foot-h, --stage-x, the card tokens
  src/common/styles/route.css                            EVERY css change (the ports are untouched)
  src/common/components/collection/CardFacts.tsx         new — pargar's bullet-less fact list
  src/common/components/collection/CardPlate.tsx         three branches: measured, unmeasured, placeholder
  src/common/components/collection/DetailPlates.tsx      the justified row, `--ar`, per-plate `sizes`
  src/common/components/collection/GalleryBand.tsx       CSS columns, natural-ratio figures
  src/common/components/collection/GridSkeleton.tsx      the split card, 8:5 frames
  src/modules/{projects,design,media}/components/*Card.tsx   text half first, then the picture
  src/modules/projects/components/ProjectsScreenSkeleton.tsx
  src/common/schemas/image.ts                            LocaleImage.width / height (nullable)
  src/common/services/upload-store.ts                    readStoredImageSize
  src/common/services/image-sizes.ts                     new — withImageSizes / withCoverSizes
  src/common/services/{project,design-work,media}-service.ts   call it inside 'use cache'
  src/common/lib/images/sniff.ts                         jpegOrientation, displayedSize
  src/common/constants/uploads.ts                        PLACEHOLDER_IMAGE_SIZE
```

**`shell.css`, `panel.css`, `chrome.css`, `base.css` and `i18n.css` are byte-identical.**
Every rule is in `route.css`, after `panel.css` and before `i18n.css`, winning on source
order. No `!important`, no `[dir="rtl"]` rule, no colour, radius, duration or z-index literal
outside `globals.css`, and the only inline style is `--ar` on a detail plate.

### 18.1 — the shell has pargar's margins, on EVERY page

Pargar's `assets/css/style.css`: container `padding: 0 9.5%`, header 15vh, columns 78vh,
footer 7vh at ≥992px; `0 8vw`, 10vh and 5vh below. Those are now `--stage-x`, `--head-h`
and `--foot-h` in `globals.css` (a `max-width: 991.98px` block switches them), and
`route.css` restates `.stage { --shell-x: var(--stage-x) }`. `vw`, not `%`: the stage is
`position: fixed; inset: 0`, so they are the same number, and `vw` does not depend on the
containing block. The heights keep rem floors with `max()` (`4.5rem` / `3rem` wide, `3.75rem`
/ `2.5rem` narrow) so a short landscape phone does not squash the logo. The coarse-pointer
`--head-h: 3.75rem` override is gone: the masthead follows the width like pargar's, and
3.75rem survives as the narrow floor.

**THE GUTTER CHANGE IS SITE-WIDE, AND THAT IS DELIBERATE.** `.stage` is one element for the
whole public site (`[locale]/(site)/layout.tsx` renders masthead, page and footer inside
`<Stage>`), so the margins of `/projects`, every detail page, `/about` and `/contact` moved
too. That is what pargar does, and doing it for `/` alone would make the masthead jump
sideways on every navigation out of the index. The narrow-screen drawer
(`.raildrawer { inset-block: var(--head-h) var(--foot-h) }`) reads the same tokens and still
spans exactly the content region.

**The column pictures are inset and contained.** Pargar's hover image is `width: 90%; left:
5%; background-size: contain`. `.col__art { inset-inline: 5% }` and `.col__photo {
object-fit: contain }`. The rules (`.col__rule`, `.cols::after`) stay on the column edges.
Measured at 1440: art 11.7px in from each rule of a 233px column, both locales.

**The vignette had to be restated, and the prompt's "check it" is why.** `shell.css:158-167`
darkens `.col__art::after` with `rgba(12, 11, 10, 0.62)`. It follows the art to its inset box,
and over a CONTAINED photograph that box is mostly empty: on the light theme it painted a grey
panel with a hard edge 5% in from each rule. `route.css` restates it with
`color-mix(in srgb, var(--s-0) 62%, transparent)`, the same colour on the dark theme (the
literal WAS the old canvas) and canvas-over-canvas on the light one. Sampled from screenshots:
the art box differs from the column around it by 1–2 levels of 255 in both themes. No line.

**The gutter exposed a masthead overflow, fixed here.** `.stage` declares rows only, so its
one column was an implicit `auto` track sized to its widest child's min-content. On a phone
that is the masthead: logo + name (149px), theme switch (106px), language switch (88px) =
343px of `nowrap` content, in the 315px that 8vw leaves at 375px. Measured on `/en` at
375 × 667: the whole page ran 27px into the right gutter, 3px from the edge (7px with the old
~20px gutter, so it predates this prompt). `.stage { grid-template-columns: minmax(0, 1fr) }`
pins the column, and below 992px `.wordmark { white-space: normal }` lets "MOSLEHI FARD"
break onto two lines when the row has no room. After: the content is exactly 30px from both
edges at 375 in both locales.

**Rows, measured, not added.** Below 860px the columns stack and `.col { flex: 1 1 20% }`
divides the rest: 17vh at 768 × 1024, 16.8vh at 375 × 667 (the footer's 2.5rem floor takes
the difference). Pargar's is 17vh, and the prompt's floor was 15vh. No rule needed.

### 18.2 — two cards a row, split text | picture

Pargar's `/projects` is `.each-project.col-md-6 > .row > .project-desc.col-6 +
.project-image.col-6`. `.grid` is restated in `route.css`: `repeat(2, minmax(0, 1fr))`, 2vw
between columns, `max(1.2vw, 0.75rem)` between rows, one column below 768px, `align-items:
start`. The unconditional rule also beats `panel.css`'s `≤860px` auto-fill rule on source
order. The row gap's 0.75rem floor is ours: pargar's 1.2vw is 4.5px on a phone and one card
a row read as one block. It only binds below 1000px.

Each `.card` is a two-column grid (`minmax(0, 1fr)` twice, `--card-split: 1.5rem` apart). The
body is FIRST in source order and the frame second, so the text is on the left in `/en` and
the right in `/fa` with no RTL rule. The body is a `<div>` now, because it holds a `<ul>`.

- **Projects:** title, then type, status, scale, year, one a line. That is pargar's list and
  its order. The old "year beside the title, type — status under it" is gone. UNCHANGED —
  `/projects` keeps this split card exactly (prompt 25, A1).
- ~~**Design:** title, category, status, year, then the blurb (`.card__note`) under the
  list.~~ REVERSED IN PROMPT 25 for design: the card is pargar's picture-then-title tile, no
  facts and no blurb on the card at all. See "Pargar's tiles on /design and /media".
- ~~**Media:** title, outlet (`<Lat auto>`, as before), kind, year, then the blurb. A media
  entry has no status and no scale, so the outlet leads.~~ REVERSED IN PROMPT 25 for media,
  the same way as design, above.
- **`CardFacts`** (new, `collection/`) renders the list for all three and drops a fact that
  comes out empty, so a record with no type has no blank line. Still true for `/projects`
  only since prompt 25 — `DesignCard` and `MediaCard` no longer call it.
- **Type:** title `--fs-md` in `--t-hi` (pargar's titles are white), `--card-title-gap`
  below it (1vw, 0.9vw from 992 to 1199px); the list `--fs-sm` in `--t-lo`, `--fs-xs` from
  992 to 1199px (pargar's 0.8rem → 0.7rem). Uppercase and tracking are `panel.css`'s. A word
  longer than its half gets `hyphens: auto` before `overflow-wrap: anywhere`.
- **New class names**, `.card__list` / `.card__li`. `.card__meta` and `.card__year` are no
  longer rendered; their rules stay in `panel.css`, which is a port.
- **`contain-intrinsic-size: auto 9rem`**, re-measured at 1440: a card is 402px, its frame
  189px wide, 118px tall for the placeholder, 127px for a 3:2 photograph, 282px for a 2:3
  portrait, beside 117–162px of text.
- **Skeletons** follow `.grid` with nothing of their own and now draw the split card with an
  8:5 frame, the placeholder's shape.
- **`CardPlate`'s `sizes`** is re-derived band by band in its header: `(max-width: 767px)
42vw, (max-width: 900px) 21vw, (max-width: 991px) 13vw, 15vw`. At 1440 a frame is 188.8px
  = 14.5vw − 1.25rem.

### 18.3 — a portrait photograph is shown as a portrait

**The finding.** Every frame on these three sections was a fixed box with the photograph
cropped to cover it: `.card__frame` 4:3, `.detail__plate` 4:3 (3:2 alone), `.gband__f` 4:3,
all `object-fit: cover`. A portrait was rendered as a landscape slice of itself. That was a
recorded decision (`image.ts`: "every render box in this design is a fixed-aspect frame … so
no render needs an intrinsic size"), and **this REVERSES it for projects, design and media.**
It is struck through in `image.ts` and in "`fill`, not intrinsic dimensions" above.

**The data: read from the file, in the cached service.**

- `upload-store.ts` gained `readStoredImageSize(path)`. The path goes through
  `resolveStoredPath` (the traversal defence, the symlink check and the extension
  allowlist are `/api/media`'s), only the first `SNIFF_BYTES` are read, and every failure
  (missing, unreadable, a directory, an unknown format, a path that escapes) is `null`. The
  `open()` carries `turbopackIgnore` for the reason `openStoredImage` records.
- **It returns the DISPLAYED size, not the frame's.** A phone stores a portrait as a
  landscape frame plus EXIF orientation 6; the browser and the optimizer
  (`image-optimizer.js` calls sharp's `.rotate()`) both show it upright. So `sniff.ts`
  gained `jpegOrientation` (a bounds-checked walk to IFD0's `0x0112`, both byte orders) and
  `displayedSize`, which turns the size a quarter for orientations 5–8. The prompt asked for
  `sniffImage`'s width/height; without this, exactly the photographs this prompt is about
  would be reserved as landscape boxes. `/api/uploads` still reports the raw frame, which is
  what its decompression-bomb cap is about.
- `LocaleImage` gained `width: number | null` and `height: number | null`. `toLocaleImage`
  and `toLocaleGallery` stay pure and synchronous and always answer `null`.
- `common/services/image-sizes.ts` fills them in: `withImageSizes(record)` for a detail
  record (cover + gallery), `withCoverSizes(records)` for a list (covers only, because the
  grids render nothing else). ONE helper for all three services. Every read starts at once
  (`Promise.all`), never a loop of awaits; a unit test pins that all reads have started
  before any resolves.
- `listProjects` / `getProject`, `listDesignWorks` / `getDesignWork` and `listMedia` /
  `getMediaEntry` call it **inside** their existing `'use cache'` + `cacheLife('max')`
  functions. So each file is read once per cache entry, per locale, and again only when a
  dashboard save purges the tag, which is the same purge that refreshes the record whose
  picture changed. No new tag. The cost is one `open` + one 128KB read per cover on a cold
  list (32 covers in the dev database today), paid at build time for the prerendered pages.
- **A copy of the database with no upload volume (a dev machine, CI's fixture) has no files,
  so every size is `null`,** and the build does not fail: verified by building against CI's
  fixture with an empty `UPLOAD_DIR`.

**Rendering, three branches everywhere:**

|              | Size known                                                            | Size unknown (`null`)                               | Placeholder             |
| ------------ | --------------------------------------------------------------------- | --------------------------------------------------- | ----------------------- |
| Card         | `width`/`height`, no `fill`; `.card__frame--natural` releases the 4:3 | 4:3 frame, `fill`, `contain`                        | 1080 × 675, `--natural` |
| Detail plate | `--ar: w / h` on the plate; image fills it exactly                    | fallback `4 / 3` (`3 / 2` alone), `fill`, `contain` | `--ar: 1080 / 675`      |
| Band figure  | `.gband__f--natural`, image in flow at `height: auto`                 | 4:3 frame, `fill`, `contain`                        | n/a (no band)           |

- **The detail head is a justified row** (decision iii): `flex: calc(var(--ar)) 1 0` plus
  `aspect-ratio: var(--ar)` gives every plate the same height and each the width its ratio
  needs, so nothing is cropped or letterboxed. One plate is capped at `min(100%, 80vh ×
ratio)`. Below 900px they stack, full width, each at its ratio. `panel.css`'s `2fr 1fr`
  and spanning first plate are inert under `display: flex`. `sizes` is exact per plate,
  because the ratios are known on the server: `content × rᵢ / Σr` (81vw at ≥992px, 84vw
  below), and the solo plate's 80vh cap is a `min-aspect-ratio` condition.
- **The band is CSS columns**, `columns: 2 18rem` with `break-inside: avoid`, one column
  below 700px. A measured figure's `LightboxTrigger` is put back in flow
  (`.gband__f--natural > button { position: relative }`): its variant is `absolute inset-0`,
  right for a frame with a size of its own and wrong for a figure sized by its content.
- **Columns flow down, then across, and that is accepted.** The lightbox orders by document
  order (16.2), so "next" from the foot of column one is the head of column two. Measured:
  the first band photograph opens as "4 of 13" and "next" is the one below it.
- **The five index columns** need no size: `contain` reads the natural ratio as it loads.

**A PORTRAIT CARD COVER IS CROPPED AGAIN, ON THE GRID ONLY, AS OF PROMPT 20.** The reversal
above still stands for `DetailPlates` and `GalleryBand` — a detail page and the gallery band
still show a portrait as a portrait — but `CardPlate` gained a fourth branch: a measured
photograph with `height > width` now renders `.card__frame card__frame--crop` (the fixed
4:3 frame, `fill`, `object-fit: cover`) instead of `--natural`, at the owner's request. It is
a NARROWER reversal than the one prompt 17 struck through in `image.ts`, not a return to it:
only the three grids crop a portrait cover; every other render box in this design still
follows the photograph. See "Index cards, Morabba, the primary grey and single-button
toggles" below.

### The decisions

- **(i) Sizes are read from the file in the cached service, not stored in columns.** As
  recommended. No migration, no backfill, it covers every existing upload, and `cacheLife('max')`
  makes the read once per entry. **Switch to width/height columns** (plus a migration and a
  backfill from the files) **the day uploads move off local disk** (`NEXT_PUBLIC_MEDIA_URL`,
  "`NEXT_PUBLIC_MEDIA_URL` stays unset" above): a remote object store turns a 128KB header
  read into a network round trip per picture per cache miss.
- **(ii) This site's hover stays; pargar's 0.3 → 0.7 opacity was not implemented.** As
  recommended. A 0.3 photograph on prompt 17's light theme reads as disabled. The frame's
  exposure change (`panel.css:160-168`) and the image's `scale(1.04)` → `scale(1)` stand.
  Implement pargar's only if the owner asks again after seeing this.
- **(iii) The detail head is a justified row,** not three equal columns with `contain`. As
  recommended. It is the only option where no plate is letterboxed.
- **Assumptions, all taken as written:** the "landing padding" is the whole stage (above);
  "two cards in each line" is ≥768px, and a phone shows one card per row, still split; the
  media card's first fact is its outlet.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (57 files,
  637 tests). The build also passes against CI's fixture (`scripts/ci-fixture.ts`) with an
  empty `UPLOAD_DIR`, which is the all-`null` path.
- **There are no uploaded files on this machine** (`UPLOAD_DIR` in `.env.local` does not
  exist, and the deployed host does not resolve from here). So the browser checks ran
  against a COPY of the dev database and a scratch upload directory holding generated
  photographs, 57 files written at the paths the copy references: portraits, landscapes,
  squares, a 2.1:1, and a JPEG stored 1800 × 1200 with EXIF orientation 6. Each had a red
  border at its edge, so a crop would show. Three design works and three media entries were
  added to the copy (one media entry with no cover). Nothing touched `kavan.db`.
- Headless Chromium over CDP, the dev server, `/en` and `/fa`, light and dark:
  - `/` at 1440, 1024, 768, 375: gutter 136.8 / 97.3 / 61.4 / 30px (9.5vw, 9.5vw, 8vw, 8vw);
    head 15vh, 15vh, 10vh, 10vh; foot 7vh, 7vh, 5vh, 6vh (the 2.5rem floor); columns 78vh;
    stacked rows 17vh and 16.8vh. A hovered column's photograph sits 5% in from both rules,
    `contain`, uncropped, in both locales. (Headless Chromium reports `hover: none`, which
    hides the art; `--blink-settings=primaryHoverType=2,…` gave it a real hover.)
  - `/en/projects` at 1440, 1024, 768: two cards a row, text left, then type, status,
    scale and year one per line; `/fa/projects` text right with Persian terms; 375: one a row,
    still split. `/en/design` and `/en/media` the same with the blurb under the list, and
    `/fa` for both.
  - A portrait cover is a 189 × 282 frame (0.669) on the card, a 0.667 plate in the detail
    head, and a 0.667 figure in the band; a landscape stays 1.5. The EXIF-rotated JPEG, as a
    design cover, renders as 1200 × 1800. The media entry with no cover shows the placeholder
    at 1080 × 675 (1.59). An unmeasured plate (a gallery path whose file is missing) falls
    back to a 4:3 frame with `fill`.
  - The reveal opens a portrait card (`clip-path: inset(0px)`).
  - CLS ≤ 0.0006 on every page measured, all of it from the footer clock and the preloader,
    none from a card, plate or figure.
  - `scrollWidth === innerWidth` at every width measured, in both locales.
  - The lightbox opens from a head plate ("1 of 13") and from a band photograph ("4 of 13"),
    and "next" follows document order.
- **Not verified:** real photographs from the live site (none reachable); Safari and Firefox;
  a real phone; the Performance panel's own CLS readout (a `PerformanceObserver` for
  `layout-shift` was used instead, which is the same data).
- **Seen, not fixed (outside this prompt's scope):**
  - **At 320px the masthead still overhangs the right gutter by about 27px.** The name
    already wraps; the two switches alone are 194px. 375 is clean. The fix belongs to the
    masthead (a narrower switch, or the switches on their own row), not to the gutter.
  - `ColumnShell`'s `sizes` (`20vw`) is now looser than the column: 16.2vw of stage, 14.6vw
    of art. It over-hints, which only costs bytes; the file was out of scope unless its
    markup had to change.
  - **CI cannot pass as written:** `.github/workflows/ci.yml` sets no `UPLOAD_DIR`, and
    `server-env.ts` requires it at import, so the fixture step throws "Invalid server
    environment variables: UPLOAD_DIR". Reproduced here. It predates this prompt (the key
    arrived in prompt 10; the workflow is prompt 7's). The fix is one line in the job's
    `env:`, an absolute path to an empty directory.
  - The standalone trace lists `src/common/services/*.ts` for the three public section
    routes now, as it already did for `/api/media`, `/api/session` and the dashboard.
    Standalone output is the union of every trace, so its size is unchanged.

## Detail order and the viewer's sidebar (prompt 19)

The last of the three pargar.studio prompts (17, 18, 19). The owner wants the site to read
like https://pargar.studio/ with all of this site's own content kept. This one changed the
detail pages of `/projects`, `/design` and `/media` in two ways: the ORDER of their blocks,
and what the photograph viewer shows on a large screen. Three commits (detail order, the
viewer's sidebar, the grid view) and this record.

```
  src/modules/{projects,design,media}/components/*Detail.tsx   the new order; one LightboxAside each
  src/modules/{projects,design,media}/components/*Facts.tsx    new — the one facts list per module
  src/common/components/lightbox/LightboxAside.tsx             new — a page registers its sidebar
  src/common/components/lightbox/LightboxSide.tsx              new — the rail and the panel, in the portal
  src/common/components/lightbox/LightboxGrid.tsx              new — every photograph, as thumbnails
  src/common/components/lightbox/LightboxFold.tsx              new — the More / Less toggle
  src/common/components/lightbox/side-context.ts               new — what the sidebar reads from the group
  src/common/components/lightbox/LightboxGroup.tsx             the aside, the view, the controlled index
  src/common/icons/outline/{Details,Grid}.tsx                  new — the rail's two icons
  src/common/styles/route.css                                  every CSS change (the ports are untouched)
  src/app/[locale]/(site)/layout.tsx                           `sideLabels` for the rail
```

### 19.1 — the detail order, and why nothing was removed

Every project, design and media detail page now reads: back link, title (with what each
already showed under it), the DESCRIPTION, the first three photographs, the facts TABLE, then
the rest of the photographs.

- ~~**Projects and design:** title, blurb, description (`.prose`), `DetailPlates`, facts,
  `GalleryBand`.~~ **Design** still reads this way (its order is the owner's since prompt 28).
  **Projects** read title, blurb, facts, ONE plate, description, band since prompt 32 — see
  "Project page order and the desktop viewer entry (prompt 32)"; this order is archived in
  `ProjectDetailClassic`.
- **Media:** eyebrow, title, the excerpt quote, then the note (its "media.note" heading and its
  `.prose`, in `.detail__note`), `DetailPlates`, facts, the related-project block (heading and
  link, in `.detail__related`), `GalleryBand`.
- **Nothing shown before is gone.** The owner's words were "title, description, 3 images,
  then the table and other images", and they also said no explanation is to be removed, so
  the blurb (projects, design) and the eyebrow and quote (media) stay directly under the title
  rather than being read as "not the description" and dropped.
- **`.detail__cols` no longer wraps anything on these pages.** The wrapper was removed, not
  left as a one-child grid. Its rule is still in `panel.css`, a port.
- **The measure.** The description is now full content width under the title, and `.prose`
  has no max-width: at 1440px a line ran past 100 characters. `route.css` gives
  `.detail > .prose`, `.detail > .spec`, `.detail__note` and `.detail__related`
  `max-inline-size: 68ch`, with `font-size: var(--fs-md)` so `ch` means the same on the
  table as on the prose (the table's rows set their own type; that `font-size` sizes no
  text). Measured at 1440: 562px for both the description and the table, 478px on `/fa`.
- **`HEAD_PLATE_COUNT` and the lightbox order are unchanged.** ~~The head still takes three and
  `GalleryBand` gets `images.slice(HEAD_PLATE_COUNT)`;~~ (design and media still do; the project
  page's head takes ONE since prompt 32, `PROJECT_HEAD_PLATES`) the viewer orders by document
  order (16.2), and the plates still come before the band.
- **`ProjectFacts`, `DesignFacts`, `MediaFacts`** (one per module, Server Components) hold each
  page's `SpecRow` list, because the viewer's sidebar prints the same list. The page and the
  sidebar render the SAME element; the rows exist once. The design and media components keep
  rendering their custom `facts` pairs from the record (both halves are translated).

### 19.2 — the viewer's sidebar at ≥1280px

At 80rem (Tailwind's `xl`) and wider, opening a photograph on one of those three pages opens
the viewer with pargar's layout: an icon rail and a sidebar at the inline START (left on `/en`,
right on `/fa`, by logical properties alone), with the photograph contained in the rest.
Below 80rem, and on every other surface, the viewer is what it was.

**THE REGISTRATION CONTRACT (`LightboxAside`).** `LightboxGroup` lives in the site LAYOUT and
knows nothing about the record, so each detail page renders one `LightboxAside`. It is a
client leaf that renders NOTHING in place, and on mount registers its content with
`LightboxContext.registerAside` (a new member; `register` and `open` are unchanged).

- It takes `title`, `facts` (the page's own `XFacts` element), `moreLabel` / `lessLabel`, and
  `children` (the page's own description paragraphs). The facts and the description arrive
  server-rendered and opaque, so the sidebar holds no hand-written copy of either. **This is
  slightly wider than the prompt's sketch** (`<LightboxAside title>` around an `<h2>`, the
  facts and a `.prose`): the aside builds the heading, the More/Less fold and the `.prose`
  wrapper itself, so the three pages cannot build them three different ways.
- **One sidebar at a time. The last mount wins, and an unmount clears only its own**
  (`setAside(current => current === entry ? null : current)`), so the page that is leaving
  cannot clear the one arriving. Soft navigation was checked in the browser: project → studio,
  then a studio photograph opens with no sidebar; back to the project and it is there again.
- Only the three detail pages render it. Studio, about, contact and the dashboard register
  none; with none registered, `LightboxSide` renders nothing and the root has no class.

**WHERE IT RENDERS: `render.controls`, not a plugin.** The library renders `render.controls`
inside its portal, in the carousel's `.yarl__container`, so the sidebar is inside the dialog:
its `inert` on the rest of the page, its Escape, its fade. The function is a module constant
(`renderSide`), in both render objects, and reads what it shows from a context
(`side-context.ts`), so the option objects are still the same objects on every layout render
(16.2's reason). The fallback the prompt named, a plugin wrapping `MODULE_CONTROLLER` with
`addParent`, was not needed; it would also have put the sidebar outside the container, where
Escape and the arrow keys (the container's sensors) do not reach.

**HOW THE CAROUSEL IS NARROWED.** While a sidebar is registered the viewer root carries
`lbx--aside` (the library's `className` prop), and from 80rem `route.css` gives
`.lbx--aside .yarl__container` `padding-inline-start: var(--lbx-side)`. The library measures
its container's CONTENT box (client width less both paddings) and sizes every slide from it,
so each photograph is contained in exactly the area beside the sidebar, and it re-measures on
resize. `--lbx-side` is the rail (2.5rem) plus the aside (`clamp(18rem, 22vw, 26rem)`); 357px
at 1440, 328px at 1280. What else had to move, because it is positioned from the container's
PADDING box:

- ~~the counter, through the library's own `--yarl__counter_left` / `--yarl__counter_rtl_right`;~~
  since prompt 22 the header row instead (`.lbx--aside .lbx-head { inset-inline-start:
var(--lbx-side) }`), which replaced the counter;
- the previous button, by `inset-inline-start` in a three-class selector (the library's own
  `[dir=rtl] .yarl__navigation_prev` has two, and the order of the two stylesheets is not
  ours to rely on);
- **the sidebar is opaque** (`var(--s-0)`, the backdrop). The container clips at its padding
  box and the carousel keeps its neighbours laid out beside the current slide, so without it
  the edge of the next slide showed through the rail's column on `/fa` (measured: x 1424–1440).

A CSS media query, not `matchMedia`: no hydration mismatch, no flash on open. The toolbar
and the next button are at the inline end and needed nothing.

**WHAT THE SIDEBAR MUST NOT PASS TO THE CAROUSEL.** The container's sensors swipe, zoom and
navigate from pointer, wheel and key events.

- **Pointer down is stopped** on the sidebar (a React handler, like the sensors). Measured: a
  300px drag that starts in the text moves nothing; before, it would have swiped.
- **The wheel is stopped NATIVELY**, on the sidebar element. With `scrollToZoom` the Zoom plugin
  sets `preventDefaultWheelY`, and the container's own native listener then calls
  `preventDefault()` on every vertical wheel: the sidebar could not scroll, and the photograph
  zoomed under a wheel over the text. Measured after the fix: a wheel over the details scrolls
  them 0 → 300px and the photograph does not zoom.
- **Keys are not stopped.** Escape closes and the arrow keys step through the set with focus
  in the sidebar, as they do from the toolbar.
- The container sets `user-select: none`; the sidebar sets `text` back, since a drag there
  can no longer swipe.

**THE CONTENT** (class rules in `route.css`, because the sidebar has buttons and `base.css`'s
unlayered button reset beats Tailwind utilities, 16.1 and 16.6):

- The column is `0 0.9vw` inline (pargar's `.padding-content-box-minor`) and, block-wise,
  `var(--head-h)` above and `var(--foot-h)` below: pargar's column runs between its 15vh
  header and 7vh footer, which are exactly those tokens (prompt 18). The prompt said `0 0.9vw`;
  with no vertical padding the title touched the top of the viewport. A `var(--rule)` hairline
  on its inline-end edge, its own scroll, `overscroll-behavior: contain`.
- Title: `var(--fs-md)`, `var(--t-hi)`, 3vh below. Uppercase with `--tr-tight`, like the card
  titles.
- Facts: the page's `XFacts`, restyled in `.lbx-aside .spec` only: `var(--fs-sm)`, keys
  `var(--t-md)` over values `var(--t-lo)` (pargar's inversion: lighter keys), one row a line,
  no rules between rows and no uppercase (pargar draws one hairline under the list).
- **The fold (`LightboxFold`)**: clipped to five rows, computed from the row itself
  (`--lbx-row-lh: 1.5`, `--lbx-row-pad: 0.2em`; the `em` resolves on the fold box, whose
  font size is the rows'), not from pargar's 109px. The More / Less toggle is `var(--fs-xs)` at
  the inline end, `aria-expanded` and `aria-controls`, and it RENDERS ONLY WHEN THE LIST
  OVERFLOWS: `scrollHeight > clientHeight` after mount, and again from a `ResizeObserver` (below
  80rem the box is `display: none`, both heights are 0, and a window widened past 80rem while
  open re-measures). Measured: a project (seven rows) and a design work show "More"; a media
  entry with three rows shows none.
- A hairline under the facts: `border-bottom var(--rule)`, 5px padding, 3vh margin.
- Description: `var(--fs-sm)`, `var(--t-lo)`, `text-align: justify`, and `hyphens: auto` under
  `:lang(en)` only. Justified English without hyphenation leaves rivers in a column this
  narrow; Persian must not be hyphenated (measured: `auto` on `/en`, `manual` on `/fa`).

### 19.3 — the grid view, and the controlled index

- **The rail**: Details, then All photographs, each an icon button with `aria-pressed`,
  `aria-controls` on the panel, and a label from the catalogs (`lightbox.details`,
  `lightbox.allPhotos`, passed by the site layout as `LightboxGroup`'s new `sideLabels`;
  English stands in if omitted). The view (`'details' | 'grid'`) is state in `LightboxGroup` and
  **resets to Details every time the viewer opens.** `--t-lo` at rest, `--t-hi` pressed or
  hovered, pargar's grey and white. No colour transition: only transform, opacity and
  clip-path animate. **No share icon**, as the owner asked. The icons are `DetailsIcon` (four
  lines, the last short) and `GridIcon` (3 × 3 squares), on the 24px, 1.5-stroke convention.
  **AMENDED IN PROMPT 33:** under them, a hairline, then the masthead's `ThemeSwitch` and
  `LanguageSwitch`; the panel starts with the page's `BackLink`, and the description has its
  own fold.
- **The grid** replaces the details in the same panel (keyed on the view, so each starts
  scrolled to the top): three a row, 0.5rem gap, each cell a real `<button>` holding the slide's
  `thumbnail`, `object-fit: cover` in a 4:3 box (a grid of thumbnails is the one place cropping
  is right: the photograph is beside it, whole), named "{n} {lightbox.of} {total}" (assembled in
  code; the catalogs may not contain `{`/`}`), with `aria-current` on the photograph shown. The
  current cell is full opacity with a `var(--a-1)` 1px outline; the rest rest at 0.55 and lift
  on hover or focus; the focus ring moves 3px out so a focused current cell still shows focus.
  Its digits are Latin, like the counter's.
- **THE THUMBNAIL RULE.** Each cell is a plain `<img>` of the slide's `thumbnail`, the
  optimizer's 192w copy from `thumbnailUrl` (`slides.ts`), the URL the strip already uses, with
  `loading="lazy"`. **Never the original** (16.2, "THE CRASH ON A FAST SWIPE"), and not
  `next/image` either, which would optimize the optimizer's output. The one `no-img-element`
  disable says so. Measured: **zero** requests for `/api/media/…` across opening, 25
  keyboard steps, and scrolling the grid, on both locales.
- **THE CONTROLLED INDEX.** `LightboxGroup` passed `index={view.index}` and never learned when
  the reader moved. It now passes `on.view`, which writes the landed index back into `view`
  (a no-op when equal), and a cell sets `view.index` directly. The library re-reads `index`
  when it changes: its state provider dispatches `update` when the prop differs from what it
  last saw, and an index equal to the current slide changes nothing. So a direct jump needs no
  controller ref, `finite: false` included. Measured in the browser: cell 7 → "7 of 13"; then
  ArrowRight → 8, and the mark follows; a mouse swipe → 9, and the mark follows.
- **The strip is hidden at ≥80rem under `.lbx--aside`** (amended in 16.2 above); the plugin's
  flex column hands its `flex: 1` wrapper the whole height (measured: the slide is 900px tall at
  1440 × 900, where it was 802px with the strip). The plugin stays loaded: its option objects
  are module constants, and swapping the plugin list by width would need JavaScript to know the
  width. Hiding it also takes its thumbnails out of the Tab order at that width.

### The decisions

- **(i) Modal viewer with a sidebar, not pargar's inline stage.** As recommended. One viewer
  for the whole site with its keyboard, Escape and swipe behaviour, and the page keeps its
  reading order for screen readers. ~~The detail pages are still documents; the sidebar only
  exists while the viewer is open.~~ Design and media detail pages are still documents. SINCE
  PROMPT 32 A PROJECT PAGE IS NOT, from 80rem: it opens the viewer on mount and closing it
  leaves the page (`ProjectViewerEntry`).
- **(ii) The grid keeps the stage visible**, beside it, as pargar does and as the owner's
  screenshot shows. As recommended.
- ~~**(iii) The toolbar is unchanged** at ≥80rem: zoom in, zoom out, fullscreen, close, at the top
  inline-end corner.~~ As recommended; the owner already cut it down once (16.2). **AMENDED IN
  PROMPT 22:** same buttons, same order, same corner, but the toolbar now sits in the header
  row, a 64px band of its own above the photograph, at every width. **AMENDED IN PROMPT 33:**
  no zoom buttons anywhere, and at ≥80rem with a sidebar no close button either: fullscreen
  alone.
- **Assumptions, taken as written:** the blurb, eyebrow and quote stay under the title; the
  sidebar shows the same facts as the page table and invents no field pargar has and this site
  does not (credits and lead architects are not in the schema — _no longer true since prompt 21:
  they are fact rows, and the sidebar prints them because it renders the same `*Facts`
  component; see "Fact labels and fact rows (prompt 21)"_); only project, design and media
  detail pages register a sidebar.
- **The single-photograph viewer also shows the sidebar.** The facts and the description are
  worth as much beside one photograph as beside twelve; its grid has one cell.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (60 files,
  657 tests). New tests: the three facts components and the new order (description before the
  first plate, the table after the last), the sidebar's registration, the last-mount rule,
  the absent sidebar, the More/Less toggle (absent when it fits; `aria-expanded` and
  `aria-controls`), the rail in Persian, a button per slide with optimizer URLs, a cell moving
  the carousel, the mark following Next, the reset on reopen, and nothing new without a
  sidebar. jest-axe clean on every dialog state tested.
- **In a browser** (headless Chromium over Playwright, the dev server): against a COPY of the
  dev database with generated photographs at every stored path, plus one design work and one
  media entry added to the copy (the dev database has none). Nothing touched `kavan.db`; the
  copy was deleted afterwards.
  - `/en` and `/fa` project, design and media pages: title, lead, description, three plates,
    table, band, in that order, right to left on `/fa`.
  - At 1440 (both locales, light theme) and 1280 (English light; both locales dark), with the
    full rail, grid, keyboard and focus pass at 1440 in both locales: rail and sidebar at the
    inline start; the slide exactly the rest of the width; the counter and previous button past the sidebar;
    More / Less present or absent as above; the grid; a cell jumps and is marked; arrow keys,
    mouse swipe, zoom (toolbar), the fullscreen button's presence, and Escape (one press closes
    and stays on the page); Tab reaches both rail buttons, every cell and the toggle, each with
    the 1px ring, and focus stays in the dialog (`inert` on the page; the only other stop is
    Next's dev-only overlay). Reopening shows Details.
  - At 1279 and 390: no sidebar, no padding, the strip, the counter where it was.
  - At 1440: `/en/studio`, `/en/about` and a dashboard project form's upload preview open the
    viewer with no class, no rail and no padding (the dashboard with its strip).
- **Not verified:** real photographs (none reachable from this machine); `/en/contact`'s
  photographs (the dev data has none uploaded); entering fullscreen (the button is there; the
  headless browser's fullscreen was not exercised); touch swipes and pinch (mouse drags only);
  Safari, Firefox and a real phone.
- **Seen, not fixed (outside this prompt's scope):** `DesignDetail` keys its paragraphs by their
  first 32 characters, so two paragraphs that start alike collide (React warns). The test
  record exposed it; no live record is known to. An index key would do, since the list is
  static.

## Index cards, Morabba, the primary grey and single-button toggles (prompt 20)

The look-and-feel prompt: the front page's cards lose their description and their darkened
artwork; Persian moves from B Nazanin back to Morabba; the primary grey brightens to the
studio's actual business-card colour; the masthead's two switches become single buttons;
a portrait cover crops on the three grids; and a detail page's facts keys go bold. Six
commits, one per change, plus this record.

```
  src/common/components/layout/ColumnShell.tsx      caption and numeral gone from the markup
  src/common/components/layout/MarkStepper.tsx      the two outer marks hidden at rest
  src/common/lib/motion/shell.ts, preload.ts        every JS reference to the removed elements
  src/common/styles/route.css                       every CSS change (the ports are untouched)
  src/common/styles/fonts.ts                         Morabba replaces B Nazanin
  src/app/globals.css, common/styles/i18n.css        the Morabba stacks, --a-1 -> #d0d3c0
  src/common/components/layout/ThemeSwitch.tsx       one button, the icon it switches to
  src/common/components/layout/LanguageSwitch.tsx    one link, the language it switches to
  src/common/components/variants/masthead-switch.ts  new — the shared box both buttons paint
  src/common/icons/outline/Sun.tsx, Moon.tsx         new
  src/common/components/collection/CardPlate.tsx     a fourth branch: a known portrait crops
  src/common/components/collection/SpecRow.tsx       unchanged; its `.spec__k` is now bold
  src/modules/dashboard/components/IndexCardForm.tsx, IndexCardListScreen.tsx   caption field gone
```

### 20.1 — the index cards show a title and a picture, nothing else

> **Prompt 41 brought the 01–05 numeral back** (a new `.col__num`, not `.col__idx`) on the
> front page's photograph. See "The front page on the photograph (prompt 41)", 41.3.

Three things removed together, because the owner asked for all three and they share one
component: **the description** (the CAPTION — `ColumnShell.tsx` no longer resolves or
renders `.col__caption`), **the colour gradient** (the `.col__art::after` vignette, killed
in `route.css` with `content: none` rather than recoloured, which is what prompt 18 had
done to it), and **the square dot of the first and last card** (the masthead's two OUTER
marks, `MarkStepper`'s marks 0 and `NAV.length`, which sit at `--x: 0%` and `--x: 100%` —
the outer edges of the first and last column at rest).

- **The caption.** `cap.<id>` stays in both catalogs — every page's meta description reads
  it (`[locale]/layout.tsx`, `projects` / `design` / `media` / `contact` `page.tsx`, and the
  dashboard's index-card routes) — but nothing on the front page renders it. Every JS
  reference to `.col__caption` is deleted rather than left null-guarded: `shell.ts`'s
  `setTitles()` and the caption fade in `runOpen`. `route.css`'s written rules for it
  (the `display: none` half of a shared selector, and a standalone wrap rule) are gone;
  `shell.css`'s own `.col__caption` rules are UNTOUCHED (see "Bans" and the architecture
  non-negotiables above) and now match nothing, which is the accepted state for a ported
  file whose markup moved on.
- **The vignette.** `route.css`'s `.col__art::after` used to restate the scrim in the page's
  own colour (prompt 18); it now sets `content: none`, which is the CSS that makes a
  generated-content pseudo-element produce no box at all, so nothing is left for
  `shell.css`'s `background` to paint. The artwork's own hover/focus fade
  (`opacity: 0 -> 0.62`, `shell.css:137-146`) is untouched — only the extra darkening layer
  on top of it is gone.
- **The numeral.** `ColumnShell.tsx` no longer renders `.col__idx`. Every JS reference goes
  with it: `shell.ts`'s `setTitles()`, the leaving/returning `.col__idx` staggers in
  `runOpen` / `runClose`, and the intro stagger in `preload.ts`'s `revealShell()`. The
  `num` locale-digit-shaping callback `createShell` took existed only to feed that numeral,
  so it is removed from `ShellOptions` entirely rather than kept unused — `ShellTransition.tsx`
  no longer passes it.
- **The marks.** `MarkStepper.tsx`'s `place()` already set each mark's inline opacity for the
  active dot; it now also sets `'0'` on ~~marks 0 and `count - 1`~~ EVERY mark (prompt 38) when
  `activeIndex` is `null` (the resting front page)~~, leaving every other mark's opacity to
  CSS~~. A section route is
  unchanged: all six marks show, because five sections need five steps plus the lead bar
  (the assumption recorded below). `route.css` adds `.mark { transition: opacity var(--d-sm)
var(--e-out) }` — `shell.css`'s own rule sets a bare `opacity: 0.85` with no transition —
  so the new resting/open distinction fades rather than snaps, on an existing duration
  token, so `prefers-reduced-motion` still collapses it. No `[dir="rtl"]` rule: the two
  hidden marks sit at the container's own 0% and 100%, which are the outer edges of the row
  whichever direction the browser lays the columns out in, so hiding index 0 and the last
  index is direction-agnostic by construction.
- **The dashboard.** `IndexCardForm.tsx` drops the Caption `LocaleFieldPair`, its help text,
  and the `fallbackCaption` prop (and the "Words" section's help text no longer mentions an
  optional caption). `IndexCardListScreen.tsx` drops the `caption` / `fallbackCaption` fields
  and the caption line under each row. Neither dashboard page constructs those fields any
  more. The `index_cards` table, its `caption_en` / `caption_fa` columns, the read/write
  schemas and `toIndexCardColumns` are ALL UNCHANGED — a save still carries whatever caption
  is already stored straight through, so nothing is lost and the field can come back by
  re-adding the form control alone. `index-card-form.ts` needed no relaxation: `captionEn` /
  `captionFa` were already `z.string()` with no `.min(1)`, so removing the UI field required
  no schema change.

### 20.2 — Persian is Morabba again

> **Since prompt 39 Morabba sets only the titles of works; Vazirmatn sets every other Persian
> text.** See "Section dots, frameless photographs and Vazirmatn (prompt 39)".

`fonts.ts`'s `morabba` replaces `bNazanin`: the same nine files and nine weights (200–900
plus Heavy at 950) prompt 17 deleted, restored from `git show de35a4d`, with `display:
'swap'`, `preload: false` and `adjustFontFallback: false` kept for the same reason as
before — next/font's generated Arial fallback has Latin glyphs, and a Latin run on a Persian
page must reach Futura, not stop one step early.

**MEASURED WITH `fonttools`, NOT `fc-query` ALONE:** `fc-query`'s charset dump prints one
256-codepoint block per line and is easy to misread by eye, so `Morabba-Regular.woff2`'s
`cmap` was read programmatically. Unlike B Nazanin, **Morabba's own files carry a full basic
Latin alphabet** — `A`–`Z`, `a`–`z`, ASCII digits — alongside the Arabic glyphs. Left alone,
a Latin run on a Persian page (a name, `M²`) would be set in Morabba's own Latin letters and
never reach Futura, the exact failure `adjustFontFallback: false` exists to prevent one step
further down the stack. So `morabba` is the first face in this codebase to use next/font's
`declarations` option: a `unicode-range` of `U+0600-06FF, U+200C-200D, U+FB50-FDFF,
U+FE70-FEFF` — the Arabic block (which covers every Arabic/Persian letter and both digit
sets Morabba actually has glyphs for), ZWNJ/ZWJ (outside that block), and the Arabic
presentation forms Morabba also carries. A Latin run matches none of it, so the browser
skips the face entirely and falls through to Futura, verified in the production build: all
nine generated `@font-face` rules carry the same `unicode-range`.

The variable is renamed `--f-morabba` throughout: `fonts.ts`, both root layouts
(`[locale]/layout.tsx`, `(dashboard)/layout.tsx`), the Persian stacks in `i18n.css` and
`globals.css`'s `[data-dashboard-locale='fa']` block, and every comment that named the old
face. `grep -rni nazanin src` returns nothing, including in comments — the earlier draft of
this section named the retired face for historical contrast and was rewritten once that grep
was run for real. The Persian size and line-height nudges (`i18n.css`, `globals.css`) are
UNCHANGED: they were tuned for Morabba the first time it was here and were never retuned for
B Nazanin, so they need no further adjustment now.

The nine `Morabba-*.woff2` files and the deletion of `BNazanin.woff2` are staged in this
commit.

### 20.3 — the primary grey is the business card's own colour

`--a-1` (dark theme only) moves from `#c4c6bc` to `#d0d3c0` — the studio business card's
grey EXACTLY, where `#c4c6bc` was only a nearby platinum. `--a-glow` and `--a-on-image` move
with it (`rgba(208, 211, 192, 0.14)` and `#d0d3c0`). ~~Re-measured: `#d0d3c0` on the dark
canvas `#0a0a0a` is **~13.0:1** (up from ~11.5:1). `--a-2` is unchanged.~~ PROMPT 36: the dark
canvas is `#0d0e08` now, where it is 12.7:1, and `--a-2` is the card's second grey `#969b8f`;
see "Sage surfaces, the footer's copyright and the contact maps (prompt 36)". The light theme's
`--a-1` (`#262922`) is UNCHANGED — see the decision below.

### 20.4 — one button, not a tab-shaped track

> **Prompt 41: on the front page the language link reads "EN / FA"** (both codes, the current
> one dimmed), and both switches lose their chip there. See prompt 41, 41.2.

Both masthead controls stopped being a `ds/TabSwitch` of two segments and became one
square hairline button apiece, sharing a new pair of CVA tables,
`variants/masthead-switch.ts`. `ds/TabSwitch` itself is untouched — the dashboard's
language switch and the sign-in form still use it, and `AGENTS.md` 16.1 is annotated to say
so rather than rewritten, since its argument (paint colour on a wrapping span, because
`base.css`'s unlayered `button`/`a` resets beat Tailwind utilities on the control itself) is
exactly the argument the new variant file makes too.

- **`ThemeSwitch`** is one `<button>` that switches to the OTHER theme and shows that
  theme's icon: a sun on the dark theme (press for light), a moon on the light theme (press
  for dark) — new `Sun.tsx` / `Moon.tsx` in `common/icons/outline`, hand-drawn like
  `Grid.tsx` (24 viewBox, `stroke="currentColor"`, 1.5 stroke width, `aria-hidden`). BOTH
  icons render always; `route.css` shows one, keyed on `html[data-theme]`, the same pattern
  the masthead logo already uses — so the server markup is correct before hydration and
  there is no flash and no swap. The accessible name is the generic `ui.theme` before
  hydration (the store's `null` snapshot cannot know the theme) and the target theme's own
  name (`ui.themeToLight` / `ui.themeToDark`) after. `ui.themeLight` / `ui.themeDark` are
  removed from both catalogs — nothing else read them.
- **`LanguageSwitch`** is one `<Link>` to the same page in the other locale, built the same
  way the old segments built their hrefs (`href={pathname} locale={target}`). Visible text
  is always Latin — `LABEL = { en: 'EN', fa: 'FA' }`, keyed by the TARGET locale, so `/en`
  shows "FA" and `/fa` shows "EN", exactly as the owner wrote it. The accessible name is the
  target language's own name in its own script: `ui.langEn` ("English") / `ui.langFa`
  ("فارسی") — both were already in the catalogs, unused, since prompt 16 replaced the plain
  two-word switch. `hrefLang` and `lang` are the target locale, as before. The `magnet`
  class (the custom cursor) is kept.
- **The shared shape** (`variants/masthead-switch.ts`): a wrapping `<span>` at the old
  track's size (`h-7 min-w-9`), `rounded-control` (square), `border-rule`, `text-t-lo`
  turning `text-t-hi` on hover — all painted on the span for the reason above. The control
  inside (`<button>` or `<a>`) only lays out (`inline-flex size-full items-center
justify-center`), inherits the span's colour through the very `color: inherit` rule that
  would otherwise have erased a Tailwind colour utility on it, and carries the
  `focus-visible` ring. `route.css`'s old `.theme-switch button` padding restatement is
  gone — this shape needs none, since nothing is padded, only centred — replaced by the
  icon-visibility rule above.
- **Tests.** `theme-switch.test.tsx` is rewritten: one button, the accessible name flips
  after a press (waited on, since — unlike the old two-segment switch — the name itself now
  depends on the async `MutationObserver` read), a click writes the attribute and the
  storage key, both locales' labels, `jest-axe` clean in both directions. A new
  `language-switch.test.tsx` mocks `@/common/i18n/navigation` (next-intl's own `Link` /
  `usePathname` have their own tests) and pins: `/en` renders "FA" linking to the `/fa`
  version of the same path, named "فارسی"; `/fa` renders "EN" linking to `/en`, named
  "English"; exactly one link, no group role; `jest-axe` clean in both.

### 20.5 — a portrait card cover crops, everywhere else it still doesn't

> **Prompt 40: below 768px this crop is released** — the projects card stacks and shows the
> photograph whole. See "No section dots, measured sizes after a build, and full-width
> photographs on phones (prompt 40)", 40.4.

REVERSED IN PROMPT 25 for the design and media GRIDS: `CardPlate`'s `tile` variant crops
EVERY cover to a fixed square — landscape, portrait, unmeasured and the placeholder alike —
so the narrower rule below, which crops only a MEASURED PORTRAIT to 4:3, now governs the
projects grid alone. See "Pargar's tiles on /design and /media (prompt 25)".

`CardPlate.tsx` gained a fourth branch, between the size-unknown branch and `--natural`: a
MEASURED photograph with `height > width` renders `.card__frame card__frame--crop` — the
fixed 4:3 `.card__frame` (`panel.css:151`), `fill`, and a new `route.css` rule,
`.card__frame--crop > img { object-fit: cover }` (the size-unknown branch already CONTAINS
its fixed frame; this is the same fixed frame, cropped instead, because here the read size
says the photograph definitely is a portrait). Landscape and square covers, the placeholder
(always landscape, 1080 × 675) and the unknown-size branch are all unchanged. `DetailPlates`
and `GalleryBand` are unchanged too — a portrait still renders as a portrait on a detail page
and in its gallery band; only the grid card's frame, which pargar fixes at 4:3, crops it.
`plates.test.tsx` gained a case for each: a landscape cover still takes `--natural`, and a
portrait cover now takes `--crop` with `fill`.

### 20.6 — a detail page's facts keys are bold

`route.css` adds `.spec__k { font-weight: 700; font-synthesis-weight: auto }`. One rule
reaches the page AND the lightbox's sidebar (`.lbx-aside .spec__k`, `route.css:1187`ish):
neither of those more specific selectors sets `font-weight` itself, so nothing competes with
the plain `.spec__k` rule inside either scope. Persian gets a REAL bold: Morabba's own Bold
(700) file. English does not — Futura Bk BT ships Book (400) only, no licensed Bold file —
so `font-weight: 700` alone would compute correctly and render identically to 400 under
`base.css`'s site-wide `font-synthesis-weight: none`. The override re-enables synthesis
SCOPED to `.spec__k` alone; the ban on synthesized weight everywhere else on the English
site (AGENTS.md, prompt 17) stands. `SpecRow.tsx` itself needed no change — it already
rendered `.spec__k` as its own element.

### The decisions

- **(i) English bold is SYNTHESIZED, not deferred.** Recommended, chosen: `font-synthesis-
weight: auto` scoped to `.spec__k`. Add a real Futura Bold file to the `futura` loader the
  day the owner supplies one, and this override becomes a no-op rather than something to
  undo.
- **(ii) The dashboard's index-card caption FIELD is removed, the DATABASE COLUMN kept.**
  Recommended, chosen — the site no longer shows the words, but the column (and its read/
  write schemas) stay so the field can come back with no migration.
- **(iii) The dashboard's language switch stays a `ds/TabSwitch`.** Recommended, chosen —
  the owner asked about the site's masthead, and `DashboardLanguageSwitch` is untouched.
- **(iv) The light theme's accent is UNCHANGED, still `#262922`, not the dark theme's new
  `#d0d3c0`.** Measured: `#d0d3c0` on the light canvas `#f7f7f5` is **~1.4:1** — the marks,
  the active states and the focus ring would be almost invisible on paper. `#262922` stays
  the dark-ink mirror prompt 17 chose, at ~13.8:1.
- **~~The two outer marks~~ (every mark since prompt 38) are hidden AT REST ONLY**, as
  recommended — a section route keeps all six, because five sections need five steps plus the
  lead bar.
- **"The description" is the caption line, "the colour gradient" is the `.col__art::after`
  vignette, and "the square dot of the first and last index cards" is the pair of outermost
  masthead marks** — there is no other 3px square in the CSS.
- **Portrait means `height > width`**, and the crop frame is the existing fixed 4:3 frame,
  as recommended.

### Verified

`npm run typecheck && npm run lint && npm run build && npm run test`: all four pass — 61
test files, 661 tests (four new: two rewritten `ThemeSwitch` cases and a new
`language-switch.test.tsx` with four). The build generates the same 126 static pages as the
pre-change build. The production CSS and HTML were read directly to confirm what jsdom
cannot show: all nine Morabba `@font-face` rules carry the `unicode-range`; `--a-1:
#d0d3c0` in the dark block and `--a-1: #262922` in the light one; `.col__art:after{content:
none}` (Lightning CSS's serialization of `::after`) after, and so overriding, `shell.css`'s
scrim; `.card__frame--crop > img{object-fit:cover}`; `.mark{transition:opacity …}`;
`.theme-switch__icon--to-dark,html[data-theme=light] .theme-switch__icon--to-light{display:
none}` plus its light-theme complement; and the rendered masthead HTML on `/en` — one
theme button with both icons inline, aria-label "Theme" before hydration, and one language
link, "FA", `aria-label="فارسی"`, `hreflang="fa"`, `href="/fa"`.

**Not verified:** a live browser or dev server — none was brought up in this environment, so
the "no flash" claims for the theme icon and the Morabba unicode-range rest on the static
HTML/CSS read above and on the same mechanism (`html[data-theme]`, set before paint) already
verified live in prompt 17 for the logo swap, not on a fresh screenshot of this prompt's
own change.

## Fact labels and fact rows (prompt 21)

The owner's item 9 of thirteen: "I want to add the type category in the dashboard, and the
description should be added to the types table. I mean 'Lead Architect: Mansoureh Moslehi'
should be added to the table… unlimited types… manageable… Handle it in the dashboard and
the showing pages… Also fix the bulk import scripts for this." Confirmed with the owner:
"types" means FACT LABELS, not the taxonomy's Type axis. Six commits (the table and
migration, the dashboard area, the record forms, the pages, the importer, the move-credits
script) and this record.

```
  src/common/services/schema.ts                    fact_labels + `credits` on projects, design_works, media
  drizzle/0005_living_night_thrasher.sql           generated, plus the hand-written Lead Architect seed
  src/common/schemas/fact-label.ts                 the label row and write contracts
  src/common/schemas/credit.ts                     creditsColumn (read) · toLocaleCredits (mapper) · resolveCredits (service)
  src/common/services/fact-label-{repository,service}.ts
  src/modules/dashboard/actions/fact-label-actions.ts    five actions, four-tag purge
  src/modules/dashboard/lib/fact-label-guard.ts          the write-time label-id check
  src/modules/dashboard/schemas/{fact-label,credit}-form.ts
  src/modules/dashboard/components/FactLabelListScreen.tsx   /dashboard/fact-labels
  src/modules/dashboard/components/CreditRowsField.tsx       the rows field on three forms
  src/modules/{projects,design,media}/components/*Facts.tsx  the rows, after the fixed ones
  src/app/api/fact-labels/route.ts                 the importer's read
  scripts/bulk-import/credits.ts                   pairCredits — the importer's matching, pure
  scripts/move-credits.ts                          `npm run db:move-credits`, one-off
```

### The table and the column

- **`fact_labels`**: `id`, `label_en`, `label_fa` (both NOT NULL), `sort_order`, `visible`, the
  timestamps. **Both labels carry a UNIQUE index** so the importer's match is unambiguous; the
  service also refuses a duplicate LOOSELY first (`factLabelKey`: trimmed, case-folded, spaces
  collapsed), answering 409 on the field that collided. Unlike a taxonomy term there is no
  stored `value`: a record names a label by ID, so a rename is just an update and needs no
  transaction over content rows. No foreign key, for `taxonomy_terms`' reason.
- **`credits`** on `projects`, `design_works`, `media`: TEXT holding ONE JSON array of
  `{ labelId, valueEn, valueFa }` for both locales, aligned by row — unlike `facts_en` /
  `facts_fa`, which are two free-text lists translated separately. Nullable with no default,
  so every row that predates it holds NULL.
- **The read tolerates NULL, junk JSON and a malformed item** (`creditsColumn`), and it is
  tolerant PER ITEM — deliberately more forgiving than `jsonArray`, which would drop every
  row when one fails. Pinned per table, by name, in `common/schemas/__tests__/credit.test.ts`,
  the way `image.test.ts` pins the gallery columns (the ban at the foot of this file).
- **Migration 0005** is generated (`npm run db:generate`), with one hand-written
  `INSERT OR IGNORE` below it: `Lead Architect / معمار ارشد`, the only pair the repo
  documented. Applied with `npm run db:migrate` to the dev `kavan.db` on 2026-09-24 (a copy
  was taken first). `data/kavan.db` and production are the owner's to migrate.

### Resolution, and the cache tag

Three steps, each in one place: the repository parses (`creditsColumn`); the PURE locale
mapper picks `valueEn`/`valueFa` (`toLocaleCredits` → `{ labelId, value }`); the cached DETAIL
read attaches the label text from `getPublicFactLabels()` (`resolveCredits` →
`{ label, value }`) and drops a row whose label is missing or hidden or whose value is empty in
that locale. So the public types split:

- `ProjectSummary` / `DesignWorkSummary` / `MediaSummary` — what the LIST reads return
  (`withoutCredits`). No card renders a credit, so the lists neither resolve them nor carry
  the ids to the browser, and a label rename does not purge the indexes.
- `Project` / `DesignWork` / `Media` — the summary plus `credits: { label, value }[]`, from
  `getProject` / `getDesignWork` / `getMediaEntry`. Cards, screens and the filter helpers take
  the summary types; detail and facts components take the full ones.

**`fact-labels`** is a new tag. `getPublicFactLabels` sets it, and so do the three detail reads,
because nesting does not lift a tag onto the caller (the `getPublicTerms` lesson). Every label
write purges `fact-labels` **plus** `projects`, `design-works` and `media` (belt and braces — any
of the three can show a label); a reorder purges only `fact-labels`, since no page shows the
list order. **A direct database write purges nothing**, which is why `move-credits` tells the
owner to save once in the dashboard afterwards.

### The dashboard

- **"Fact labels"** (`/dashboard/fact-labels`, table `fact_labels`) sits between Media and
  Contact in `DASHBOARD_AREAS`. `FactLabelListScreen`: a create form at the top, then one row
  per label — English, Persian (`dir="rtl" lang="fa"`), the number of RECORDS using it, an
  "On the site" checkbox, inline edit (`RecordForm`, both labels required), delete, and a drag
  handle (`SortableList`, server commit, `fact-label-order`). Deleting a label records use is
  refused **409 with `{ count }`**, and `DeleteRecordDialog.resolveRefusal` says "used by N
  records; hide it instead".
- **`CreditRowsField`**, a new form-tier field, in its own **"Facts"** section after Content on
  the project, design-work and media forms. A row is a `ds/Select` of labels, an English
  value, a Persian value, a remove button and a drag handle (`commit: { to: 'form', move }`).
  It exists because `RepeatableGroupField` has no select column and no reordering; its header
  says so. The select offers visible labels, plus a hidden one ONLY on a row that already
  names it, marked "(hidden)" — so an open-and-save never rewrites a row. The form value
  `labelId` is a number (0 = not chosen); the conversion happens at the select.
- On design works and media the old free-text section is renamed **"Other facts"** and sits
  below the new one.
- **Validation**: ~~a row needs a label and BOTH values~~ **REVERSED IN PROMPT 24 (D1)** — a
  label and AT LEAST ONE value (`requiredText`, so whitespace is empty).
  The submission schemas carry `credits` as a strict array of strict rows; after the parse,
  `checkFactLabels` answers 422 on `credits` for an id that names no label, like
  `checkTaxonomy`. Hidden labels still validate, so a record using one stays saveable.
- Every new `tr()` literal, the area's label and summary, and the new messages have Persian in
  `i18n/fa.ts` (Facts = مشخصات, fact label = برچسب مشخصات).

### The pages

`ProjectFacts`, `DesignFacts` and `MediaFacts` render `credits` after their fixed rows and before
the free-text facts, `<SpecRow key={`c-${index}`} …>` — keyed by position, since a record may
use one label twice. The viewer's sidebar gets them because it renders the same component.
Prompt 20's bold keys apply unchanged.

### The importer

- `GET /api/fact-labels` (session first) → `ApiClient.listFactLabels()`, fetched after sign-in
  beside the taxonomy; an offline `--dry-run` falls back to `SEEDED_FACT_LABELS` (the
  migration's one row).
- `kinds/projects.ts`'s `describe()` no longer appends credits: the description is the
  description field and the prose. `pairCredits` (`scripts/bulk-import/credits.ts`, pure) matches
  each English credit against `labelEn` and each Persian one against `labelFa` through
  `matchKey`, keys rows by label id, and orders them English-sheet first, then Persian-only.
  A label repeated in one language joins into one row.
- **An unknown label, or a label present in one language only, stops THAT folder** with a
  report naming the fix; it is imported on a re-run. `--no-credits` now means "import no fact
  rows". `apiCreateProject` accepts `credits` through `projectSubmissionSchema` and runs
  `checkFactLabels`. The importer's README has the key-table row and a "Fact labels" section.
- `vitest.config.mts` now also collects `scripts/**/*.test.ts`;
  `scripts/bulk-import/__tests__/credits.test.ts` covers the pairing and the projects kind.

### `move-credits` — the credits already in descriptions, and how the owner runs it

**SUPERSEDED IN PROMPT 24** by `scripts/move-facts.ts` (`npm run db:move-facts`); the
`db:move-credits` script and file are gone. The "Statue" note below was wrong about the data —
see "Dynamic filter axes and fact rows (prompt 24)".

Projects imported before this prompt carry their credits as the LAST paragraph of both
descriptions (`Label: value` joined by `·`). `npm run db:move-credits` splits that paragraph on
each side, matches every label with `pairCredits`, and moves it into `credits` **only if every
segment matches on both sides** and the project has no rows yet; anything else is reported and
left untouched. It is a DRY RUN by default, printing each project's before/after. The owner:

```bash
cp kavan.db kavan.db.bak                       # or the production database
# add the labels the report names under /dashboard/fact-labels, then:
npm run db:move-credits                        # read the report
npm run db:move-credits -- --apply             # write
# then save any one project in the dashboard (purges `projects`), or restart the server
```

Point it at another database with `TURSO_DATABASE_URL=… npm run db:move-credits`. **It was only
ever run as a dry run here, on copies.** On a copy of the dev database (32 projects, all with a
credit paragraph): with only Lead Architect defined, 1 would move and 31 were reported
(labels used: Presentation Architect/معمار ارائه ×31, Supervision/نظارت, Construction
Developer/ساخت, Mechanical Consultant/تاسیسات مکانیکی, Design Team/تیم طراحی, and one
"Statue" beside "سازه" — a sheet typo for Structure). With those pairs added to the copy, 25 would
move and 7 stay: their stored text has a Persian line with no English one (e.g. نظارت without
Supervision), or the typo. Those seven need a hand edit in the dashboard.

### The decisions

- **(i) The column is `credits`** (the importer's word). Recommended, taken. The dashboard says
  "Facts" / "Fact rows" and the list is "Fact labels".
- **(ii) The importer stops a folder on an unknown or one-sided label** rather than creating a
  label. Recommended, taken: an auto-created label would have no text in its other language,
  and "required means required" would refuse the record anyway.
- ~~**(iii) The free-text `facts_en` / `facts_fa` on design works and media stay**~~
  **REVERSED IN PROMPT 24** — "Other facts" left the forms and the pages; the columns are
  retired, not dropped (D3). Was: they stay, renamed "Other
  facts" in the forms and rendered after the new rows. Recommended, taken — no migration. The
  dev database has no design works or media, so "Other facts" can be retired in a later prompt
  once the owner confirms nothing uses it.
- **Assumptions, taken as written:** "types" means fact labels; rows exist on all three
  subjects; ~~a row needs both languages~~ (REVERSED IN PROMPT 24, D1); only Lead Architect /
  معمار ارشد is seeded (prompt 24 seeded thirteen more).
- **Also decided here:** list reads return `*Summary` types without credits (above); the loose
  duplicate check on labels; a hidden label is offered only on the row that already uses it.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass — 64 test files,
  706 tests (661 after prompt 20). New: the credits read per table (NULL, junk, a malformed item
  among good ones) and `resolveCredits` (locale, hidden, missing, empty); the label actions
  (401 for every write, 422, strict keys, duplicate 409 on the field, in-use 409 with the count,
  404, the four-tag purge, reorder purging one tag, the no-op); the project action refusing an
  unknown label id, a one-language row and an unknown row key, and passing a valid row through;
  the three facts components (rows after the fixed rows, before free-text facts); the
  repository round trip of `credits`; the importer's pairing and the projects kind; fa-coverage.
- **In a browser** (headless Chromium, the dev server on :3021, against a COPY of the migrated
  dev database, deleted afterwards): `/dashboard/fact-labels` in English and Persian (`dir=rtl`,
  heading برچسب‌های مشخصات, no sideways scroll at 390px); added Photographer / عکاس, a
  loose duplicate ("lead ARCHITECT") refused on the English field, renamed it, moved it first
  from the keyboard (persisted through a reload), hid it (then absent from the form's select);
  added Lead Architect: Mansoureh Moslehi / منصوره مصلحی to `adib-apartment` and saved; deleting
  Lead Architect was refused with "Used by 1 record…". `/en/projects/adib-apartment` shows the
  row last in the table with a 700-weight key; `/fa` shows معمار ارشد / منصوره مصلحی; the viewer's
  sidebar at 1440 shows it in both locales; renaming the label in the dashboard changed both
  pages on reload (the tag purge); hiding it removed the row, and the form then showed
  "(hidden)" on that row.
- **The importer**, `--dry-run` against that server: a folder with a Lead Architect line in both
  languages → no credit in either description, one fact row in the payload; a folder with an
  unknown label → reported and not imported; `--no-credits` → no rows, both folders ready. A real
  import of the first folder into the copy created the project with its row stored.
- **Not verified:** the drag by POINTER (the keyboard path was used); Safari, Firefox, a real
  phone; `move-credits --apply` (by instruction — the owner runs it).

## The viewer's header row and the freeze (prompt 22)

The owner's items 10 and 11. (10) Nothing sits over an open photograph: the count, the title
and the tool buttons get a row of their own above it. (11) Zooming in or going fullscreen
"froze the photograph and the page: the cursor stops working". Three commits (the header row,
the cursor while the viewer is open, the resolution cap) and this record.

```
  src/common/components/lightbox/LightboxHeader.tsx       new — the row's text, in render.controls
  src/common/components/lightbox/header-text.ts           new — "2 of 13 - Sarv Residence - design 3"
  src/common/components/lightbox/LightboxGroup.tsx        Counter and Captions dropped; locale; cursor hold
  src/common/components/lightbox/slides.ts                2048, not 3840; no `description`
  src/common/components/variants/lightbox.ts              --lbx-head, --lbx-tools, the style slots, the header's classes
  src/common/lib/motion/cursor.ts                         CursorHandle.suspend
  src/common/components/layout/SiteMotion.tsx             useSuspendCursor
  src/common/styles/route.css                             the counter offsets out; the header after the sidebar
  both layouts, both catalogs, the dashboard dictionary   `locale` passed; the orphaned "Caption" label removed
```

### The header row

- **Its own band, reserved, not overlaid.** The container has `padding-block-start:
var(--lbx-head)` (64px, `var(--sp-8)`: a 48px button with 8px of toolbar padding either
  side). The library measures the container's content box (`useContainerRect`), so every
  slide is contained below the row and re-measured on resize, the same mechanism as the
  sidebar's `padding-inline-start`.
- **Where its structure lives: the library's STYLE SLOTS in `variants/lightbox.ts`, not
  `route.css`.** The dashboard layout loads only `globals.css`; the first browser pass showed
  the dashboard viewer with no row at all. The slots are applied inline on both surfaces:
  `container` (the padding), `slide` (`overflow: clip`), `toolbar` (row height, buttons
  centred), `navigationPrev` / `navigationNext` (`inset-block-start: calc(50% +
var(--lbx-head) / 2)`, centred on the photograph's area). The header element's own box is
  Tailwind utilities (`lightboxHeaderVariants`). `route.css` keeps only the ≥80rem offset
  after the sidebar. `--lbx-head` / `--lbx-tools` are set on the root through a separate
  typed object spread into `styles.root`, because the library's style type only admits
  `--yarl__…` names.
- **The text** (`header-text.ts`, rendered by `LightboxHeader` through `render.controls`
  beside `LightboxSide`, reading `useLightboxState()` and the side context): counter, record
  title, image title, each only if it exists, joined by " - ". One line, ellipsis, the whole
  line as `title`.
  - counter: `{n} {lightbox.of} {total}`, only with more than one photograph. **Digits follow
    the page: Persian on `/fa`** through `faDigits`, the transform `num()` uses
    (`LightboxGroup` takes a new `locale` prop from both layouts). Before, the library's counter
    was Latin on `/fa` ("3 از 13"); now "۳ از ۱۳". The grid cells' names (prompt 19) are still
    Latin: the sidebar's content was out of scope.
  - record title: the registered aside's title, so only on project, design and media detail
    pages (registered at every width, so it shows below 80rem too).
  - image title: the slide's `alt`, left out when it is only digits (Latin or Persian) or
    equals the record title. **AND CUT WHEN IT STARTS WITH THE RECORD TITLE AND A SEPARATOR.**
    The prompt assumed "design 3" was the alt; every one of the 1,132 project alts in the dev
    database reads "<title> — <label>" ("Sarv Residence — design 3"), so the literal rule would
    print the title twice. Asked when the prompt ran; the answer was to cut the prefix (em or en
    dash, hyphen, colon or bar after the title; "Sarv Residence Garden" is not cut). Nothing
    stored changes.
  - The dashboard's upload preview passes the field's item label as its alt ("image"), so its
    header reads "2 of 14 - image". Unchanged behaviour (it was the caption before); a better
    alt there is a dashboard change, not this prompt's.
- **Dropped: the Captions and Counter plugins**, their CSS imports, `CAPTIONS`, the `counter`
  prop, the caption and counter variables (including `--yarl__counter_top`) and the ≥80rem
  counter offsets. The captions' only content was the `alt`, now the image title; the counter
  is now the first segment. Slides no longer carry `description`. The unused `Caption` label
  was removed from both layouts, `lightbox.caption` from both catalogs and `Caption` from the
  dashboard dictionary.
- **The toolbar (decision i): the library's own, moved into the row.** Its buttons keep their
  disabled states, icons, translated labels, the fullscreen button's self-hiding and the
  plugins' keys; the order is unchanged (~~zoom in, zoom out,~~ fullscreen, close, mirrored on
  `/fa`). The header element is opaque and later in the container than the toolbar, so it
  stops at `--lbx-tools` (~~four 48px buttons plus the toolbar's padding, 208px~~ two since
  prompt 33, 112px; one at ≥80rem with a sidebar, 64px). ~~At 390px that leaves 182px of text,
  so the line is cut ("3 of 13 - Sarv Residence - d…").~~ At 390px that leaves 278px.
- **Nothing paints into the row at any zoom (4.1.6).** Two guarantees: each slide clips its
  own content (`slide: { overflow: 'clip' }`: the zoomed photograph is a scaled wrapper inside
  its slide, and the slide ends at the row's lower edge; `clip` rather than the library's own
  `hidden`, so nothing can scroll it and a library stylesheet change cannot undo it), and the
  header is opaque in `bg-s-0` and later in the container than the carousel. Proved in the
  browser at maximum zoom (3.9× at 1440, 5.1× at 1279, 11.4× at 390), dragged to the top,
  bottom, both sides and a corner: the header's pixels were byte-identical before and after
  every drag, and `elementFromPoint` found no slide anywhere in the band, in all 12 runs.
- The thumbnail strip below 80rem, the ≥80rem sidebar, rail and grid, keyboard, swipe and
  Escape are unchanged. The header stops pointer down (like the sidebar), so a drag that starts
  on the text does not swipe.

### The freeze: measured, then fixed

**How.** Production build (`npm run build && next start`) against a COPY of `kavan.db`, with
every one of the 566 stored paths hardlinked to one of three generated 9449 × 7087 (or
7087 × 9449) WebP files. WebP rather than the prompt's JPEG because the stored paths end in
`.webp` and the media route sets the type from the extension; 9449 × 7087 is the live worst
case. `/en/projects/sarv-residence` at 1440 × 900, DPR 1 and DPR 2, in Chromium 1243 (the full
browser in new-headless mode; there is no X server for a headed run) on this machine (4 cores,
15 GB, no GPU, so compositing is software), with the server on the same CPU. The optimizer's
cache was emptied before each run. A Chrome trace over: open the third photograph, zoom in 3×
with the button, zoom out, a wheel burst (60 × deltaY −8 and 30 × +6, 16ms apart), a drag
while zoomed, enter and leave fullscreen, close. Main-thread `RunTask` over 50ms from the trace,
plus long-animation-frame entries and the largest gap between two rAF callbacks per phase.

**Before** (main-thread tasks over 50ms):

| DPR | phase      | task | what                                                                                              |
| --- | ---------- | ---- | ------------------------------------------------------------------------------------------------- |
| 1   | first zoom | 60ms | `BeginMainFrame`, 55ms of it `WaitForCommitCompletion`: the main thread waiting on the compositor |
| 2   | first zoom | 62ms | the same                                                                                          |

Long animation frames: DPR 1, a 58ms frame at open (47ms of React rendering the viewer) and
56ms at the first zoom. **DPR 2: eight frames of 56 to 408ms while the viewer opened, with no
script in them (blocking 0), and rAF gaps up to 417ms (nine over 50ms).** Those are frames that
could not be produced while the server encoded the copies on the same cores. Server time per
cold copy (AVIF): **3840w 17.0 to 19.8 s**, 1920w 6.1 s, 1200w 3.2 to 6.5 s. At DPR 2 the
3840 copy was requested on OPEN (a 1400px slide × 2 > 1920), at DPR 1 on the first zoom.
Pointer: `html.has-cursor` stayed on throughout, the slide's cursor was `none`, and in
fullscreen (`document.fullscreenElement` = `.yarl__fullscreen`) there was no pointer at all.

**After** (the same runs on the final build): **no main-thread task over 50ms, and no long
animation frame, at DPR 1 or DPR 2.** Largest rAF gap: 50ms (DPR 1, open), 33ms (DPR 2), 17ms
in every zoom, wheel and fullscreen phase. The largest copy requested is 2048w: 4.5 s cold on
its own, 5.5 to 7.7 s with four encodes at once (DPR 2). Pointer: `has-cursor` off and the
native pointer back (`cursor: auto` on the slide) from open to close, fullscreen included; the
custom cursor live again after close.

The "done" bar was no task over 100ms after the first image loads; nothing is over 50.

**Each cause, and what became of it:**

- **(a) No pointer in fullscreen: confirmed, fixed.** `CursorHandle.suspend()` (new) removes
  `html.has-cursor`, hides the ring (`is-live` off) and unsubscribes the cursor from the shared
  ticker; the returned release puts all three back, and the ring jumps to the pointer on the
  next move. Holds nest and a release is idempotent; a release after `destroy` does nothing.
  `SiteMotion` exposes `useSuspendCursor()`, which reads the handle from the ref at call time
  and is a no-op without a custom cursor or without a `SiteMotion` above it (the dashboard).
  `LightboxGroup` holds it while `view !== null`. The pointer listeners stay attached (they only
  store coordinates while suspended), so no layout is read over the open viewer.
- **(b) and (c) The 3840 copy and its server encode: confirmed, fixed by the cap.**
  `SLIDE_WIDTHS` is `[640, 1080, 1920, 2048]`; 192w thumbnails unchanged; no original is ever
  requested (25-slide flick at DPR 2 with zooms: 0 requests to `/api/media`, widest 2048).
- **(d) The 7680px rect: fixed by the cap (decision ii).** `maxZoomPixelRatio` stays 2, so the
  zoomed photograph is at most 4096 wide, a quarter of the pixels, and past 2048 the copy is
  upscaled. The cap is on the WIDTH, the optimizer's only axis: a portrait's zoomed rect is 4096
  wide and taller than 4096. The 55ms compositor wait at the first zoom is gone.
- **(e) The wheel: measured, nothing to fix.** The burst produced no task over 50ms before or
  after, so `wheelZoomDistanceFactor` and the zoom animation are the library's defaults and
  `scrollToZoom` stays.
- **(f) The blended cursor over the viewer: removed** with (a); the loop is not subscribed
  while the viewer is open.
- Ruled out as the prompt said: the group does not re-render on zoom.

### The decisions

- **(i) The library's toolbar inside the header band.** As recommended; see above.
- **(ii) 2048w and a 4096px rect.** As recommended.
- **(iii) `next.config.ts` left alone.** The server encode is slow and now measured (a cold
  2048 AVIF: 4.5 s alone, up to 7.7 s under load on this machine), but after (a) to (d) it no
  longer stalls the page, even with server and browser on the same CPU. What remains is a delay,
  not a freeze: on a cold cache the photograph stays at the copy it opened with, scaled, until
  the 2048 copy arrives. If that delay matters, the two options are pre-warming the 2048 copy
  on upload or WebP-only formats site-wide. Neither was done.
- **Assumptions:** "right/left" are the English page's (the `/fa` row mirrors: buttons left,
  text right); the header is on every viewer with only the segments that exist; dropping
  Captions lost nothing. **One was wrong** ("design 3" is the alt), resolved as above.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (65 files,
  718 tests). New or changed: the header text with a sidebar ("1 of 3 - Adib Apartment -
  First", and a title-prefixed alt cut to "design 3"), without one ("1 of 3 - First"), a single
  photograph (no counter), digit-only alts omitted (Latin and Persian), Persian digits under
  `locale="fa"`, `headerText` / `imageTitle` cases, no caption or library counter element, the
  2048 `srcSet` and no `description`, `has-cursor` removed on open and restored on close under a
  real `SiteMotion`, a no-op without one, and `suspend` nesting (`cursor.test.ts`). jest-axe
  clean on every dialog state tested.
- **In the browser** (the production build and database copy above): `/en` and `/fa`
  `projects/sarv-residence`, light and dark, at 1440, 1279 and 390: the text ("3 of 13 - Sarv
  Residence - design 3", "۳ از ۱۳ - ساختمان مسکونی سرو - طراحی ۳"), the 64px row, the toolbar at
  the inline end, the photograph wholly below the row, previous/next centred on the photograph's
  area (±1px), the header opaque in the backdrop's colour; at 1440 the sidebar full height and
  the header starting exactly at its edge (x 357 on `/en`; ending at 1083 on `/fa`), the strip
  hidden; at 1279 and 390 no sidebar and the strip. `/en/about` (one photograph, no sidebar):
  only the image title. The dashboard (a project form's upload preview): the row, the strip,
  "2 of 14 - image". Fullscreen WAS exercised (new-headless Chromium enters it; prompt 19's
  headless shell did not).
- **Not verified:** a GPU-composited browser, which is where a large raster costs the most
  (this machine composites in software), and the owner's own machine; Safari, Firefox, a real
  phone, touch pinch; a headed browser (no X server). `/en/studio` and `/en/contact` have no
  photographs in the dev data. The photographs were generated, not the owner's.
- The database copy and the generated photographs were deleted afterwards; `kavan.db` and
  `uploads/` were not touched.

## The team, and the contact page without pictures (prompt 23)

The owner's items 12 and 13 of thirteen: "Remove the contact section from /about and move it
to /contact. On /about, keep just a Members section: under the portrait, a Team accordion
showing the team members' photographs, like pargar.studio/aboutus", and "On /contact, remove
the image. Keep the contact inputs on the right, and on the left list Instagram, the
addresses, the phones and the email, each with an icon." Four commits (the team table and
dashboard, the about page, the contact data and dashboard, the contact page) and this record.

```
  src/common/services/schema.ts                     team_members; addresses_en/_fa + phones on contact
  drizzle/0006_team_members.sql, 0007_contact_lists.sql   generated, nothing hand-written
  src/common/schemas/team-member.ts                 row · toLocaleTeamMember · write contracts
  src/common/services/team-member-{repository,service}.ts   getTeamMembers (cached, tag `team`)
  src/modules/dashboard/{actions,schemas}/team-member-*.ts  five actions, one-tag purge
  src/modules/dashboard/components/TeamMemberListScreen.tsx /dashboard/team
  src/modules/studio/components/AboutScreen.tsx     contact section gone; the Team <details>
  src/common/schemas/contact.ts, helpers.ts         the lists, jsonArrayOfValid, social `url`
  src/modules/dashboard/schemas/contact-form.ts, components/ContactForm.tsx   lists, no pictures
  src/modules/contact/components/ContactScreen.tsx  no image; the icon list beside the form
  src/common/icons/outline/{Instagram,MapPin,Phone,Mail}.tsx
  src/common/styles/route.css                       .team*, .contact-split, .clist*
  scripts/seed-contact.ts                           the owner's values
```

### The team

- **`team_members`**: `id`, `name_en`, `name_fa` (NOT NULL), `role_en`, `role_fa`, `image`,
  `image_alt_en`, `image_alt_fa` (NOT NULL default `''`), `sort_order`, `visible`, the
  timestamps. `image` is a stored upload path, `''` for none; `imagePath` reads `''` (and any
  path `/api/media` would refuse) as `null`. `studio.team` is untouched and not migrated.
- **Service**: `getTeamMembers(locale)` — visible rows, in `sort_order`, `'use cache'` +
  `cacheLife('max')` + the new tag **`team`**, mapped to `{ id, name, role, image }` with
  `toLocaleImage` (no alt in this locale → no photograph) and sized with `withImageSizes`.
  The dashboard half is uncached: list, create (placed last, visible), update, visible,
  delete (no in-use refusal — nothing names a member), move (`planReorder`).
- **Actions** (`team-member-actions.ts`): session first, `strictObject` submission schemas,
  422 with field errors, and every success purges `team` — **the move too**, unlike a fact
  label's, because the order here is the order `/about` shows.
- **Dashboard "Team"** (`/dashboard/team`, table `team_members`), after Media and before Fact
  labels and Contact in `DASHBOARD_AREAS`: a create form, then a `SortableList` (server
  commit, `team-member-order`) of rows with a thumbnail, both names and roles, an "On the
  site" checkbox, inline edit and `DeleteRecordDialog`. The form is `LocaleFieldPair` for the
  name (required both sides, `requiredText`) and the role (optional), `ImageUploadField` for
  the photograph, and the description pair, required in both languages while there is a
  photograph (the same sentences as `requireAltWithImage`, on this form's field names).
  Every `tr()` literal and schema message has Persian in `i18n/fa.ts` (Team = تیم, member =
  عضو, role = سمت).

### The accordion on `/about`

- `about/page.tsx` reads `getTeamMembers(locale)` and passes it in; `AboutScreen` stays
  presentational. The contact section and the `CONTACT` constant are deleted, and so are
  `about.contact` and `about.instagram` from both catalogs (nothing else used them).
- Directly after `.about-profile`: `<details className="team">` (closed by default) with
  `<summary className="team__head">` — `about.team` («تیم») and `FacetRail`'s `+` caret,
  turned 45° when open — then `.team__grid` of `<figure>`s: a square `.team__plate`
  (`object-fit: cover`) holding the photograph in a `LightboxTrigger`, and a `<figcaption>`
  with the name and, under it, the role in `--t-lo`. A member with no photograph shows
  `PLACEHOLDER_IMAGE_PATH`, `alt=""`, not a trigger. No visible member → no accordion.
- New classes only (`.team*` in `route.css`), not `.fgroup`: that class carries the filter
  rail's margins and `panel.css`'s grid-collapse. The focus ring is `base.css`'s
  `:focus-visible`; `<summary>` is the keyboard control. No JavaScript.
- **Pargar, measured** (headless Chromium, 2026-09-25, `pargar.studio/aboutus`, after opening
  its "Members" toggle — pargar's own members list is a collapsed accordion too): Bootstrap
  `col-6 col-sm-4 col-md-3` with 6px padding each side and a −6px row margin, i.e. **2
  columns below 576px, 3 to 767px, 4 from 768px, a 12px gutter both ways** (`--sp-3`). At
  1440 its columns are 159.6px in a 638px row; at 390, 169.8px. Name below the photograph at
  14.4px, 10px under it, no role. `.team__grid` copies the columns and the gutter and fills
  our wider sheet (282.6px squares at 1440, 157.8px at 390).
- **One discrepancy, flagged rather than silently resolved**: pargar's photographs are **2:3
  portraits** (147.6 × 221.4 at 1440), not squares as the prompt's "what exists" said. The
  prompt specified square, so the frame is square; matching pargar is one line,
  `.team__plate { aspect-ratio: 2 / 3 }`. Owed to the owner as a question.

### The contact page

- **No image.** The hero band, the "Find us" block (its photograph and its caption), the
  `GalleryBand` and the three-column `.cgrid` (address, phone, email and press, hours,
  socials, careers) are gone. One `section.contact-split`: one column below 900px, two
  (`1fr` and `1.25fr`) from 900px, `--sp-7` apart. The grid follows the document's
  direction, so the list is on the left on `/en` and the right on `/fa` with no rule of its
  own; stacked, the list comes first (source order). The form column is the old `form.write` heading (its top
  margin zeroed inside the split), `form.intro` and `<ContactForm/>`, unchanged.
- **The list** (`ul.clist`), in order, each line an `aria-hidden` outline icon plus text, a
  group with no data left out: Instagram (a link to the social's `url`, `_blank`,
  `noopener noreferrer`, text `@handle` in `<Lat>`), one line per address (`<label>: <text>`,
  the label in `--t-lo`), one `tel:` link per phone, the `mailto:` link. A visually hidden
  word (`.u-sr`) says what the icon says — the platform's name, `contact.telephone`,
  `contact.email`. A social that is not Instagram (none today) gets no icon and keeps its
  name visible; one with no URL is text.
- **Phones on `/fa`**: `num(display)` inside `<bdi dir="ltr">` — `۰۹۱۲۴۲۷۴۱۳۳`,
  `۰۲۱-۲۲۷۳۰۰۵۴` — with the href Latin. Decision (ii) below.
- **Icons**: `Instagram`, `MapPin`, `Phone`, `Mail` in `common/icons/outline`, drawn like
  `Grid.tsx` (24 viewBox, `currentColor`, 1.5 stroke, `aria-hidden`), exported with the
  `Icon` suffix. No icon library.
- `contact.address`, `.hours`, `.elsewhere`, `.careers`, `.press` and `.findUs` stay in both
  catalogs and are now read by nothing, as prompt 12 kept its retired keys.

### The contact data

- **Migration 0007**: `addresses_en`, `addresses_fa` (`{ label, text }[]`) and `phones`
  (`{ display, href }[]`, one list for both locales), nullable TEXT, no default — the one
  existing row holds NULL. Read through `jsonArrayOfValid` (new in `helpers.ts`: `credits`'
  per-item tolerance made generic), so NULL, junk JSON and a malformed item read as "no item"
  while good siblings stay; an address with no text and a phone whose `href` is not
  `^\+?\d+$` are dropped. `socials_*` items gained `url`, read with
  `z.preprocess(v => v ?? '', looseString)` — the `embeddedImageAlt` pattern — so every stored
  social without the key still parses. All pinned per column in
  `common/schemas/__tests__/contact.test.ts` (the ban at the foot of this file).
- **The page stopped reading** `address_*`, `phone`, `phone_href`, `cover_*` and
  `gallery_*`. Every one of those columns stays, with what it holds, and stays in
  `ContactRow`.
- **The dashboard's contact form**: the Address pair and the Phone / tel-target inputs are
  replaced by `RepeatableGroupField`s — Addresses · English / Persian (Label, Address) and
  Phones (Display, Dial number) — and socials gained a Link column. The cover and gallery
  fields are removed (decision iii); the form sends none of those keys, the submission's
  `strictObject` now refuses them, and `toContactColumns` does not write them, so a save
  leaves the stored images and the old columns as they are. The rest (postcode, press,
  coordinates, district, city, country, hours, careers) moved under "Not shown on /contact".
  List rules, on the form and the submission alike (`requireContactLists`): an address needs
  its text (the label may be empty); a phone needs a display and a dial number matching
  `^\+?\d+$`, and a display in Latin digits (Persian digits are refused with a sentence
  saying `/fa` shapes them); a link is `''` or an http(s) URL (`javascript:` is refused);
  `requireTranslatedList` covers the address pair as it covers socials. Each message lands on
  the LIST's path.
- **`scripts/seed-contact.ts`** writes the owner's values, the Persian verbatim, digits Latin:

  | Field          | Value                                                                           |
  | -------------- | ------------------------------------------------------------------------------- |
  | `addresses_fa` | آتلیه معماری: تهران، تجریش · آتلیه هنری: تهران، قیطریه                          |
  | `addresses_en` | Architecture studio: Tajrish, Tehran · Art studio: Gheytarieh, Tehran           |
  | `phones`       | `09124274133` → `+989124274133` · `021-22730054` → `+982122730054`              |
  | `socials_*`    | Instagram / اینستاگرام, `@m.moslehifard`, `https://instagram.com/m.moslehifard` |
  | `email`        | `m.moslehifard@gmail.com` (unchanged)                                           |

  **OWED TO THE OWNER: the English addresses are a translation made for this prompt**
  ("Architecture studio", "Art studio", "Tajrish, Tehran", "Gheytarieh, Tehran"), as are the
  new `cap.contact` below, «تیم» and the dashboard's new Persian. The seed was run only on a
  copy of the dev database. **The owner runs `npm run db:migrate` (migrations 0006 and 0007)
  and then `npm run db:seed-contact` on the live database**; until the migration, `/about`
  cannot read `team_members` and the build fails on that database, as with any new table.

### The copy that changed

| Key / string                | Was                                   | Is                                                     |
| --------------------------- | ------------------------------------- | ------------------------------------------------------ |
| `cap.contact` (en)          | Dezashib, Tehran                      | Tajrish and Gheytarieh, Tehran                         |
| `cap.contact` (fa)          | دزاشیب، تهران                         | تجریش و قیطریه، تهران                                  |
| `about.team`                | **new**                               | Team / تیم                                             |
| `about.contact`             | Contact / تماس                        | **removed** — the section went to `/contact`           |
| `about.instagram`           | Instagram / اینستاگرام                | **removed**, same reason                               |
| `/contact` phone labels, fa | Latin digits                          | Persian digits through `num()` — decision (ii)         |
| Dashboard Socials blurb     | "Rendered as text, not links…"        | a social with a link is a link, new tab                |
| Dashboard contact sections  | Address block / Content / Photographs | Addresses and phones / Socials / Not shown on /contact |

`cap.contact` is only the contact page's meta description. `fa.json` still holds no Persian
digit (`catalog.test.ts`).

### Three incidental fixes, stated rather than smuggled

- **The contact form could not be saved with an empty press inbox or coordinates.** The form
  schema accepted `''` for `press`, `lat` and `lng`; the SUBMISSION schema did not, so a
  record with none — which is every seeded one — got a 422 on three fields. The submission now
  accepts `''`, as the form and `contactUpdateSchema` do, and the three lost their
  "required" markers. Found while verifying the address edit.
- **A list's own message never printed.** For a field array, `@hookform/resolvers` files an
  issue at the list's path under `errors.<list>.root`; `FormMessage` read only
  `error.message`, so `requireTranslatedList`'s refusal marked the label red and said
  nothing. `FormMessage` now falls back to `error.root.message` (`Form.test.tsx` pins it).
- **And it was never looked up while typing in a row.** react-hook-form validates only the
  edited cell's path and does not walk up to the list, so the save button disabled with no
  message. `RepeatableGroupField` registers each cell with `deps: name`, re-validating the
  list on every edit. It also gained a per-column `dir` (a URL or a handle is left-to-right on
  the Persian side).

### The decisions

- **(i) Team storage: a new `team_members` table with its own dashboard area.** Recommended,
  taken. The studio record is empty and its editor hidden on purpose; a list with
  photographs, an order and a visible flag is what the other list areas already are.
- **(ii) Phones are shaped to Persian digits on `/fa`.** Recommended, taken — the owner wrote
  them that way. Reverses "phones are not shaped" (marked in "Numbers: two paths" above and
  in `ContactScreen`'s header); the href stays Latin, and `<bdi dir="ltr">` keeps
  `۰۲۱-۲۲۷۳۰۰۵۴` in order.
- **(iii) The contact cover and gallery: the site stops showing them and the dashboard fields
  go, the columns and stored images are kept.** Recommended, taken. Nothing is deleted; the
  fields can return with no migration.
- **Assumptions, taken as written:** the "customer image" is the owner's portrait; "Members"
  and "Teams accordion" are one closed `<details>` titled Team under the portrait; left and
  right are for the English page and `/fa` mirrors; both addresses and both phones show on
  both locales.
- **Also decided here:** the square frame despite pargar's 2:3 (above, owed as a question);
  a team reorder purges `team`; a social is recognised as Instagram by its URL or its name.
  Also recorded as reversed: the socials-are-text divergence under prompt 5.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass — 70 test
  files, 783 tests (706 after prompt 21). New: the team actions (401 for every write, both
  names, the photograph's description in both languages, a foreign path, strict keys, 404,
  the one-tag purge including the move, a no-op move purging nothing); the team row read;
  `AboutScreen` (no contact section, the accordion closed after the profile with each name
  and role, the placeholder for a member with no photograph, omitted with no member,
  Persian); `ContactScreen` (no image even with a cover and gallery stored, the list in
  order with one `aria-hidden` icon per line, the Instagram / `tel:` / `mailto:` hrefs,
  Persian digits in `<bdi dir="ltr">` on `/fa`, the owner's Persian addresses verbatim, a
  group omitted, a social without URL as text); contact actions for the lists, the URL, the
  refused removed fields and the empty press; the NULL / junk / bad-item tolerance of each new
  column and of the missing `url`; `FormMessage`'s root fallback. The build ran against a
  migrated, seeded copy of the dev database.
- **In a browser** (headless Chromium, the dev server on :3023 against a copy of the dev
  database — migrated, seeded — with uploads to a scratch folder; copy and folder deleted
  afterwards): `/dashboard/team` in English and in Persian at 390px (`dir=rtl`, «تیم», no
  sideways scroll); added two members, one with a photograph (the save stayed disabled until
  both descriptions were written; a whitespace name was refused); edited a role; moved a
  member first from the keyboard (persisted through a reload, and `/about` followed); hid one
  (`/about` dropped them) and showed them again; added and deleted a third (the dialog names
  the member). `/en/about` and `/fa/about` at 1440 and 390: no contact section, no `tel:` /
  `mailto:`; the accordion directly after the profile, closed; opened by click, and by Enter
  and Space on the summary reached with Tab (1px focus ring); 4 columns of 282.6px squares at
  1440 and 2 of 157.8px at 390, 12px gap, mirrored on `/fa`; the photographed member opened
  the viewer at "2 of 2 - Sara Ahmadi, standing" (optimizer URLs); the placeholder member is
  not a trigger. `/en/contact` and `/fa/contact` at 1440 and 390: no `<img>` in the page; the
  list left and the form right on `/en`, mirrored on `/fa`, stacked list-first at 390; the
  lines exactly as seeded, `۰۹۱۲۴۲۷۴۱۳۳` and `۰۲۱-۲۲۷۳۰۰۵۴` on `/fa`; hrefs
  `https://instagram.com/m.moslehifard` (`_blank`), `tel:+989124274133`,
  `tel:+982122730054`, `mailto:m.moslehifard@gmail.com`; the form sent ("Thank you — your
  message has reached the studio."). `/dashboard/contact`: edited the second address in both
  languages and the second phone, saved, and both `/contact` pages showed the change; a
  spaced dial number, an empty address and a `javascript:` link each printed their message
  under their list.
- **Not verified:** the drag by POINTER (the keyboard path was used); clicking through to
  Instagram, a dialler or a mail client (the hrefs were read, not followed); Safari, Firefox,
  a real phone. The dev-mode console notice "runtime data … outside `<Suspense>`" appears on
  every dashboard route, `/dashboard/login` included, and predates this prompt. The live and
  `data/kavan.db` databases were not migrated or seeded (by instruction).

## Dynamic filter axes and fact rows (prompt 24)

The filter AXES of projects, design works and media — type, status, scale, year — were
constants and columns; they are rows an editor manages now, beside the terms, on each
subject's own list page. Every other descriptive field (location, area, client, scope,
materials, team, outlet, author, the free-text "Other facts") left the forms and became fact
rows, and the 32 imported project descriptions — nothing but credit lines — moved into fact
rows too. The public facts table is the filter rows, then the fact rows, and nothing else. The
dashboard's contact editor lost its "Not shown on /contact" section.

```
  src/common/services/schema.ts                   filter_axes; `filters` on projects, design_works, media; retired columns defaulted
  drizzle/0008_dynamic_filters.sql                generated + hand-written seeds and backfill (read its header)
  src/common/schemas/filter-axis.ts               the axis row and write contracts, kinds, key pattern, reserved keys, view types
  src/common/schemas/filters.ts                   filtersColumn (per-key tolerant read) · filtersWriteSchema
  src/common/services/filter-axis-{repository,service}.ts   getPublicAxes (cached, `taxonomy-terms`) · dashboard half · catalogFallback
  src/common/services/taxonomy-service.ts         getTaxonomyUsage over `filters` · filterIssues (the write check) · createTaxonomyTerm checks the axis
  src/common/utils/filters.ts                     parse / match / href / counts · buildFilterTaxonomy · resolveFilterFacts · sortByYearAxis
  src/common/components/collection/FilterRail.tsx the one rail (was ProjectFilterRail + FacetRail)
  src/common/components/collection/FilterFactRows.tsx   the facts table's axis rows
  src/modules/{projects,design,media}/components/*Facts.tsx, *Screen.tsx, *Card.tsx, MediaDetail.tsx
  src/modules/dashboard/components/TaxonomyEditor.tsx   axes + their terms, one panel
  src/modules/dashboard/components/FilterAxisFields.tsx the forms' Filters section
  src/modules/dashboard/components/FilterColumns.tsx    the lists' axis columns
  src/modules/dashboard/actions/filter-axis-actions.ts  five actions, two-tag purge
  src/modules/dashboard/schemas/{filter-axis-form,filters-form}.ts
  src/modules/dashboard/lib/taxonomy-guard.ts     checkFilters (was checkTaxonomy)
  src/app/api/filter-axes/route.ts                the importer's read
  scripts/move-facts.ts, scripts/move-facts-plan.ts   `npm run db:move-facts` (replaces move-credits)
  scripts/bulk-import/*                           filters under live axes; Location/Area/Client rows; one-sided rows
```

### The table and the column

- **`filter_axes`**: `id`, `subject`, `key`, `label_en`, `label_fa` (NOT NULL), `kind`
  (`single` | `multi` | `year`), `required`, `sort_order`, `visible`, the timestamps;
  **`UNIQUE (subject, key)`**. The key is the URL parameter and the key in a record's
  `filters`; it matches `^[a-z][a-z0-9-]*$` and may not be one of the list's own names (`q`,
  `sort`, `dir`, `title`, `slug`, `order`, `actions`, `project` — `RESERVED_FILTER_AXIS_KEYS`).
  `multi` → checkbox group, rail matches with `includes`; `single` → select, equality; `year` →
  number input, not term-backed, options derived from the records newest first, bounds
  1900–2200 (the importer's). The read degrades an unknown `kind` to `single`.
- **`filters`** on `projects`, `design_works`, `media`: TEXT holding ONE JSON object
  `{ [axisKey]: string[] }`; a single or year axis holds at most one entry, a year is its
  string. Nullable, no default. `filtersColumn` reads NULL, junk JSON, an array, a non-list
  value and a non-string item as "no value", **per key** — pinned per table in
  `common/schemas/__tests__/filters.test.ts` (the ban at the foot of this file).
- **`taxonomy_terms.axis` is no longer an enum.** `taxonomyAxisValues`, `SUBJECT_AXES`,
  `AXIS_TERM_GROUP` and `AXIS_LABEL` are gone. `createTaxonomyTerm` refuses (`no-axis` → 422 on
  `axis`) a key that names no axis of the subject or names a `year` axis.
- **Labels still degrade term → catalog → raw.** The catalog step is `catalogFallback` in
  `filter-axis-service.ts`: the seeded axes map to their old groups (design `category` → `cat.*`,
  media `type` → `kind.*`); an axis the owner adds has no group and falls straight to the raw
  value. Resolution happens in the SERVICE, so rails and facts rows arrive as strings.

### Migration 0008, and the backfill

`drizzle-kit generate` with the `turso` dialect did **not** produce a table rebuild: it emitted
libSQL's in-place `ALTER TABLE … ALTER COLUMN … TO …` to give the retired columns defaults, which
rewrites the column definition and copies no row. It also emitted a `DROP INDEX
"filter_axes_identity_unique"` for the table it had just created and never re-created it — that
line was removed by hand. Verified on a copy of the dev database: every row of every table
identical except `projects.credits`, every index present (`migration-0008.test.ts` pins the
index too). **A comment-only chunk between breakpoints fails the whole migration on libSQL
("not an error")** — the hand-written header is attached to the first statement for that reason.

Hand-written, in order: the nine axes (`INSERT OR IGNORE`, labels verbatim from `filter.*`,
every one `required`, keys = today's URL parameters, so every filtered link keeps working);
thirteen fact labels (the fixed fields' from `spec.*`, the credits' from the descriptions),
each placed last; the fixed fields PREPENDED to every record's `credits` (projects: Location,
Area, Client; design: Client, Scope, Materials, Design Team; media: Outlet, Author), a row
skipped only when empty on BOTH sides, Area's Persian side in Persian digits, the design team
joined per locale with `list()`'s separator; then `filters` backfilled from the retired columns
(an empty value is an empty list, never `[""]`). Both updates are guarded by `filters IS NULL`,
so rerunning them changes nothing. `common/services/__tests__/migration-0008.test.ts` runs
0000–0007 in-memory, writes one old-shape row per subject, runs 0008 and checks all of it.

**Applied to the dev `kavan.db` on 2026-09-25** (it was at 0004: 0005–0008 applied; the copy
taken first is `kavan.db.bak-before-prompt-24`, pre-0005). `data/kavan.db` and production are
the owner's — see below.

### The retired columns (D3)

`projects.types/status/scale/year/area/location_*/client_*`; `design_works.category/status/
year/client_*/scope_*/materials_*/team_*/facts_*`; `media.type/year/outlet_*/author_*/facts_*`.
They stay in the table with their data, each marked "RETIRED IN PROMPT 24, dropped in a later
prompt" in `schema.ts`, with a DEFAULT so an insert that no longer names them succeeds. They are
not in the row schemas (a read drops them at the parse) nor the write schemas (`strictObject`
refuses them). A rollback is a code revert. The free-text `facts_*` were NOT migrated into fact
rows — the dev database has no design works or media; **production must be checked** for any
before those columns are dropped.

### The public site

- **Facts table**: `FilterFactRows` (one `SpecRow` per VISIBLE axis the record holds, axis order,
  axis label in the page locale, a multi axis joined with `list()`, a year through `num()`), then
  the credits. No fixed row, no free-text pair. The detail reads resolve `filterFacts` next to
  `resolveCredits` and carry `taxonomy-terms` as well as `fact-labels`.
- **Rails**: `getProjectFilters` / `getDesignWorkFilters` / `getMediaFilters` return
  `{ axes, groups }` — every axis's key and kind (for the URL), one group per VISIBLE axis
  (term axes keep `optionsForAxis`' three-way rule; a year's options are the records' years).
  `FilterRail` renders them with the projects rail's markup and CSS; a group with no option is
  not rendered; the first is open. A HIDDEN axis's parameter still filters (never a 404).
- **Order**: repositories order by `sort_order, id`; the services apply `sortByYearAxis` (first
  axis of kind `year`, newest first, then `sort_order`) for the lists, the dashboard lists and
  `move*`, so `planReorder` still renumbers by displayed position.
- **Cards** read the SEEDED axes by key from `filters` and label them through the catalog, as
  before — an owner-added axis is on the rail and the facts table, not the card. **Media lost
  its outlet on the card, in the eyebrow and in the quote's byline** (Outlet and Author are fact
  rows, and list reads carry no fact rows); the facts table shows both. No media rows exist in
  dev, so nothing visible changed there. The project page and its viewer sidebar print no
  `.prose` for an empty description (`LightboxAside` skips a `null` child).
- `kindFor` needed no change: nothing calls it with record types since prompt 14.

### The dashboard

- **The filter editor** is `TaxonomyEditor`, extended — no second editor, no settings page.
  Per axis: English and Persian labels, `?key=`, kind, "required", the record count, an "On
  the site" checkbox, Edit (labels and `required` only — key and kind are immutable, D2),
  Delete (refused **409 with `{ count }`**, `resolveRefusal` points at the toggle), a drag
  handle (a `SortableList` of axes, each holding its terms' own `SortableList`), and for a term
  axis its terms as before; a year axis says it has none. "Add a filter": key, labels, kind,
  required (off by default, so existing records stay saveable). Deleting an unused axis deletes
  its terms in the same batch.
- **Actions** (`filter-axis-actions.ts`): session first, `strictObject` (the update refuses
  `key`, `kind`, `subject`), duplicate key 409 on `key`, and every success purges
  `taxonomy-terms` AND the subject's collection tag, the subject read from the returned row.
- **The three forms** read Slug → Filters (`FilterAxisFields`: one control per visible axis, a
  hidden axis only when the record holds a value on it, marked "(hidden)"; multi at
  `filters.<key>`, single and year at `filters.<key>.0`) → Title / Blurb / Description (media:
  Title / Blurb / Excerpt / Context, and its Related project after the filters, D4) → Facts →
  Photographs. An optional single axis has a **Clear** button — a select has no empty item.
  `requireFilters` gives the required and year messages in the browser; `checkFilters` →
  `filterIssues` on the server refuses an unknown key (422 on `filters`), a missing required
  VISIBLE axis, two values on a single axis, a bad year, an unknown term (422 on the control's
  path). Hidden axes and hidden terms still validate; a hidden axis is never required.
- **Lists**: one column per visible axis (`filterColumns`; a single or year column keeps the
  axis key as its sort key, so `?sort=year` works); the project list filters on every axis.
- **Fact rows (D1)**: a label and at least one value, in `credit-form.ts`, the submission
  schemas, `creditWriteSchema` and the importer. `CreditRowsField` marks a one-sided row "Shown
  in English only" / "Shown in Persian only"; its value boxes are no longer starred.
- **Contact**: the "Not shown on /contact" section and every key it edited (postcode, press,
  lat, lng, district, city, country, hours, careers) are gone from the form schema, the field
  list, the form values, the submission (now REFUSED) and `toContactColumns` — a save leaves
  those columns as they are, and they can come back without a migration. `CONTACT_LOCALE_FIELDS`
  is deleted; its now-unused Persian entries went with it.
- Every new `tr()` literal and schema message has Persian in `i18n/fa.ts`; the value-carrying
  messages are `FA_PATTERNS`. Filter = فیلتر.

### The importer

`GET /api/filter-axes?subject=` (session first) → `ApiClient.listFilterAxes`, fetched after
sign-in; `--dry-run` offline uses `SEEDED_AXES` and the fourteen `SEEDED_FACT_LABELS`. The
projects kind puts type / status / scale / year under those axis keys (a value for an axis the
site no longer has, an unknown term, or a visible REQUIRED axis the sheet cannot fill stops the
folder); location, area and client become fact rows under Location / Area / Client BEFORE the
sheet's credits (area's Persian side in Persian digits; a missing label stops the folder);
`describe()` is prose only. `pairCredits` keeps a one-sided label as a row and reports it in
`oneSided`; only an unknown label stops a folder. `--no-credits` ignores credit lines but not
Location / Area / Client. Version `2026-09-25.1`.

### `move-facts`, and the owner's commands

`npm run db:move-facts` (DRY RUN) / `-- --apply`. For each project: each side must be ONE
paragraph of `Label: value · …` segments (else it is prose — left alone, reported); segments are
paired by label with `pairCredits`; rows are APPENDED after the existing credits; both
descriptions become `''`. A one-sided segment is a row, reported by project. Idempotent. After
`--apply` it prints the tags a running server needs purged (restart, or save one project).

**The "Statue" typo was not what prompt 21 recorded.** The data holds ONE "Statue", on
`dar-al-salam-dormitory`: "Statue: In Construction" — no سازه on that project (the only سازه is
`parto-vision-pharmaceutical-factory`'s, Persian only); it reads as a typo for Status, which that
project's Status filter already carries. Asked, **the owner chose the prompt's Structure mapping**,
so dar-al-salam shows "Structure: In Construction" on `/en` only. One hand edit removes it.

Run on the dev `kavan.db` 2026-09-25: 32 moved, 0 left untouched, 7 with a one-sided row —
amir-apartment (Supervision fa), knockmaroon-villa (Construction Developer fa, Supervision fa),
parto-vision-pharmaceutical-factory (Structure, Mechanical Consultant, Construction Developer,
Supervision — all fa), dar-al-salam-dormitory (Structure en — the typo above),
almahdi-mosque (Supervision fa), amaj-auto-showroom (Supervision fa), ajin-residence
(Supervision en). `adib-apartment` names different builders per language and was paired as is.

The owner, for `data/kavan.db` (compose) and for production:

```bash
cp data/kavan.db data/kavan.db.bak-before-prompt-24     # or the production database file
npm run db:migrate                                       # compose runs this on deploy anyway
npm run db:move-facts                                    # read the report
npm run db:move-facts -- --apply                         # write
# then restart the server, or open any project in /dashboard/projects and save it
```

Point both at another database with `TURSO_DATABASE_URL=file:/path/to/kavan.db npm run …`.
The build reads the database, so migrate BEFORE building against it.

### The decisions

- **D1 — a fact row needs a label and at least one value.** Reverses prompt 21's "both values"
  for fact rows only; the source data is one-sided.
- **D2 — an axis's key and kind are immutable; an axis in use cannot be deleted, only hidden**
  (409 + count).
- **D3 — the retired columns are not dropped** (above).
- **D4 — media keeps Excerpt and Context** as its prose fields after Blurb. Taken as
  recommended: `context` is rendered as the page's note, not as a fact.
- **D5 — design and media rails gain groups** (status and year; year). Taken as recommended;
  the presence rule hides groups nothing uses (dev has no design or media rows).
- **Also decided here:** a hidden axis is never required; reserved axis keys; a key no axis has
  is dropped by the form rather than sent back (it could only be refused); the Clear button;
  the lists show visible axes; the card keeps the seeded axes by key; media's outlet leaves the
  card and the eyebrow; `migrate` needed no table rebuild (libSQL `ALTER COLUMN`).
- **Found in the environment:** the project had been re-cloned; the owner supplied the old
  `kavan.db` (at migration 0004) and `uploads/`. `.env.local`'s `UPLOAD_DIR` pointed at a
  folder that no longer exists and was repointed at the project's `uploads/`; the uploaded
  directories had no execute bit (`drw-------`) and were given `u+x`. `seed-contact` was not run
  (the dev contact row's email is empty, so its save is refused until one is entered).

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass — 76 test
  files, 853 tests (783 after prompt 23). New: the `filters` tolerance per table; the axis
  actions (401 for every write, key shape, reserved keys, kind, a smuggled `visible`, duplicate
  409 on `key`, `key`/`kind`/`subject` refused on update, 404, in-use 409 with the count, the
  two-tag purge from the row's subject, the no-op move); `filterIssues` against a migrated
  database (unknown axis, missing required axis, unknown term, two values, bad year, hidden term
  valid, hidden axis valid and not required, term on a year axis refused, duplicate key, in-use
  delete counted, terms deleted with the axis); migration 0008 in memory; `move-facts` (one-sided
  rows, different names paired as is, Statue → Structure, prose left alone, idempotent); the
  filter helpers; `filters-form`; the facts components (axis rows first, then credits, no fixed
  row, Persian digits and comma); the contact schema without the removed keys. Existing tests
  were moved to `filters` and the reversed rules asserted rather than deleted.
- **In a browser** (headless Chromium, the dev server on :3024 against the migrated and moved
  dev `kavan.db`): `/en` and `/fa/projects/eyvan-residence` at 1440 and 390 — Type, Status,
  Scale, Year, Location, Area, Client, Lead Architect, Design Team, Presentation Architect;
  نوع، وضعیت، مقیاس، سال، موقعیت، مساحت (۹۲۷.۵۰ m²)، کارفرما then the credits; no description block;
  the same ten rows in the viewer sidebar at 1440 in both locales; no sideways scroll.
  `/en/projects?type=Residential&status=Completed` and its `/fa` twin: 13 cards, both options
  selected. `/dashboard/projects`: added "Region / منطقه" (single, optional) and two terms, gave
  eyvan North and saved — the rail gained a Region group, the facts table a Region row after
  Year, `?region=North` returned eyvan alone; hid it — group and row gone, `?region=North` still
  filtered, the edit form showed "Region (hidden)" and saved; delete refused with "1 record has
  a value on “Region”…"; cleared the value (Clear), saved, deleted the axis (its terms went with
  it). The editor reads Record → Filters → Content → Facts → Photographs (and رکورد → فیلترها →
  محتوا → مشخصات → عکس‌ها in Persian) with no Location / Area / Client input; 390px, no sideways
  scroll. `amaj-auto-showroom` shows "Shown in Persian only" and saved; `adib-apartment` saved.
  `/dashboard/contact` has no "Not shown on /contact" section; a save with test values put in
  the hidden columns first left every one of them identical (the row was restored after).
  `/en/design?category=…` and `/en/media?type=…` answer 200 with the empty state — there are no
  design or media rows to filter.
- **Not verified:** design and media detail pages and rails with real rows (none exist in dev);
  the drag by POINTER, and dragging an axis at all (keyboard path neither); the importer against
  a live server; Safari, Firefox, a real phone; `data/kavan.db` and production (the owner's).
  The dev overlay's "1 Issue" is the pre-existing "runtime data outside `<Suspense>`" notice.

## Pargar's tiles on /design and /media (prompt 25)

> **Prompt 40: below 768px the tiles are one a row and the square is released** — each
> photograph full width at its own shape; 768px and up is unchanged. See prompt 40, 40.4.

At the owner's request, `/design` and `/media` drop the prompt-18 split text | picture card
for pargar's own `/design` and `/media` markup instead: `.each-design.col-4 > a > img + h3`,
a picture then a title, nothing else. `/projects` is untouched — it keeps pargar's `/projects`
split card exactly as prompt 18 and 20 left it (A1).

### 25.1 — the card: a picture, then a title, nothing else

`DesignCard.tsx` and `MediaCard.tsx` no longer call `CardFacts`, no longer render
`.card__body` or a `.card__note` blurb, and no longer read the `term()` / `num()` /
`first()` helpers their old fact lines used — the facts (category, status, kind, year) and
the blurb stay on the record's detail page, unchanged, and are simply absent from the card
(A3). Each file is now a two-element `Link.card.card--tile.magnet`: `CardPlate` (the `tile`
variant, below) FIRST in source order, then `span.card__title`. The `dictionary` prop stays
on both — `localeHref` still needs `dictionary.locale` — but neither file destructures
anything else from it.

`DesignScreen.tsx` and `MediaScreen.tsx` each gained one modifier, `div.grid.grid--tiles`,
in place of the bare `div.grid`; the `design-grid` / `media-grid` ids are unchanged, because
`CardReveal` finds the cards by them. `GridSkeleton.tsx` — the route fallback for both lists,
and NOW ONE OF `.grid`'s FIVE USERS THAT CARRIES `.grid--tiles`, the other being
`ProjectsScreenSkeleton`, which does not — is redrawn to match: a square `Skeleton` over a
short centred title bar, inside `.grid.grid--tiles`. The two `loading.tsx` files needed no
change; `GridSkeleton`'s props (`cards`, `railOptions`) did not move.

### 25.2 — `CardPlate`'s `tile` variant, and its own `sizes`

`CardPlate` gained a `variant?: 'split' | 'tile'` prop, defaulting to `'split'` — every
branch prompt 18 and 20 built (the frame that follows a landscape photograph, the crop for a
measured portrait, the pillarbox for an unmeasured one) is exactly what `'split'` still is,
so `ProjectCard` — which never passes `variant` — is untouched (A1). `'tile'` collapses all
four of those branches into one: a fixed SQUARE frame (`.card__frame--square`,
`aspect-ratio: 1`, `route.css`), `fill` + `object-fit: cover`, whatever the photograph's
measured shape — landscape, portrait, unmeasured, or the placeholder alike (A2). This
reverses 20.5's portrait-crop rule for the design and media GRIDS specifically — see that
section, marked above. The frame is still the same `span.card__frame` element in every
branch, so the hairline border, the `--s-1` ground, the reveal's `clip-path` and the hover
scale (A4 — pargar's own 0.3 → 0.7 opacity hover is still not ported, per prompt 18 decision
ii) all keep applying with no branch-specific work.

A new `TILE_IMAGE_SIZES`, derived band by band in `CardPlate.tsx`'s header the way
`CARD_IMAGE_SIZES` is, but off pargar's OWN breakpoints (992px and 576px, `.grid--tiles`
below) rather than this site's rail-stack (900px) and rail-floor (1143px) thresholds — the
two `sizes` strings diverge below 992px because of it:

```
(max-width: 575px) 84vw, (max-width: 900px) 42vw, (max-width: 991px) 28vw,
(max-width: 1142px) 19vw, 20vw
```

A tile is a third of the content column above 992px, a half from 576 to 991.98px, and the
whole column below 576px, less the gaps BETWEEN tiles only (two `--tile-gap-x` for three
tiles, one for two) — rounded up throughout, the same rule `CARD_IMAGE_SIZES` states. The
901–991px and 576–900px bands are worth reading side by side: the rail's disappearance at
900px roughly doubles a tile's width, the same jump `CARD_IMAGE_SIZES`'s own 901–991 /
768–900 pair already shows.

### 25.3 — the CSS: one new headed block, three new tokens

`route.css` gained one block, "PARGAR'S /design AND /media TILES (prompt 25)", after the
prompt-18 card block: `.grid--tiles` (`repeat(3, …)` at ≥992px, `repeat(2, …)` from 576 to
991.98px, one column below 576px, gap `--tile-gap-y --tile-gap-x`), `.card--tile` (`display:
block`, undoing `.card`'s own two-column grid; `text-align: center`;
`contain-intrinsic-size: auto 19rem`, re-measured: ≈272px square plus its title at 1440px,
≈328px square plus its title at 390px — 19rem is the common, desktop, figure, the same
choice the split card's 9rem makes), `.card--tile .card__title` (centred, `margin-block-start:
var(--tile-title-gap)`, `--fs-md` in `--t-hi` — uppercase and tracking are inherited from the
shared `.card__title` rule, unrestated, so design and media read as one system with projects,
D2), and `.card__frame--square` (`aspect-ratio: 1`, `> img { object-fit: cover }`).
`.grid--tiles` MUST beat two rules on source order — the prompt-18 `.grid` rule, including
its own ≤767.98px one-column media rule, and `panel.css:517`'s ≤860px auto-fill rule — and
does, because it is later in this file than the first and this whole file is imported after
`panel.css`; the comment at `route.css`'s "`.grid` has exactly five users" line is updated to
say which of the five now carry `.grid--tiles` too. The now-dead `.card__list + .card__note`
rule from prompt 18 (nothing renders `.card__list` beside `.card__note` any more, on any of
the three grids) is deleted rather than left — `route.css` is not a port.

`globals.css` gained `--tile-gap-x: 0.6vw` and `--tile-gap-y: max(0.6vw, 0.75rem)` (pargar's
0.3vw either side of a tile, 0.6vw under one; the row gap's floor is the SAME 0.75rem
`--grid-gap-y` already uses, and for the same reason — 0.6vw is 2.3px on a 390px phone, where
one tile a row would read as one unbroken block without it) and `--tile-title-gap: 0.5rem`
(pargar's own gap under a tile's picture), beside `--grid-gap-x` at :293.

### The decisions

- **A1–A4, as written when this prompt was drafted, all held.** Only design and media
  change; `/projects` keeps pargar's split card. The square crop is intended — pargar's own
  thumbnails are 350×350 crops — and reverses 18's "the frame follows the photograph" and
  20's "a portrait crops to 4:3" for the design and media GRIDS only, not the detail pages
  or the gallery band. The blurb comes off the card and stays on the detail page, reversing
  DesignCard's prompt-18 "no explanation removed from a card". The site's own hover
  (`scale(1.04) → 1`, the exposure filter) stays; pargar's opacity hover is still not
  ported.
- **D1 — three a row at ≥992px, no drop to two in the 992–1142px band.** Computed rather
  than assumed: in that band, where the rail sits at its 15rem floor, a tile ranges from
  ≈173px (at 992px) to ≈213px (at 1142px) — comfortably above the ~160px floor the prompt
  set as the trigger to drop to two. Three a row holds all the way from 992px up, with no
  rail-aware exception.
- **D2 — the site's own uppercase and tracking are kept on `.card--tile .card__title`.**
  Pargar's own titles are mixed case; this site's design, media and projects titles now all
  read as one system rather than pargar's grid reading differently from the other two.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass. New:
  `plates.test.tsx`'s `tile` variant cases (a landscape, a portrait, an unmeasured
  photograph and the placeholder all crop to `.card__frame--square` with `fill`; `split`
  still defaults and is unaffected); `DesignCard.test.tsx` and `MediaCard.test.tsx` (the
  picture and the title render, `.card__list` / `.card__note` / `.card__body` do not, the
  rendered text contains no year, category or kind, the tile frame is `--square` not
  `--natural` or `--crop`, and the link resolves in both locales).
- **The compiled CSS**, read out of `next build`'s output rather than a browser: `.grid--
tiles`, `.card--tile`, `.card--tile .card__title` and `.card__frame--square` all compiled
  with exactly the declarations `route.css` states, and `--tile-gap-x` / `--tile-gap-y` /
  `--tile-title-gap` all compiled with their stated values. The dev server's streamed HTML
  for `/en/design` and `/en/media` carries `class="grid grid--tiles"` and the redrawn
  square-plus-title-bar skeleton on the loading fallback, in both locales.
- **Not verified — no browser tool is available in this session, and the dev database has
  no design or media rows to render (prompt 24's own "Not verified" already recorded the
  second half of this).** The populated tile grid at 1440/1024/800/600/390px in either
  locale; the three-, two- and one-a-row breakpoints actually landing at 992px and 576px in
  a real viewport; the hover scale and the `CardReveal` wipe on real tiles; `/en/projects`
  pixel-identical to before (its markup and compiled CSS are unchanged, but not eyeballed);
  RTL with real content; a slow-network reload showing the new skeleton then the real tiles
  with nothing jumping; JavaScript disabled. `/en/design?category=…` and `/en/media?type=…`
  still answer 200 with the empty state, unchanged from prompt 24 — there is still nothing
  to filter in this database.

## Videos on media entries (prompt 26)

A media entry — a lecture, an exhibition — can carry an ordered list of videos, and its
public page has a Videos section that plays them. The files live on the VPS's own disk under
`UPLOAD_DIR`, beside the photographs. There is no object storage, no transcoding, no HLS/DASH,
no streaming server and no third-party host: the public page renders a plain
`<video src="/api/media/…">` inside media-chrome's controls, and the BROWSER loads, buffers
and seeks through ordinary HTTP Range requests. The one server-side requirement is that
`/api/media` answers those with 206, and it does now.

```
  src/common/lib/files/range.ts                 parseByteRange — the Range header vs. a size. PURE
  src/common/lib/files/sniff.ts                 sniffVideo — MP4 ftyp / WebM EBML, QuickTime named. PURE
  src/common/constants/uploads.ts               the video types, 500 MB, STORED_VIDEO_PATH_PATTERN, SERVABLE_EXTENSIONS
  src/common/services/upload-store.ts           storeStream (to disk, never buffered); openStoredFile(range)
  src/app/api/media/[...path]/route.ts          206 / 416 / Accept-Ranges — for every stored file
  src/app/api/uploads/video/route.ts            POST — session, Content-Length, then the stream
  src/common/services/schema.ts                 media.videos — one nullable JSON column
  drizzle/0009_media_videos.sql                 ALTER TABLE `media` ADD `videos` text
  src/common/schemas/video.ts                   read (tolerant) / write (strict) / toLocaleVideos / UploadedVideo
  src/modules/dashboard/components/useUploadRequest.ts   the XHR, extracted from ImageUploadField
  src/modules/dashboard/components/VideoUploadField.tsx  the video uploader, a form-tier field
  src/modules/dashboard/components/VideoListField.tsx    the ordered rows: video, poster, caption pair
  src/modules/dashboard/schemas/video.ts        the form row and its two conversions
  src/common/components/video/                  VideoPlayer — the ONLY folder that imports media-chrome
  src/modules/media/components/MediaVideos.tsx  the section, a Server Component
  src/common/styles/route.css                   "VIDEOS ON A MEDIA ENTRY (prompt 26)" — .vplayer, .vlist
  src/app/globals.css                           four theme-invariant *-on-image tokens
```

### Range serving — `/api/media` answers 206

Before this prompt the route always answered 200 with the whole file and no `Accept-Ranges`.
For a `<video>` that breaks two things: Safari refuses to play the file at all, and no browser
can seek past what has already downloaded. Now, for EVERY stored file (images included — it
costs nothing):

| Request                                    | Answer                                                              |
| ------------------------------------------ | ------------------------------------------------------------------- |
| no `Range`                                 | 200, the whole file, `Accept-Ranges: bytes`                         |
| `bytes=a-b`, `bytes=a-`, `bytes=-N`        | 206, `Content-Range: bytes a-b/size`, `Content-Length` of the range |
| a range starting at or past the size       | 416, `Content-Range: bytes */size`                                  |
| multi-range, another unit, a malformed one | 200, the whole file — deliberately; see below                       |

**A multi-range request is answered whole, on purpose.** Honouring it means a
`multipart/byteranges` body, and nothing asks for one: a `<video>` sends one range at a time.
RFC 9110 lets a server ignore a Range it will not honour, and a correct whole file beats a
hand-rolled multipart encoder with no caller. `If-Range` is not read either: the bytes at a
stored path can never change (generated per upload, `immutable`), so every range of a URL is a
range of the same file.

The parsing is `parseByteRange` in `common/lib/files` — pure, with its own tests (valid,
open-ended, suffix, beyond the size, malformed, multi-range). It needs the file's size, which
only the store can read, so the route hands the raw header to `openStoredFile(segments,
range)`, which replaced `openStoredImage` (the route was its only caller) and streams exactly
`start..end` through `createReadStream({ start, end })`. **The one 404 for every refusal, the
`immutable` cache header and `nosniff` are unchanged**, and a range is only looked at once the
path has resolved to a real file.

### The streaming store, and why it is not `storeImage`

`/api/uploads` COLLECTS an image into one buffer and then sniffs it — correct at 8 MB, because
the dimension check reads a JPEG's `SOFn` marker, which can sit 60 KB in. A video is up to
500 MB, and holding that per concurrent upload is how a small VPS runs out of memory. So
`storeStream(body, { limit, sniffBytes, sniff })`:

1. holds chunks only until `sniffBytes` (4 KB) have arrived, and sniffs that head ONCE;
2. on a refusal cancels the reader — no file was ever created;
3. on a pass generates the path (the extension comes from the sniff, as for images), opens
   `<path>.<random>.part` with `wx`, writes the head, then appends every later chunk as it
   arrives, AWAITING each write before reading the next chunk — so the disk's pace is the
   socket's pace and the heap holds one chunk;
4. past the limit, or when the body stops arriving (a closed tab, Node's request timeout),
   cancels the reader, closes and UNLINKS the `.part`, and says why (`too-large`, `aborted`);
5. on success closes and renames atomically, exactly as `storeImage` does.

`storeImage` and `/api/uploads` are untouched. The store's tests walk the directory for real
(`listAllStoredPaths` filters by pattern and would never show a `.part`) and assert that every
failure leaves the disk exactly as it was — including a body that passes a tiny limit
mid-stream, after the file was already open.

`resolveStoredPath`'s allowlist is now `SERVABLE_EXTENSIONS` (the five image formats plus
`mp4` and `webm`, nothing else), `CONTENT_TYPE_BY_EXTENSION` gained the two video types, and
`listAllStoredPaths` lists videos too so the documented sweep sees every stored file.

### `POST /api/uploads/video`

Beside `/api/uploads`, in the same style, and it authenticates itself for the same reason
(the proxy matcher excludes `api`). The order: `readSession()` first and 401 **before a byte
is read**; `Content-Length` against `MAX_VIDEO_UPLOAD_BYTES` as a courtesy (413 — a claim,
never the enforcement); then `storeStream` with `sniffVideo`, which enforces the cap on the
running total (413 mid-stream) and the sniff (422). Every 413/422 body is keyed `video`, the
name the video field registers under. It answers `UploadedVideo` — `{ path, bytes }`, declared
in `common/schemas/video.ts` beside the column's schemas, the way `UploadedImage` lives in
`schemas/image.ts`. No width, height or duration: reading those means walking the container
past its first box (an MP4's `moov` may sit at the end), and no render needs them — the
`<video>` reads its own metadata.

`src/app/api/uploads/video/__tests__/route.test.ts` runs the route against a real temporary
`UPLOAD_DIR` with the cap mocked to 64 KB: 401 without a session (the body never pulled), 413
by `Content-Length` (never pulled), 413 mid-stream (nothing on disk, the body abandoned rather
than drained), 422 for a `.mov`, 422 for a text file, 422 empty, 200 for a tiny MP4 header.

### The sniff, and its limits

`sniffVideo` in `common/lib/files/sniff.ts` (a new folder, because prompt 27 adds `sniffPdf`
there and neither is an image):

- **MP4:** bytes 4–7 are `ftyp`. The major brand at 8–11 is read and `qt  ` — a QuickTime
  `.mov` — is refused with its own message, "That is a QuickTime (.mov) file. Export it as MP4
  (H.264) and upload that." An old QuickTime file with no `ftyp`, opening straight into a
  `moov` / `mdat` / `wide` / `free` / `skip` atom, gets the same message.
- **WebM:** the EBML magic `1A 45 DF A3` and a `DocType` element reading `webm`. A Matroska
  `.mkv` (`matroska`) is refused as unrecognized.
- Anything else: "That file is not an MP4 or WebM video."

**It proves the CONTAINER, not the codec.** An MP4 can hold H.264, HEVC, AV1 or ProRes, and
naming the codec means parsing the `moov` atom, which may be the last thing in the file. So an
HEVC MP4 passes here and will not play in Firefox. That is why the uploader's help text says
"MP4 with H.264 video and AAC audio plays in every browser" — the owner exports that, and
nothing pretends to check it.

### `media.videos`, and migration 0009

One column, `videos` TEXT, NULLABLE with no default — a JSON array of `{ path, poster,
captionEn, captionFa }`. ONE column rather than an `_en`/`_fa` pair like the galleries: a
video's file and poster are the same in both languages and only its captions differ, so there
is no alignment to keep. `poster` is a stored IMAGE path or null; the captions are optional
strings.

`drizzle/0009_media_videos.sql` is a single `ALTER TABLE \`media\` ADD \`videos\` text;` — read
before applying; no table rebuild. The dev database (`kavan.db`) was backed up to
`kavan.db.bak-before-prompt-26`and migrated to 0009 (10 rows in`__drizzle_migrations`).

**The owner, for `data/kavan.db` (compose) and for production** — back the database up
first; the build reads the database, so migrate BEFORE building against it:

```bash
cp data/kavan.db data/kavan.db.bak-before-prompt-26     # or the production database file
npm run db:migrate                                       # compose's `migrate` service runs this on deploy anyway
```

No backfill: every existing row reads NULL as "no videos".

**The Bans rule was the first thing written, not the last.** `videoItemSchema` normalizes an
ABSENT key on every leaf (`path` → null, `poster` → null via `embeddedImagePath`, captions →
`''`), and `videosColumn = jsonArray(videoItemSchema)` reads NULL and junk JSON as `[]`.
`common/schemas/__tests__/video.test.ts` pins that FOR THIS COLUMN BY NAME through
`mediaRowSchema.shape.videos` — NULL, unparseable JSON, a missing-key item, a real list read
back in order, a bad path degraded per item, and a whole row with `videos: null`. The write
side is `videoItemWriteSchema`, a `strictObject` whose `path` must match
`STORED_VIDEO_PATH_PATTERN` and whose `poster` must match `STORED_IMAGE_PATH_PATTERN` or be
null — which is why **`STORED_IMAGE_PATH_PATTERN` was not widened**: an image column must never
accept a video path, and a poster must never be one.

Wired through `mediaRowSchema` (`videos: videosColumn`), `toLocaleMedia` (`videos:
toLocaleVideos(…)` — this locale's caption, nothing borrowed from the other), `Media` (and NOT
`MediaSummary`: no list plays anything, so the card's type does not carry them),
`mediaCreateSchema` (`z.array(videoItemWriteSchema)`), and **`media-repository.ts`'s
`JSON_FIELDS`**, which the prompt did not name and which would otherwise have written
`'[object Object]'`. `scripts/ci-fixture.ts` writes `videos: []`. No new cache tag: the column
belongs to an existing record, and the actions purge `media` and `media:<slug>` as before.

### The dashboard: one extracted hook, two new fields

**`useUploadRequest({ endpoint, maxBytes, localPreview })`** is `ImageUploadField`'s XHR,
moved with no behaviour change (its own commit): the real `onprogress` percentage,
abort-on-replace, the client-side size check as feedback, the 401 copy, `mapError` on the
envelope, and the object-URL preview's revocation (only the image field asks for one).
`formatBytes` moved beside it. It takes no field key: `mapError` already reads the envelope's
first field message, `{ image: […] }` and `{ video: […] }` alike. Every existing dashboard test
passed untouched.

**`VideoUploadField`** is the image field's shape: a form-tier field whose value is the stored
path string, the `sr-only` input with a styled label as the keyboard path, the drop zone as an
enhancement, the real progress bar, failures through `ResultRegion`. While uploading it shows
the file's NAME and the percentage; once the file lands, a small muted `<video
preload="metadata" controls>` of the STORED URL — never a blob, the stored-URL rule. An upload
in flight can be CANCELLED (abort only, keeping whatever the field held); Remove clears the
path. Help: "Drop a video here, or use the button. MP4 or WebM, up to 500 MB. MP4 with H.264
video and AAC audio plays in every browser."

**`VideoListField`** is `GalleryField`'s model: one ordered list through `SortableList` with
`commit.to === 'form'`, so a reorder posts nothing and is saved with the record. Each row is a
required `VideoUploadField` (an empty row is invalid, as an empty gallery row is), an optional
`ImageUploadField` for the poster (`itemLabel` "poster"), and an optional `LocaleFieldPair` for
the caption. `MediaForm` gained a **Videos** section between Facts and Photographs. The form
and submission schemas carry `videos` (`schemas/video.ts`: `videoFormItemSchema`,
`toVideoColumn`, `toVideoFormItems`); `media-actions.test.ts` covers a bad path (traversal,
image path, empty, `.mov`) as a 422 on `videos` with nothing written, a video path refused as a
poster, and a valid list written in order with the empty poster as `null` and read back as the
same rows. Every new `tr()` literal and the route's three refusals have Persian in
`i18n/fa.ts`.

### The player: `common/components/video/`, re-skinned by custom property

`VideoPlayer` (`'use client'`) takes `{ src, poster, label }` and renders `MediaController`
around `<video slot="media" preload="metadata" playsInline>`, a `MediaLoadingIndicator`, and a
`MediaControlBar` of play, time range, time display (`showDuration`), mute, volume and
fullscreen. It is reached from this folder ONLY — the one-folder pattern
`common/components/lightbox/` set. There is no lint rule fencing it (there is none for the
lightbox either; `no-restricted-imports` is last-config-wins, `eslint.config.mjs:13`), so it
is checked by `grep -rn "from 'media-chrome" src` → only `common/components/video/`.

- **The control bar is `dir="ltr"` in both locales.** A timeline is a picture of time, not a
  line of text; every RTL media player runs it left to right. Verified: on `/fa` a click at
  80% from the LEFT seeks to 80%.
- **Re-skin through custom properties only** (`.vplayer` in `route.css`): media-chrome draws
  its controls in shadow DOM, so a property is the one supported door. Every value is a token.
  The controls sit over video frames, which do not change with the theme, so they use four
  NEW theme-invariant tokens in `globals.css` — `--ground-on-image`, `--scrim-on-image`,
  `--rule-on-image`, `--rule-on-image-hi` — beside `--t-on-image` / `--a-on-image` and for
  the same reason (the light block does not redefine them). Radius 0, the range thumb
  included. The frame is 16:9 before the metadata arrives, so nothing jumps; another shape is
  letterboxed, never cropped.
- **No transition is added.** The library's own (the bar fading on idle) sits on light-DOM
  children of the controller, where `base.css`'s reduced-motion rule reaches it.
- **The custom cursor.** Under `html.has-cursor` the native pointer is hidden; the controls'
  own `cursor: pointer` lives in shadow DOM where `base.css` cannot reach, so
  `--media-cursor: none` keeps a second pointer from appearing over them. And `#cursor` is
  outside the element media-chrome puts in fullscreen, so — as the lightbox found in prompt
  22 — the player suspends the custom cursor (`useSuspendCursor`) while it is fullscreen.
  Verified: `has-cursor` off in fullscreen, back on after.
- **`tabIndex={-1}` on the `<video>` is not decoration.** `<media-controller>` sets it on its
  media element the moment the custom element upgrades, which is BEFORE React hydrates, so a
  server render without it was a hydration-mismatch warning on every player (seen in the
  browser, not by the gate). The controller owns the keyboard; its buttons are the tab stops.
- **Strings.** A client leaf takes no catalog (prompt 8), so the video's accessible name
  arrives as `label`. **media-chrome 4.19.2 ships no Persian translation** (`dist/lang/`: de,
  en, es, fr, pt, zh-CN, zh-TW), so its own control labels and tooltips ("Play", "Mute",
  "Enter fullscreen mode") stay in English on `/fa`. Owed, not fixed: registering a Persian
  dictionary through the library's i18n would be the fix, and its strings would join the list
  below.

### The Videos section — `MediaVideos`

A Server Component in `modules/media`: when `entry.videos` is non-empty, a
`section.detail__videos` with `h2.sheet__h` "Videos" / "ویدیوها" (new catalog key
`media.videos`), then an `ol.vlist` of one `figure` per video — the player, and a
`figcaption` when this language has a caption. Nothing at all when the list is empty, so an
entry without videos renders exactly as before. The player's accessible name is the caption,
else the entry's title numbered when there are several ("… · ۲" on `/fa`; the catalogs may not
hold a placeholder, so the name is assembled here). The viewer's sidebar (`LightboxAside`)
does not include videos — it is a photograph viewer. `MediaDetail.test.tsx` mocks
`@/common/components/video` (media-chrome registers custom elements jsdom does not need) and
asserts: no section and no heading without videos; one player per video in order, the caption
under its own video and no empty `figcaption`; the position after the note and before the
first plate; the Persian heading and digits.

### The decisions

- **A1 — media-chrome, and several videos per entry.** As written.
- **A2 — `MAX_VIDEO_UPLOAD_BYTES` = 500 MB**, a product limit in `constants/uploads.ts`, not an
  environment variable. A one-line change; the route test mocks it rather than depending on
  the number.
- **A3 — MP4 and WebM only**, `.mov` refused with its own message, no server-side conversion.
- **A4 — no reverse proxy today.** The app is published directly on port 5624 (the
  `compose.yaml` deploy, commit fc47c55). **If a proxy such as nginx is ever put in front, its
  `client_max_body_size` must be at least 500m, or it answers 413 before a byte reaches the
  route, and `proxy_request_buffering off` is advisable** — otherwise nginx spools the whole
  upload to its own disk before forwarding it, which doubles the disk I/O and makes the
  dashboard's progress bar reach 100% long before the app has received anything. No proxy was
  added.
- **D1 — the section sits after the note and before the head photographs.** As recommended: a
  recording is primary content for a lecture or an exhibition. The alternative (after the
  facts) is a one-line move in `MediaDetail.tsx`.
- **D2 — a long upload and Node's request timeout. MEASURED: IT IS CUT OFF. OWED, NOT FIXED.**
  Against `npm run build && npm start`, a 42 MB file sent at 120 KB/s was answered **408 Request
  Timeout after 304 s**, with 37 MB received; `storeStream` saw the body error, answered
  `aborted` and unlinked its `.part` (none left). The cause is Node's `server.requestTimeout`,
  300 000 ms by default since Node 18, checked every 30 s (hence 304). **Next 16.3 neither sets
  nor exposes it**: `node_modules/next/dist/server/lib/start-server.js` creates the server with
  `http.createServer(requestListener)` and sets only `keepAliveTimeout` (from `next start
--keepAliveTimeout` or `KEEP_ALIVE_TIMEOUT`); there is no `next.config` key, CLI flag or
  environment variable for `requestTimeout`, and the standalone `server.js` calls the same
  function. In practice: a full 500 MB file needs an upload speed of at least ~1.7 MB/s
  (~14 Mbit/s) to land within 300 s; below that the dashboard shows the network error. The
  fix has to live outside Next, and it is the owner's call which:
  (a) a preload — `NODE_OPTIONS="--require /app/server-timeouts.cjs"` in the `Dockerfile` —
  that wraps `http.createServer` to set `requestTimeout` (0, or an hour) on the server Next
  creates; small, but it patches a Node built-in from outside;
  (b) resumable, chunked uploads (each part a request well under 300 s, reassembled on disk) —
  the robust answer, and a real piece of work;
  (c) lower `MAX_VIDEO_UPLOAD_BYTES` to what the owner's connection sends in 300 s.
  Until one is chosen, an owner on a slow connection should upload over a faster one, or
  export at a lower bitrate.
- **D3 — a poster is optional**, accepted as recommended. Without one, Safari on iOS shows the
  player's dark ground until play; the poster field's help text says so, and the owner can add
  one. No `#t=0.001` fragment trick — it was not verifiable on iOS here.

### Orphaned video files — owed, as images are

A video is written when it is uploaded, before the record is saved, so an abandoned form, a
replaced video or a deleted entry leaves a file nothing references — the same gap images have
had since prompt 10 (decision "Orphans are reclaimed by a documented SWEEP"). It matters more
here: one orphaned lecture is hundreds of megabytes. `listAllStoredPaths()` now lists videos
too, so the sweep's set difference must also read `media.videos[].path` and
`media.videos[].poster` as referenced. The sweep itself is still not built. During this
prompt's own verification, the first (aborted) dashboard run left two videos unreferenced in
the scratch upload directory — exactly this gap.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (82 files,
  939 tests). The standalone trace still carries only `src/common/services/*`, no `src/app`
  and no `public/`: `storeStream`'s `open` carries the same `turbopackIgnore` as the reads.
- **In a browser** (headless Chromium 1243 over Playwright, the dev server, then `npm run
build && npm start`), against a COPY of the migrated dev database and a scratch
  `UPLOAD_DIR`, so nothing touched `kavan.db`'s content or `uploads/`. The test videos were
  recorded in Chromium itself (`MediaRecorder`): a 142 MB H.264 MP4 and a VP8/Opus WebM.
  - `/dashboard/media/new`: two videos with REAL progress (the MP4 sampled 0 → 14 → 29 … 100
    over 31 s), a poster on one, captions (English on one, Persian on both), a keyboard reorder
    (Space, ArrowUp, Space — the poster and captions moved with their row), saved; after a
    reload the rows, their order and the captions persist, and the database holds the list. A
    fake `.mov` answered the QuickTime message under the field; a text file renamed `.mp4`
    answered "That file is not an MP4 or WebM video." Screenshots at 1440 and 390.
  - `/en/media/<entry>` and `/fa/media/<entry>`: the section after the note and before the
    plates, the players in order, each caption in its own language and none borrowed, the
    control bar `ltr` on `/fa`, 16:9 (1166 × 656 at 1440, 328 × 184 at 390, no sideways
    scroll). Play, pause, a seek to 80% by clicking the bar, mute, fullscreen in and out all
    work; the network shows every video request as 206 with a `Content-Range`, and a seek
    issues a NEW ranged request at the new offset. No hydration warning after the `tabIndex`
    fix.
  - `curl`: `Range: bytes=0-99` on a stored video → 206, `Content-Range: bytes
0-99/142055896`, `Content-Length: 100`, `Accept-Ranges: bytes`; past the size → 416 with
    `bytes */142055896`; a suffix → the last bytes; a multi-range → 200 whole; an image with
    no Range → 200 with `Accept-Ranges`; a traversal with a Range → 404.
  - **Memory**, on `npm start`: a 300 MB upload at full speed moved the server's RSS from 171
    to at most 218 MB; the same file throttled to 20 MB/s held 177–211 MB for the whole 15 s —
    flat, not +300 MB. A chunked 540 MB body with no `Content-Length` → 413 after ~500 MB, no
    file and no `.part` left.
  - **Firefox 1543** (Playwright): both videos play, the bar is `ltr` on `/fa`, and the
    requests are 206 at several offsets. A seek to 18 s landed at 0.9 s — traced to the
    FIXTURE, not the server: MediaRecorder writes a fragmented MP4 whose `moov` holds no total
    duration, so Firefox knows only the first fragment until it reads further. (Its WebM
    likewise shows `0:00` duration, having no duration header.)
- **Not verified:** **Safari / WebKit** — Playwright's WebKit 2359 downloaded but will not
  launch without host libraries (`npx playwright install-deps`, a system change not made here),
  so the reason Range support exists was not observed in the browser that needs it most, nor
  D3's iOS poster behaviour; a real exported (non-fragmented) H.264 + AAC MP4 — there is no
  encoder on this machine, so seeking an ordinarily-indexed file in Firefox was not seen; a
  real phone; the light theme's player (the tokens are theme-invariant by construction, not
  eyeballed); drag-and-drop of a file onto the zone (the input path was used); media-chrome's
  keyboard shortcuts.
- **Seen, not caused here:** the dev overlay logs "Next.js encountered runtime data during
  prerendering" for `/dashboard/media/new`; nothing under `src/app/(dashboard)` changed in this
  prompt.

## A PDF on design works (prompt 27)

A design work can carry ONE PDF — a presentation, a set of drawings — and its public page draws
that PDF in place, in the site's own viewer. The file lives on the VPS's disk under
`UPLOAD_DIR`, uploaded and served exactly like prompt 26's videos: no third-party viewer, no
CDN, no Google Docs embed. The viewer is react-pdf (pdf.js), loaded client-side only; its worker,
cMaps, standard fonts and WebAssembly decoders all come from this app's own origin.

```
  src/common/constants/uploads.ts               ACCEPTED_PDF_TYPES, PDF_ACCEPT_ATTRIBUTE, 50 MB, STORED_PDF_PATH_PATTERN, SERVABLE_EXTENSIONS + pdf
  src/common/lib/files/sniff.ts                 sniffPdf — `%PDF-` in the first 1024 bytes. PURE
  src/common/services/upload-store.ts           pdf -> application/pdf; the sweep's listing sees PDFs
  src/app/api/uploads/pdf/route.ts              POST — session, Content-Length, then storeStream + sniffPdf
  src/app/api/media/[...path]/__tests__/        a stored .pdf: Accept-Ranges, and 206 for a Range
  src/common/schemas/pdf.ts                     pdfPath (read, tolerant) / pdfPathWrite / toLocalePdf / UploadedPdf
  src/common/services/schema.ts                 design_works.pdf_file — one nullable text column
  drizzle/0010_design_pdf.sql                   ALTER TABLE `design_works` ADD `pdf_file` text
  src/common/schemas/design-work.ts             pdfFile on the row and the write; `pdf` on DesignWork (not the summary)
  scripts/copy-pdfjs-assets.mjs                 pdfjs-dist/{cmaps,standard_fonts,wasm} -> public/pdfjs/ on predev/prebuild
  src/common/components/pdf/                    PdfViewer (the ONE export) · PdfDocument (react-pdf) · PdfFrame
  src/modules/design/components/DesignPdf.tsx   the section, a Server Component
  src/modules/dashboard/components/PdfUploadField.tsx   the uploader, a form-tier field
  src/modules/dashboard/schemas/pdf.ts          pdfPathField — '' or a stored PDF path
  src/common/styles/route.css                   "A PDF ON A DESIGN WORK (prompt 27)" — .detail__pdf, .pdfv
```

### The upload: `POST /api/uploads/pdf`, and why it is its own route

The video route's twin, in the same order: `readSession()` first and 401 **before a byte is
read**; `Content-Length` against `MAX_PDF_UPLOAD_BYTES` as a courtesy (413); then `storeStream`
with `sniffPdf`, which enforces the cap on the running total (413 mid-stream, no file and no
`.part` left) and the sniff (422, "That file is not a PDF."). Every 413/422 body is keyed `pdf`.
It answers `UploadedPdf` — `{ path, bytes }`, in `common/schemas/pdf.ts` beside the column's
schemas. A PDF is at most 50 MB and is STILL streamed: the store that never holds a body in
memory already existed, and 50 MB per concurrent upload is what it was written to avoid.

**Two short routes, not one helper** (the prompt asked for a helper if it made neither route
harder to read). Everything with logic in it is already shared — `readSession`, `storeStream`,
the envelope type. What is left in each route is the order of the checks, spelled top to
bottom, and that order is the security argument each route's header makes. A helper taking a
limit, a sniff, a field key and a map from refusals to sentences would be as long as the route,
would move the order out of sight of the header that argues it, and would change prompt 26's
tested route for no behaviour. So the two stay separate and deliberately alike.

`src/app/api/uploads/pdf/__tests__/route.test.ts` runs against a real temporary `UPLOAD_DIR` with
the cap mocked to 64 KB: 401 (body never pulled), 413 by header (never pulled), 413 mid-stream
(nothing on disk, abandoned rather than drained), 422 for a JPEG labelled `application/pdf`,
422 empty, 200 for a minimal one-page PDF whose `xref` offsets are real.

### The sniff, and what it does not prove

`sniffPdf` accepts a file when `%PDF-` appears anywhere in its first 1024 bytes
(`PDF_SNIFF_BYTES`) and refuses everything else. The specification's file-header clause puts
`%PDF-` first; Acrobat's implementation notes and pdf.js accept up to 1024 bytes of junk before
it, and some generators and mail gateways really do prepend some — so the rule is "what readers
open", no more. It proves the HEADER, not the document: a file that opens with `%PDF-` and is
broken after it passes, and pdf.js on the public page then shows the viewer's error state with
the download link still there. Tests: a real header, one at offset 100, one past 1024, a text
file, a JPEG, an empty buffer and a truncated header.

### Serving

`pdf` joined `SERVABLE_EXTENSIONS` and `CONTENT_TYPE_BY_EXTENSION` (`application/pdf`); nothing
else about `/api/media` changed — one 404 for every refusal, `immutable`, `nosniff`, and prompt
26's Range support, which is what lets pdf.js fetch a large PDF in pieces. Seen in the browser:
a 10 MB PDF loads as one 200 (streamed, then cancelled by pdf.js) followed by 206 range requests
at several offsets. `listAllStoredPaths` lists PDFs too, so the documented sweep sees them.
`src/app/api/media/[...path]/__tests__/route.test.ts` is the route's first test file: a stored
`.pdf` is served whole as `application/pdf` with `Accept-Ranges: bytes`, and `bytes=0-7` is a 206
with `Content-Range: bytes 0-7/<size>` and exactly those bytes.

**What defends against a PDF's own content (A3)** — recorded beside the SVG note in
`constants/uploads.ts`. Only the signed-in owner uploads. pdf.js parses the file in a Web Worker
and draws it to a `<canvas>`; react-pdf does not load pdf.js's scripting sandbox, so a PDF's
embedded JavaScript never runs. **pdfjs-dist 6 has no `isEvalSupported` option any more** (the
prompt asked for `isEvalSupported: false` and to say so if it was gone): the option was removed
with the code path it guarded, and `grep "new Function("` over `pdf.mjs`, `pdf.worker.mjs` and
`pdf.worker.min.mjs` finds nothing — there is no eval path left to disable, so the option is not
passed (react-pdf's `Options` type would refuse it). A PDF opened directly (the download link,
"Open PDF") is `application/pdf` with `nosniff`, so the browser hands it to its own PDF viewer,
never to its HTML parser. That is the whole of the defence.

### `design_works.pdf_file`, and migration 0010

One column, `pdf_file` TEXT, NULLABLE with no default, holding a stored path
`YYYY/MM/<32 hex>.pdf`. One column, not an `_en`/`_fa` pair: the owner chose one PDF per work,
the same file in both languages (A1). `drizzle/0010_design_pdf.sql` is a single
``ALTER TABLE `design_works` ADD `pdf_file` text;`` — read before applying; no table rebuild.
The dev database (`kavan.db`) was backed up to `kavan.db.bak-before-prompt-27` and migrated to
0010 (11 rows in `__drizzle_migrations`). It holds no design works at all (and no media), so
nothing was backfilled or needed to be.

**The owner, for `data/kavan.db` (compose) and for production** — back the database up first;
the build reads the database, so migrate BEFORE building against it:

```bash
cp data/kavan.db data/kavan.db.bak-before-prompt-27     # or the production database file
npm run db:migrate                                       # compose's `migrate` service runs this on deploy anyway
```

No backfill: every existing row reads NULL as "no PDF".

**The Bans rule, pinned by name.** Read side: `pdfFile: pdfPath` —
`z.string().regex(STORED_PDF_PATH_PATTERN).nullable().catch(null)`, `imagePath`'s shape, so
NULL and anything that is not a stored PDF path (an image path, a traversal, a number) read as
"no PDF". `common/schemas/__tests__/pdf.test.ts` pins it through
`designWorkRowSchema.shape.pdfFile` and through a whole row with `pdfFile: null`. Write side:
`pdfPathWrite` — `.nullable()` with no catch, `imagePathWrite`'s shape — and the key is required
by the `strictObject` (a submission without it is refused, not defaulted). `STORED_IMAGE_PATH_PATTERN`
and `STORED_VIDEO_PATH_PATTERN` were NOT widened.

Wired through `designWorkRowSchema`, `toLocaleDesignWork` (`pdf: row.pdfFile ? { src:
mediaUrl(row.pdfFile) } : null`, via `toLocalePdf`), `DesignWork` (and NOT `DesignWorkSummary`:
a card is a picture and a title, as `MediaSummary` leaves out its videos),
`designWorkCreateSchema`, and `scripts/ci-fixture.ts` (`pdfFile: null`). It is a plain text
column, so `design-work-repository.ts`'s `JSON_FIELDS` did not change. No new cache tag: the
actions purge `design-works` and `design-work:<slug>` as before.

### pdf.js's static files: `scripts/copy-pdfjs-assets.mjs`

pdf.js fetches data files at run time: the **cMaps** (character-code-to-glyph maps for CJK and
other text a PDF did not embed a mapping for), the **standard fonts** (the fourteen PDF base
fonts a PDF may name without embedding) and the **WebAssembly decoders** (JPEG 2000, JBIG2,
colour profiles). The script copies `pdfjs-dist/{cmaps,standard_fonts,wasm}` (4.1 MB) into
`public/pdfjs/`, resolving `pdfjs-dist` through `require.resolve` rather than assuming its path,
removing and re-copying each directory so a run after an upgrade leaves nothing stale, and
failing if pdfjs-dist ever stops shipping one of them. It runs from **`predev` and
`prebuild`**, so `npm run dev`, `npm run build` and the Dockerfile's `npm run build` (:113) all
produce the files and the runner's `COPY /app/public` (:144) ships them. `/public/pdfjs/` is in
`.gitignore` (a function of the installed version; committed copies would drift), in
`.dockerignore` (the builder makes its own), and in ESLint's global ignores and
`.prettierignore` (vendor output; ESLint otherwise reports four errors in the Emscripten glue).
Verified: `rm -rf public/pdfjs && npm run build` restores it.

The viewer's `OPTIONS` (a module constant, per the README): `cMapUrl: '/pdfjs/cmaps/'`,
`standardFontDataUrl: '/pdfjs/standard_fonts/'`, `wasmUrl: '/pdfjs/wasm/'` — pdfjs-dist 6 names
all three this way (`types/src/display/api.d.ts`). No `isEvalSupported` (above).

**The worker is set in `PdfDocument.tsx`, the module that renders `<Document>`**, because
react-pdf's README says it must be: assigned anywhere else, the library's own default can
overwrite it depending on module evaluation order. It is
`new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url)`, and **Turbopack (Next 16.3's default bundler) emits it as
a same-origin asset** — `/_next/static/media/pdf.worker.min.<hash>.mjs`, 1.2 MB — which the
browser's worker request loads, in `next dev` and under `next start` alike. So the fallback the
prompt allowed (copying the worker into `public/pdfjs/`) was NOT needed and the script copies no
worker.

### The viewer: `common/components/pdf/`

- **`PdfViewer`** (`'use client'`) is the folder's one export. It is
  `next/dynamic(() => import('./PdfDocument'), { ssr: false, loading })` — Next 16 allows
  `ssr: false` only inside a Client Component (the lazy-loading guide under
  `node_modules/next/dist/docs/`), hence this thin shell that the Server Component `DesignPdf`
  can render.
  The server never evaluates pdf.js: no `GlobalWorkerOptions` in `.next/server`, and neither
  `pdfjs-dist` nor `@napi-rs/canvas` is in the standalone trace. A page without a PDF requests
  none of it (seen in the browser: zero pdf.js requests on a work with no PDF).
- **The fallback is the page's shape.** `PdfFrame` — A4 portrait (`aspect-ratio: 1 / 1.414`) ~~on
  the `--s-1` ground~~ (outlined by a 1px `--rule` since prompt 31) with the loading label — is what the server renders and what
  `PdfDocument` shows until its first page is drawn, so one box stands from the HTML to the first
  page. `next/dynamic`'s `loading` receives no props from its caller, so the label reaches it
  through a small context. `PdfFrame` has its own module because importing it from
  `PdfDocument` would put pdf.js in the viewer's static graph.
- **`PdfDocument`** imports `TextLayer.css` and `AnnotationLayer.css` (text selectable, links in
  the PDF clickable) and renders a `<Document>` (`file={src}`, `options={OPTIONS}`,
  `suspense={false}`, `loading`, `error`) with ONE `<Page pageNumber width>`. The width is the stage's, from a
  `ResizeObserver` (re-fits on resize — measured 1166 → 724 px); `devicePixelRatio` is react-pdf's
  default. While the next page renders the ~~stage~~ page's box (prompt 31) keeps the last page's
  height, so the bar does not jump. An internal link in the PDF (`onItemClick`) turns to its page; an external one opens in a
  new tab with `rel="noopener noreferrer"`.
- **Controls:** ~~previous and next (ds `Button`, outline, small; disabled at the ends),~~ (since
  prompt 31: two arrow buttons OVER the page, and a reload button in the bar) a counter
  in an `aria-live="polite"` paragraph, and a download link. The viewer is focusable (`tabIndex=0`,
  `role="group"`, `aria-roledescription="PDF"`, named by the work's title), and the left/right
  arrow keys turn the page while focus is anywhere inside it (without modifiers).
- **Direction.** The stage is `dir="ltr"` in both languages — the page is a picture of paper and
  its text layer sits in the page's coordinates — so it is never mirrored (`transform: none` on
  `/fa`). ~~The bar follows the document~~ The arrows follow the document (prompt 31): on `/fa`
  "previous" is at the inline start, the RIGHT (~~measured x = 1239 vs next at 1120 at 1440 px~~
  measured x = 567 vs next at 285 at 1280 px, prompt 31). **The arrow keys follow the buttons
  they sit beside**, so on `/fa` ArrowLeft is "next" and ArrowRight "previous" — a decision this prompt did
  not spell out; flip the one line in `onKeyDown` if the owner reads it the other way.
- **The error state** shows the error label in the same frame and keeps the download link, so a
  PDF pdf.js cannot draw is still reachable.
- **Styles:** `.pdfv` in `route.css`, tokens only, logical properties only. The page itself is
  painted white by pdf.js in both themes, as the document is.
- **Strings.** A client leaf takes no catalog (prompt 8), so every word arrives in `labels`;
  digits go through `faDigits` when `locale` is `fa` ("۲ / ۱۲"). **`labels.page` is NOT a catalog
  key**, contrary to the prompt: next-intl parses every message as ICU, where `{page}` is an
  argument `t()` would try to fill, and `catalog.test.ts` ("contains no ICU-significant
  characters it does not mean") forbids `{` and `}` for exactly that reason. The template
  `{page} / {total}` holds no word to translate, so `DesignPdf` passes it as a constant.
- **Two props beyond the prompt's list:** `title` (the viewer's accessible name — `VideoPlayer`
  takes its `label` the same way) and `fileName` (`<slug>.pdf`), so the download saves
  `brass-handle.pdf` rather than 32 hex characters. `download` is still the attribute (D3).

### The PDF section — `DesignPdf`

A Server Component in `modules/design`: when `work.pdf` is not null, a `section.detail__pdf` with
`h2.sheet__h` "PDF" (catalog key `design.pdf`, "PDF" in both), then `PdfViewer` with labels from
the dictionary. Nothing at all when there is no PDF, so a work without one renders exactly as
before (seen: the article's children are unchanged). Mounted in `DesignDetail.tsx` after the
prose and before `DetailPlates` (D1); the header's order line says so. `LightboxAside` does not
include it. `DesignDetail.test.tsx` mocks `@/common/components/pdf` (pdf.js needs a worker and a
canvas jsdom lacks) and asserts: no section and no viewer without a PDF; one viewer with the right
`src` and title, after the prose and before the first plate; the Persian labels.

### The dashboard: `PdfUploadField` and the PDF section

`PdfUploadField` is `VideoUploadField`'s shape on `useUploadRequest` (endpoint
`/api/uploads/pdf`, the 50 MB cap as feedback): the `sr-only` input and styled label as the
keyboard path, the drop zone as an enhancement, the real progress bar, Cancel while uploading,
Replace and Remove, failures through `ResultRegion`. `accept="application/pdf,.pdf"`. **The
dashboard does not draw the PDF**: once stored, the preview is a PDF badge in an A4-shaped box,
the size, and an "Open PDF" link to `/api/media/<path>` in a new tab (`rel="noopener"`). The size
comes from the upload's answer, or — for a saved record opened again — from a one-byte ranged GET
whose `Content-Range` names the whole size; a ranged GET rather than a HEAD, because
`/api/media` answers HEAD by running GET, which opens a read stream a HEAD never consumes, while
the one byte here is read to the end. Help: "Drop a PDF here, or use the button. Up to 50 MB.
Shown on the work's page in a viewer, with a download link."

`DesignWorkForm` has a **PDF** section between Facts and Photographs. `pdfFile` runs through
`design-work-form.ts`: the form and submission schemas (`pdfPathField` in `schemas/pdf.ts` —
`''` or a stored PDF path, "That is not an uploaded PDF path."), `DESIGN_WORK_FORM_FIELDS`,
`EMPTY_DESIGN_WORK_FORM` (`''`), `toDesignWorkFormValues` (`?? ''`) and `toDesignWorkColumns`
(the existing `toNullablePath`, `''` -> NULL). `design-work-actions.test.ts`: a traversal, an
image path, a video path, a bare filename and a `.part` path are each a 422 on `pdfFile` with
nothing written; a valid path is written through unchanged and purges the work; the stored path
reads back into the form and NULL reads as `''`; `''` is written as NULL; a submission without the
key is refused. Every new `tr()` literal, the schema message and the route's refusal have Persian
in `i18n/fa.ts`.

### The decisions

- **A1 — react-pdf, one PDF per work, the same file in both languages.** As written.
- **A2 — `MAX_PDF_UPLOAD_BYTES` = 50 MB**, a product limit in `constants/uploads.ts`. The route
  test mocks it. A reverse proxy's body limit, if one is ever added, is already bounded by prompt
  26's 500 MB note (A4 there).
- **A3 — the PDF-content defence** is the owner-only upload, pdf.js drawing to a canvas with no
  scripting, and `application/pdf` + `nosniff` when opened directly. `isEvalSupported: false`
  could not be passed: pdfjs-dist 6 removed it along with its eval path (above).
- **D1 — after the description, before the head photographs.** As recommended, matching
  prompt 26's videos. The alternative (after the facts) is moving one line in `DesignDetail.tsx`.
- **D2 — one page at a time.** As recommended: memory stays flat on a long presentation, and it
  is a portfolio's "leaf through" reading. **Observed:** fitted to the column, a portrait page at
  1440 px is 1166 px wide and ~1650 px tall, so the bar sits a full screen below the page's top
  and turning a page with the mouse means scrolling down to the buttons and back up (the arrow
  keys avoid it). Capping the page's height at the viewport's (a `max-block-size` fit) would keep
  the page and its buttons on one screen; not done, because the prompt asked for the column
  width — the owner's call.
- **D3 — `download`.** The link saves the file (as `<slug>.pdf`). The alternative,
  `target="_blank"`, opens the browser's own viewer instead — full-screen reading, its own search
  and zoom — which the owner might prefer for long documents; it is a one-attribute change in
  `PdfDocument.tsx`.

### Authored Persian, owed a native reader

Public catalog (`design.*`): "در حال بارگذاری PDF…", "نمایش PDF ممکن نشد.", "صفحهٔ قبل",
"صفحهٔ بعد", "دانلود PDF" (and "PDF" for the heading). Dashboard (`i18n/fa.ts`): "فایل PDF",
"باز کردن PDF", the PDF section's description, the field's help text, "این فایل PDF نیست." and
"این مسیر یک PDF بارگذاری‌شده نیست.".

### Orphaned PDF files — owed, as images and videos are

A PDF is written when it is uploaded, before the record is saved; a replaced or removed PDF, an
abandoned form or a deleted work leaves a file nothing references. `listAllStoredPaths()` lists
PDFs, so the (still unbuilt) sweep must read `design_works.pdf_file` as referenced. This prompt's
own verification left such files in its scratch upload directory.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (85 files, 972
  tests). `rm -rf public/pdfjs && npm run build`: `prebuild` restored it. The standalone trace
  still carries only `src/common/services/*`; no pdf.js on the server.
- **In a browser** (headless Chromium 1243 over Playwright; everything on `next dev`, and the
  public page's checks again on `next start` for `/en` at 1440), against a COPY of the migrated dev database and a scratch `UPLOAD_DIR`, so
  `kavan.db`'s content and `uploads/` were untouched. The test PDF was generated for the purpose:
  12 pages, 10 MB (uncompressed noise images for size), a non-embedded Helvetica, a Japanese line
  in a non-embedded CID font with the predefined `UniJIS-UCS2-H` CMap, a URI link and a link to
  page 3.
  - `/dashboard/design/new`, 1440 and 390: the upload throttled to 2 MB/s showed REAL progress
    (0 → 4 → 10 … 94 → 98 over 35 s); "Open PDF" opened `/api/media/…pdf` in a new tab; created;
    after a reload the field holds the path and shows "PDF · 10 MB". A JPEG renamed `.pdf`:
    "That file is not a PDF." under the field (422). Remove + Save: the field reads "No PDF",
    and `/en` and `/fa` of that work have no PDF section and request no pdf.js file.
  - `/en/design/<work>` and `/fa/design/<work>` at 1440 and 390: the order is back link, title,
    blurb, prose, **PDF**, plates, facts; the "Loading PDF…" / "در حال بارگذاری PDF…" frame first,
    then page 1 fitted to the column (1166 px at 1440, 327 px at 390, no sideways scroll); next,
    previous and the arrow keys work (disabled at the ends); the counter reads "2 / 12" and
    "۲ / ۱۲"; the text layer is selectable ("Page 2 of 12 … 日本語のテキスト"); the URI link has
    `target="_blank"`, the internal link turns to page 3; the download saves `<slug>.pdf`;
    resizing re-fits; on `/fa` previous is at the right and the canvas is not transformed.
  - **Network:** the worker from `/_next/static/media/pdf.worker.min.<hash>.mjs`, the cMaps
    `UniJIS-UCS2-H.bcmap` and `Adobe-Japan1-UCS2.bcmap` from `/pdfjs/cmaps/`, nothing from any
    other origin; the PDF as one 200 then 206 ranges (five to ten, at several offsets). **Zero
    console warnings** — none about cMaps or `standardFontDataUrl`.
- **Not verified:** no **standard font** or **WebAssembly** file was actually fetched —
  Chromium's pdf.js drew the non-embedded Helvetica with a system font (its `useSystemFonts`
  default) and the test PDF has no JPEG 2000 / JBIG2 image; `curl` shows `/pdfjs/standard_fonts/…`
  and `/pdfjs/wasm/openjpeg.wasm` are served (200), and no warning appeared, but the path from
  pdf.js to them was not observed. **Safari / WebKit and Firefox** (WebKit still will not launch
  here without host libraries; Firefox was not run this time); a real phone; a real exported
  presentation (a linearised PDF from InDesign or Keynote); drag-and-drop onto the zone (the input
  path was used); the dark theme's viewer (the headless browser rendered the light theme).
  **`/design`'s tiles and `/media`'s videos against real content:** the dev database holds no
  design works and no media entries (32 projects only), so `/design` was seen with this prompt's
  two test works and `/media` empty; no file under `modules/media` or the tile components
  changed.
- **Seen, not caused here:** the dev overlay's "Next.js encountered runtime data during
  prerendering" for `/dashboard/login`, `/dashboard/design/new` and `/dashboard/design/[slug]`
  (prompt 26 saw it for `/dashboard/media/new`); nothing under `src/app/(dashboard)` changed.
- **`@napi-rs/canvas`** arrived as an OPTIONAL dependency of pdfjs-dist 6 (for rendering in
  Node). Nothing here renders on the server, it is not in the standalone trace and the runner
  never sees it, but `npm ci` installs its native binary (~34 MB on linux-x64) into the build
  stages' `node_modules`.

## Detail layouts on design and media (prompt 28)

Every design work and every media entry has a LAYOUT the owner picks in the dashboard:
**vertical** (one column, the sections in an owner-chosen order) or **split** (the header full
width, then two ~~equal~~ columns (`5fr` / `7fr` since prompt 31) — the photographs, the facts and the text on one side, the PDF or
the videos on the other). On both, the facts table spans the full content width, and a PDF or a
video never dominates the screen.

```
  src/common/schemas/detail-layout.ts            DETAIL_LAYOUTS, DESIGN/MEDIA_SECTION_KEYS, normalise, read + write leaves
  src/common/services/schema.ts                  layout + section_order on design_works and media
  drizzle/0011_detail_layouts.sql                two ALTER TABLE … ADD per table, nothing else
  src/common/schemas/design-work.ts, media.ts    row leaves, locale mappers (layout, sectionOrder), write schemas
  src/common/services/*-repository.ts            sectionOrder in JSON_FIELDS; NULL stays SQL NULL
  src/modules/dashboard/schemas/detail-layout-form.ts   layoutField, sectionOrderField (a permutation)
  src/modules/dashboard/components/DetailLayoutField.tsx the Layout select + the Section order list
  src/modules/design/components/DesignDetail.tsx vertical in order / split / fallback
  src/modules/media/components/MediaDetail.tsx   the same, with the related project after the split
  src/common/components/collection/DetailPlates.tsx  ~~`inSplitColumn` — a half-column `sizes` hint~~ `columnFraction` (prompt 31)
  src/common/components/pdf/PdfDocument.tsx      the page CONTAINED in width × height budget
  src/app/globals.css                            --detail-video-h, --detail-pdf-h, --detail-view-h, --pdfv-max-h, --vplayer-max-h
  src/common/styles/route.css                    "DETAIL LAYOUTS ON DESIGN AND MEDIA (prompt 28)"
```

### The columns, and migration 0011

Two columns on BOTH `design_works` and `media`:

- `layout` TEXT NOT NULL DEFAULT `'vertical'` — `'vertical' | 'split'`. Every existing row reads
  as the vertical page it already was.
- `section_order` TEXT NULL — a JSON array of that entity's section keys; NULL means the default
  order.

`drizzle/0011_detail_layouts.sql` (generated with `npm run db:generate -- --name detail_layouts`)
is exactly four statements, two per table: `ALTER TABLE … ADD \`layout\` text DEFAULT 'vertical'
NOT NULL`and`ALTER TABLE … ADD \`section_order\` text`. No table rebuild. The dev database was
backed up to `kavan.db.bak-before-prompt-28`and migrated (12 rows in`__drizzle_migrations`); it
still holds no design works and no media, so nothing needed a backfill.

**The owner, for `data/kavan.db` (compose) and for production** — back up first, and migrate
BEFORE building against it (the build reads the database):

```bash
cp data/kavan.db data/kavan.db.bak-before-prompt-28     # or the production database file
npm run db:migrate                                       # compose's `migrate` service runs this on deploy anyway
```

### Section keys and defaults — `common/schemas/detail-layout.ts`

One typed readonly constant per entity, read by the row schema, the write schema, the form and
the page. The default order is the order each page had before this prompt:

| Entity | Keys, in the default order                                |
| ------ | --------------------------------------------------------- |
| design | `description`, `pdf`, `photos`, `facts`, `gallery`        |
| media  | `note`, `videos`, `photos`, `facts`, `related`, `gallery` |

`photos` is `DetailPlates` (the cover first, then the first plates); `gallery` is `GalleryBand`;
`facts` is the `.spec` table (`DesignFacts` / `MediaFacts`). **The header is not a section** and
always comes first: design = BackLink, title, blurb; media = BackLink, eyebrow, title, quote.

**Read tolerant, write exact (the Bans rule, pinned by name).** `sectionOrderColumn(keys)` reads
NULL, junk JSON, a non-array and an absent key as the default order; it drops unknown and
repeated keys and APPENDS every missing key in its default position order, so an old row and a
section added by a later prompt never take a section off the page. `layoutColumn` reads anything
but the two values as `'vertical'`. `common/schemas/__tests__/detail-layout.test.ts` pins both
through `designWorkRowSchema.shape.*` / `mediaRowSchema.shape.*` and through whole rows. The write
(`sectionOrderWrite`) is a permutation — every key once, none unknown — or NULL; the dashboard's
`toSectionOrderColumn` writes the DEFAULT order as NULL, so a record nobody reordered keeps
following the default if it ever changes. Both keys are required by the `strictObject`s (a
submission without them is refused, as `pdfFile` is). `sectionOrder` joined both repositories'
`JSON_FIELDS`, and their `toRow` now leaves a NULL as SQL NULL rather than the string `'null'`.
`DesignWorkSummary` / `MediaSummary` leave both out (a card is a picture and a title).

### The dashboard — `DetailLayoutField`

A **Page layout** section, last in both `DesignWorkForm` and `MediaForm`: a `FormSelect` "Layout"
(Vertical / Two columns — the forms' other choices are all `FormSelect`; the ds `TabSwitch` is
the site's navigation and theme switch, not a form control) and, **only while "vertical" is
selected**, a "Section order" list: one row per section with its position, its label and ds
`Button`s "Up" / "Down", `aria-label` "Move Description up" etc., disabled at the ends. A move
writes the whole order to `sectionOrder` through react-hook-form (`field.onChange`); nothing is
posted until the record is saved through the existing Server Actions (Zod-validated, 422 on
`sectionOrder` / `layout`). The focus stays on the moved row's button in the same direction, or
on the other one when the row reached an end (seen in the browser: moving PDF to the top left the
focus on "Move PDF down"); a polite live region says "Facts: position 1 of 5". With "split" the
list is NOT rendered and the order is kept in the form and saved unchanged. No drag library, no
new dependency. `components/__tests__/DetailLayoutField.test.tsx`: the list only for vertical and
kept while hidden, the disabled ends, the moves and the focus by mouse and by Enter, Persian, axe.

### The pages

- **Vertical:** the sections in `sectionOrder`, ~~as direct children of the article (so the
  prompt-19 selectors still apply)~~ as direct children of `.detail__body` since prompt 31. A section with no content still renders nothing
  (`DesignPdf` / `MediaVideos` return null; the related project needs a project).
- **Split:** `.detail__split` under the header with `.detail__col--media` (the PDF, or the
  videos) FIRST in the source and `.detail__col--body` (plates, facts, then the description or
  the note). From 1024px it is ~~`grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)`~~
  `minmax(0, 5fr) minmax(0, 7fr)` (prompt 31) with named
  areas `"body media"`, so the body column is at the inline START — the right on /fa, the left on
  /en — with no RTL rule. Below 1024px the areas go and the columns stack in source order: the
  PDF or video first, then photographs, facts, text. The gallery band (and media's related
  project before it) follows the split, ~~full width~~ the full width of `.detail__body`. The article carries `.detail--design` /
  `.detail--media`, plus `.detail--split` when the split is drawn.
- **A split record with no PDF (design) or no videos (media) renders exactly like vertical in the
  DEFAULT order** — never an empty half (the owner's custom order belongs to the vertical
  layout; the fallback does not use it).
- **Full-width facts:** ~~`.detail--design > .spec`, `.detail--media > .spec`~~
  `.detail__body > .spec` (prompt 31) lift the 68ch
  measure (and take a `--sp-6` top margin, which collapses into the plates' own when the table
  follows them — needed now that the facts can come straight under the blurb). The prose and the
  note keep 68ch. `ProjectDetail` has neither modifier and keeps its 68ch table.
- ~~`DetailPlates` gained `inSplitColumn`: in the split its `sizes` string is prefixed with the
  half-column widths from 1024px (`41vw` = ⌈81 / 2⌉, shared out per plate the way `rowSizes`
  does; one plate `min(41vw, 80vh × ratio)`), so a half-width plate does not fetch a full-width
  photograph.~~ Replaced by `columnFraction` in prompt 31 (68vw for the column, 29vw for the
  split's body column). The geometry is untouched; `ProjectDetail` does not pass it.

### The height budgets, and how each medium honours them

| Token (`globals.css`) | Value                                          | Used by                        |
| --------------------- | ---------------------------------------------- | ------------------------------ |
| `--detail-video-h`    | `75svh`                                        | the player's height cap        |
| `--detail-pdf-h`      | `80svh`; `70svh` below 768px                   | the PDF page's height budget   |
| `--detail-view-h`     | `calc(100svh - var(--head-h) - var(--foot-h))` | the scroller's height (split)  |
| `--pdfv-max-h`        | `var(--detail-pdf-h)`; lowered in the split    | `.pdfv__stage`, `.pdfv__frame` |
| `--vplayer-max-h`     | `var(--detail-video-h)`; lowered in the split  | `.vlist__figure`               |

- ~~**Vertical, ≥1024px:** `.detail > .detail__pdf` and `.detail > .detail__videos` are 75% (9/12)
  of the content width, `margin-inline: auto`. Below 1024px, full width.~~ Removed in prompt 31:
  both are the full width of `.detail__body`.
- **Video:** `.vlist__figure` is `min(100%, var(--vplayer-max-h) × 16/9)` wide, centred; the
  player stays 16:9 inside it, so it is never taller than the budget. A portrait video is still
  contained (`--media-object-fit: contain`).
- **PDF — contained, not width-fitted:** `.pdfv__stage` carries `max-block-size:
var(--pdfv-max-h)`, and `PdfDocument` reads it back RESOLVED in pixels
  (`getComputedStyle(stage).maxHeight`), so the number lives in the stylesheet once and follows
  its media queries. `width = min(stage width, budget × page aspect)`, where the aspect is the
  page's own from pdf.js (`getViewport({ scale: 1 })`, rotation included; A4 portrait until the
  first page reports it). Re-fitted on the stage's width (`ResizeObserver`) and on the window's
  height (`resize` — a taller window changes the budget, not the width). `.pdfv__frame` (the
  placeholder, before and in place of a page) is the A4 page at the same budget, `min(100%,
budget / 1.414)`, so nothing jumps. The bar under the page takes the page's width (an inline
  `inlineSize`, `margin-inline: auto`), so its ends line up with the paper.
- **Split:** the media column is `position: sticky; inset-block-start: var(--sp-5)` from 1024px
  (`.detail__split--sticky`), and its budgets are lowered to what fits the scroller:
  ~~`--pdfv-max-h: min(--detail-pdf-h, --detail-view-h − 10rem)` (the sticky offset, the heading,
  and an English bar wrapped onto two lines in a narrow column)~~ since prompt 31
  `--pdfv-max-h` is the scroller less three `--sp-5`, `--sp-3` and `--height-control`,
  and `--vplayer-max-h:
min(--detail-video-h, --detail-view-h − 6rem)`. Stacked, nothing is sticky.

### The decisions

- **Assumptions held:** "the table" is the facts table (`.spec`); "cover" is the head plates
  (`DetailPlates`, the cover first); "right/left" is the Persian site, mirrored on /en through
  the grid's writing direction.
- **Budgets, as recommended:** 75svh for a video, 80svh for a PDF page on a desktop and 70svh on
  a phone (below 768px; a tablet takes 80svh).
- **Media's quote belongs to the header, as recommended** — it plays the blurb's role; it is not
  orderable and sits above the split.
- **The sticky offset is `--sp-5`, not the header token.** The prompt said to take
  `inset-block-start` from the header offset token; that would be wrong here. The stage is a
  FIXED grid of head, route and foot (`shell.css`), and the page scrolls inside the middle row
  (`.route__main` above 900px), which already starts under the masthead — so `--head-h` would
  pin the column a further 15vh down. `--sp-5` is the route's own top padding. Measured: the
  column holds 24px under the scroller's top while the other column scrolls on.
- **A column of SEVERAL videos is not sticky.** A sticky box taller than its scroller hides its
  own lower half until the split ends, so only ONE video (and always the PDF) pins;
  `MediaDetail` adds `.detail__split--sticky` from the count it already knows.
- **Layout control = `FormSelect`**, not `TabSwitch` (above). **The order list is a list of
  buttons**, not a drag (the prompt forbade a drag library; `SortableList`'s dnd-kit exists but
  five rows reorder in a press or two).
- **The drizzle columns are in `common/services/schema.ts`**, where every table is declared —
  the prompt placed them in `design-work.ts` / `media.ts`, which hold the Zod contracts, and
  those gained the leaves.
- **`sectionOrder` default written as NULL** (above), so an untouched record follows the default.

### Labels (content fidelity) — authored Persian, owed a native reader

Dashboard only (`i18n/fa.ts`, keyed by the English); the public catalogs gained nothing — the
public page prints no new word.

| English                                   | Persian                                   |
| ----------------------------------------- | ----------------------------------------- |
| Page layout                               | چیدمان صفحه                               |
| Layout                                    | چیدمان                                    |
| Vertical                                  | عمودی                                     |
| Two columns                               | دو ستونه                                  |
| Section order                             | ترتیب بخش‌ها                              |
| Description / PDF / Videos                | توضیحات / PDF / ویدیوها (existing)        |
| Photos                                    | تصاویر                                    |
| Facts / Related project / Gallery         | مشخصات / پروژهٔ مرتبط / گالری (existing)  |
| Note                                      | یادداشت                                   |
| Up / Down                                 | بالا / پایین                              |
| Move {section} up / down                  | بردن «{section}» به بالا / به پایین       |
| {section}: position {position} of {total} | «{section}»: جایگاه {position} از {total} |
| Choose a layout.                          | یک چیدمان انتخاب کنید.                    |
| Every section must appear exactly once.   | هر بخش باید دقیقاً یک بار بیاید.          |

Plus the Page layout section's description, the Layout field's help text and the order list's
help text (all in `fa.ts`). "Photos" is a NEW key for «تصاویر» because "Photographs" already
reads «عکس‌ها» elsewhere in the dashboard.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (87 files, 1009
  tests). New: `common/schemas/__tests__/detail-layout.test.ts`; `DetailLayoutField.test.tsx`;
  layout cases in `DesignDetail.test.tsx` and `MediaDetail.test.tsx` (a custom vertical order;
  the split's two columns and their children in order; several videos not sticky; split without
  a PDF / videos falls back to the default order); layout cases in both action tests (default ->
  NULL, custom -> the array, a missing / repeated / unknown / other entity's key -> 422, a bad
  layout -> 422, the keys required).
- **In a browser** (headless Chromium 1243 over playwright-core, `next dev` on :3217) against a
  COPY of the migrated dev database and a scratch `UPLOAD_DIR`; `kavan.db` and `uploads/` were
  not touched. Test files were generated in Chromium: a 3-page A4 PDF, a 2-slide 16:9 PDF and a
  4 s 1280×720 WebM. In the dashboard: a design work with the PDF and a media entry with the
  video were created; each was switched vertical (PDF / Videos moved to the top, then Facts moved
  to the top) and split, and saved. The order list is present for vertical and absent for "Two
  columns" (screenshots). `/fa` and `/en` at 390, 768, 1280 and 1920:
  - facts table = the content width on vertical (1037 of 1037 at 1280) and the column's width on
    split (502);
  - vertical ≥1024: the PDF / videos section 778 of 1037 (75%) at 1280, centred; full width at
    390 and 768; PDF page 452×639 at 1280×800 and 610×862 at 1920×1080 (80svh), 328×463 at 390
    (width-bound); video 778×437 at 1280, 1166×656 at 1920 — none taller than the viewport, no
    sideways scroll anywhere; the bar as wide as the page;
  - split: equal columns (502 | 502 at 1280, 762 | 762 at 1920), the media column on the LEFT on
    /fa and the RIGHT on /en, `position: sticky`; with a long description, scrolling 300px moved
    the body column 300px and the PDF column 131–147px (then held 24px under the scroller's top);
    at 390 and 768 the columns stack with the PDF / video first and nothing sticks. Split PDF at
    1280×800: 328×463, the section 24 + 583px inside the 624px scroller (/en, bar on two lines);
  - a landscape deck: 502×282 at 1280 (width-bound, its own aspect), and a height-only resize to
    1920×600 re-fitted the page to 536×301.
- **Not verified:** Safari / WebKit and Firefox (WebKit still does not launch here without host
  libraries); a real phone; the dark theme's public page (the headless runs rendered light); a
  record with real photographs (the scratch records had none, so the plates were the
  placeholder, and `inSplitColumn`'s `sizes` was read, not measured by what the browser fetched);
  a portrait video; the media column's sticky behaviour with a caption under the video.
- **Seen, not caused here:** the dev overlay's "Next.js encountered runtime data during
  prerendering" for `/dashboard/login` and `/dashboard/design/[slug]` (prompts 26 and 27 saw it).

## PDF buttons without tracking (prompt 29)

~~The PDF viewer's previous/next page buttons (`PdfDocument.tsx`) pass `tracking-normal` after
`pdfv__btn`, so they have no letter spacing:~~ SUPERSEDED BY PROMPT 31: the two text buttons are
gone (icon arrows over the page carry no text), so nothing here applies to the viewer any more.
The rule stands for anything new: no letter spacing on Persian text. The original note: tracking on Persian script breaks the joining of
letters. `buttonVariants`' base is untouched and every other Button keeps `tracking-mid-kavan`.
`cn()`'s tailwind-merge tracking group lists the `-kavan` steps (`lib/utils.ts`), so
`tracking-normal` replaces `tracking-mid-kavan` (checked by calling `cn` directly), and no CSS
rule was needed. The download link, counter and other buttons are unchanged.

Verified: the build emits `.tracking-normal` (`--tracking-normal: 0em`); in headless Chromium
against the production CSS, a button with the merged class list computes `letter-spacing:
normal` under `html.is-fa` while a plain Button computes `3.6px`. **Not verified:** the real
page (a design work with a PDF, on /fa and /en) and the dashboard's buttons in place — the
check above used the built stylesheet on a minimal page. Read `getComputedStyle(button)
.letterSpacing` on a real work to close that.

## Production deploy (prompt 30)

Production is the nginx-edge route `moslehifard.telorima.ir` to the container `kavan_studio`
(port 3000), attached to the external `edge` network by
`/root/srv/nginx/apps/client-moslehifard-site/edge.override.yaml`. **A plain `docker compose
up` in this folder drops that override and the site answers 502**, so always use the edge CLI
(as root):

```bash
cp -p data/kavan.db data/kavan.db.bak-before-<prompt>     # first, keeps uid 1001; gitignored
/root/srv/nginx/edge app build client-moslehifard-site    # migrates a COPY of data/kavan.db, then prerenders
/root/srv/nginx/edge app up client-moslehifard-site       # `migrate` (exit 0) applies the real one, then `web`
```

Never `docker compose down -v`, never remove the `./data` bind mount or the `uploads` volume,
never `docker volume rm`. Do not edit `/root/srv/nginx` from this project.

- **Deployed 2026-09-28** from `prompt-30-production-deploy` (prompts 28 and 29 included).
  Backup: `data/kavan.db.bak-before-prompt-30` (kept; the pre-0011 database).
- **Migration 0011 (`layout`, `section_order` on `design_works` and `media`) is applied in
  production**: `__drizzle_migrations` went from 11 to 12 rows and both columns exist. Row
  counts before and after are identical (projects 32, design_works 2, media 1, taxonomy_terms
  33, fact_labels 14, filter_axes 9, index_cards 5, team_members 0, contact_messages 0).
- The image is one 317 MB `kavan-studio:latest` (Alpine, the `node` binary, the standalone
  tree and `migrate.cjs`); `migrate` runs the same image as `web`. `.dockerignore` keeps
  `uploads/`, `*.zip`, `*.db.*` and `prompts/` out of the build context.
- Checked on the live site: `/fa`, `/en`, `/fa/design`, `/fa/media` answer 200, and a design
  work (PDF) and a media entry (video) render at 390 and 1440 px with no console error and no
  sideways scroll. Not checked: the split layout on a live record (every record is still
  `vertical`), Safari and Firefox, the dashboard after the deploy.

## Detail content column, cover switch, reload and PDF arrows (prompt 31)

Four fixes on the public design-work and media detail pages. (1) Everything under the header
sits in ONE centred content column, `.detail__body`: 10/12 of the article from 1024px, the full
width below. Every section shares its edges. (2) The split is rebuilt as a media-first `5fr` /
`7fr` split in that column, with both columns starting on one line. (3) A per-record switch,
`show_cover` (migration 0012, on by default), takes the cover off the page. (4) The PDF viewer
loses its grey ground and its text buttons and gets arrows over the page, and both viewers get
a reload button.

```
  src/app/globals.css                              --detail-body-w, --detail-split-gap, --opacity-rest
  src/common/styles/route.css                      the column, the split, the viewer, the player's reload
  src/common/services/schema.ts, drizzle/0012_show_cover.sql   show_cover on design_works and media
  src/common/schemas/detail-layout.ts              showCoverColumn (read, tolerant), showCoverWrite
  src/common/schemas/design-work.ts, media.ts      row leaf, locale mapper, Summary Omit, write key
  src/modules/dashboard/schemas/*-form.ts          showCover threaded like layout; detail-layout-form.ts
  src/modules/dashboard/components/ShowCoverField.tsx   the FormCheckbox, in both "Page layout" sections
  src/common/components/collection/DetailPlates.tsx     columnFraction (was inSplitColumn), placeholder
  src/modules/design/components/DesignDetail.tsx, DesignPdf.tsx   .detail__body, cover switch, lg:sr-only
  src/modules/media/components/MediaDetail.tsx, MediaVideos.tsx   the same
  src/common/components/pdf/PdfDocument.tsx, PdfFrame.tsx, PdfViewer.tsx   arrows, reload, action slot
  src/common/components/video/VideoPlayer.tsx      reload button, error overlay
  src/common/icons/outline/Reload.tsx              the one new icon (ReloadIcon)
```

### The content column

- **`<div className="detail__body">`** wraps everything after the header in `DesignDetail` and
  `MediaDetail`: the split or the vertical sections, the related project and the gallery band.
  `LightboxAside` stays where it was. The header (BackLink, title, blurb; on media the eyebrow,
  title and quote) does not move. It stays flush with the masthead and overhangs the column by
  1/12 at the inline start, which is the owner's choice.
- **Width: one token.** `--detail-body-w: calc(100% * 10 / 12)` in `globals.css`. The article is
  the site's 12-column content width, and the column is 10 of those columns, with one column's
  margin on each side. `.detail__body` is `inline-size: 100%`. From 1024px it is
  `var(--detail-body-w)` with `margin-inline: auto`. `DetailPlates` spells the same fraction as
  `DETAIL_BODY_FRACTION` for its `sizes` hint. Change both together.
- **Removed:** the prompt-28 rule on `.detail > .detail__pdf` and `.detail > .detail__videos`
  (`inline-size: 75%`, `margin-inline: auto`) from 1024px. It is what gave one page three different edges
  (measured by the owner at 1440 on `/fa/design/test-test`: title and prose to 1303, the PDF
  283–1157).
- **Retargeted selectors** (route.css; panel.css needed nothing):
  - `.detail--design > .spec, .detail--media > .spec` → `.detail__body > .spec` (full width,
    `--sp-6` top margin). Without this the facts table would fall back to 68ch.
  - The prompt-19 measure `.detail > .prose` gained `.detail__body > .prose`, for both the 68ch
    measure and the `--sp-5` top margin. `ProjectDetail` has no body column and keeps
    `.detail > .prose`. `.detail__note` keeps 68ch as before.
  - `.detail__body > .detail__related { max-inline-size: none }`. The related project's heading
    rule and its link row span the column. The prompt-19 68ch measure on `.detail__related` was the
    only thing narrowing it, and the block holds no running text.
  - The 68ch blocks have no auto margin, so they start at the column's inline start and are
    never centred.
- **`DetailPlates.columnFraction`** replaced `inSplitColumn`. It is the plates' column as a
  fraction of the content width from 1024px, and the `sizes` hint is prefixed with that
  column's width. The column is ⌈81 × 10/12⌉ = 68vw, and the split's body column
  ⌈81 × 10/12 × 5/12⌉ = 29vw (`SPLIT_BODY_SHARE = 5/12`). `rowSizes` / `soloSizes` do the
  same arithmetic on that width. The plate geometry is unchanged. `ProjectDetail` passes nothing,
  so its hints are byte for byte what they were.
- **The PDF in the column.** A landscape page fills the column's width (`test-test` at 1280:
  864 × 432, at 1920: 1296 × 649). A portrait page stays inside `--pdfv-max-h` and is narrower,
  centred. **The video** keeps `min(100%, budget × 16/9)`, so it fills the column at every width
  measured (1296 × 729 at 1920).

### The split, rebuilt

- **`grid-template-columns: minmax(0, 5fr) minmax(0, 7fr)`** with the areas `"body media"`
  unchanged. The body stays at the inline start (the right on /fa) and the PDF or video column is
  the wider one. The source order (media first) and the stacking below 1024px are unchanged.
- **The gap** is `--detail-split-gap`: 32px (`--sp-6`) from 1024px and 40px from 1280px. These are
  the responsive contract's stepped gap-ladder values for a two-column content split
  (`lg:gap-8`, `xl:gap-10`), not a guess.
- **One top line.** In the split, the media column's heading ("PDF" / "Videos") carries
  `lg:sr-only`, which is Tailwind's existing visually-hidden utility with `lg` = 1024px. It stays in
  the accessibility tree and still names its section (`aria-labelledby`). `DesignPdf` and
  `MediaVideos` take `inSplitColumn` for it. Stacked and in vertical, the heading is visible.
  The route stylesheets are unlayered and `.sheet__h`'s margin, padding and border outrank the
  utility's, but `sr-only`'s `clip-path: inset(50%)` and absolute position still hide it
  (measured: `position: absolute`, `clip-path: inset(50%)`).
- **The PDF budget, recomputed:** `--pdfv-max-h` is the smaller of `--detail-pdf-h` and
  `--detail-view-h` less three `--sp-5`, `--sp-3` and `--height-control`. The heading is hidden and the bar is one 44px line. The
  three `--sp-5` are the sticky offset, as much air below it, and `.route`'s own top padding. That
  padding sits OUTSIDE the scroller, and `--detail-view-h` (prompt 28) does not subtract it:
  at 1280 × 800 the token resolves to 624px against a 600px scroller. The prompt-28 token is left
  alone, and the budget accounts for it. The video budget and the sticky rules are unchanged.

### `show_cover` and migration 0012

- **The column:** `integer('show_cover', { mode: 'boolean' }).notNull().default(true)` on
  `design_works` and `media`, beside `layout`. `drizzle/0012_show_cover.sql` (generated with
  `npm run db:generate -- --name show_cover`) is exactly two `ALTER TABLE … ADD` statements with no
  rebuild. **It reads `DEFAULT true NOT NULL`, not `DEFAULT 1`**: that is drizzle's own output for a
  boolean default, the same as `visible` in 0001, 0005 and 0006. SQLite stores `true` as the
  integer 1. Checked on the migrated copy of production: every existing row reads
  `show_cover = 1`, `typeof` integer. The generated file was not hand-edited.
- **Read tolerant (the Bans rule), pinned by name:** `showCoverColumn` reads only `false` or the
  stored `0` as hidden. NULL, a missing key and junk read as shown.
  `common/schemas/__tests__/show-cover.test.ts` pins it through
  `designWorkRowSchema.shape.showCover` and `mediaRowSchema.shape.showCover`, and through whole
  rows without it.
- **Write exact:** `showCover` is a required boolean in both `strictObject`s. Both action tests
  gained a case for it: written through off and on, and a missing or non-boolean value is a 422.
  `DesignWorkSummary` / `MediaSummary` omit it, because a card never reads it.
- **Dashboard:** `ShowCoverField`, a `FormCheckbox` "Show the cover image on this page" with the
  help text from the prompt. It sits in the "Page layout" section of `DesignWorkForm` and
  `MediaForm`, above `DetailLayoutField`. It is one small component rather than two inline copies
  so the label and help cannot drift apart, and so it can be tested. There are no
  `DesignWorkForm` / `MediaForm` component tests to add a case to, so
  `components/__tests__/ShowCoverField.test.tsx` covers it: checked by default, toggles by box and
  label, opens unchecked, Persian, axe. `showCover` is threaded wherever `layout` is: the form and
  submission schemas, the allow-list, `EMPTY_*_FORM` (`true`), row → form, form → columns.
- **The page:** with the switch off, `images` is the gallery alone, so the head plates, the band's
  split (`HEAD_PLATE_COUNT`) and the viewer all follow from that one list. With the cover off and
  no gallery there is no photos section at all. `DetailPlates` gained `placeholder` (default
  `true`), and the pages pass `placeholder={showCover}`. A record with the switch ON and no
  photographs keeps the placeholder, and `ProjectDetail` never passes it. The card on `/design` /
  `/media` keeps its cover. The Open Graph image is unchanged, as the prompt said.

**The owner, for production** — back up first. The build migrates a copy and `migrate` applies
0012 to the real file (as in prompt 30):

```bash
cp -p data/kavan.db data/kavan.db.bak-before-prompt-31
/root/srv/nginx/edge app build client-moslehifard-site
/root/srv/nginx/edge app up client-moslehifard-site
```

The dev `kavan.db` was backed up to `kavan.db.bak-before-prompt-31` and migrated (13 rows in
`__drizzle_migrations`).

### The PDF viewer

- **No ground.** `.pdfv__stage` and `.pdfv__frame` lost `background: var(--s-1)` (#f0f0ed in the
  light theme). The frame (the placeholder and the error frame) keeps its A4 shape, drawn with a
  1px `--rule` border. The page itself is still paper, painted white by pdf.js as the document's
  own content. Measured: the stage computes `rgba(0, 0, 0, 0)` in both themes.
- **No text buttons.** The two outline `Button`s in the bar are gone, and so is prompt 29's
  `tracking-normal` on them.
- **Arrows over the page.** `.pdfv__page` is a `position: relative` box exactly the page's width
  (the inline `inlineSize` PdfDocument already computed) and height (its content, the canvas).
  The held height of the previous page moved onto it from the stage. `.pdfv__arrows` fills it
  (`position: absolute; inset: 0`) and carries `dir={isRTL ? 'rtl' : 'ltr'}`, because the stage
  is `dir="ltr"`. Its two buttons are absolute, vertically centred (`inset-block-start: 50%`,
  `translate`), inset `--sp-3` from the paper at their inline ends. So on /fa "previous" is on the
  right, which agrees with the prompt-27 keyboard mapping (ArrowRight = previous on /fa).
  - Icon: the icon set's own `ChevronIcon` (`common/icons/outline/`, inline SVG, `currentColor`,
    `aria-hidden`), rotated to point outward. The side comes from the placement, and it is one icon,
    not two. The prompt said the site had no icon library. It has no dependency one, but it does
    have this inline-SVG set, so the chevron is reused and the reload icon joined the set.
  - Hit area `--height-control` (44px). `--scrim-on-image` / `--t-on-image` /
    `--radius-control`. At rest the opacity is the new `--opacity-rest` (0.72), and on hover and
    `:focus-visible` it is 1. `:focus-visible` gets the site's `1px solid var(--a-1)` outline. The
    transition is opacity over `--d-xs`, and none under `prefers-reduced-motion`.
  - `aria-label` = `labels.previous` / `labels.next` (the existing `design.pdfPrevious` /
    `pdfNext`). They are disabled at the ends, and an arrow that goes disabled while focused hands
    the focus to the other one (the `DetailLayoutField` pattern: the arrow that had the focus is
    recorded when the page turns and checked after).
  - Hidden while the page count is unknown, on the error frame, **and for a one-page PDF** — a
    decision this prompt did not spell out. Production's `test-test` is one page, and two disabled
    arrows over it read as a broken control.
- **The bar is one line**, as wide as the page: the counter (`aria-live="polite"`) at the inline
  start (`margin-inline-end: auto`), then the reload button and the download link. Nothing added
  carries letter spacing.
- **Reload** (`labels.reload`, `ReloadIcon`) remounts `<Document>` through a `key`, which
  re-requests the file and clears react-pdf's error state. The page is kept and clamped to the new
  count in `onLoadSuccess`. `PdfFrame` gained an optional `action` slot. The error frame shows the
  message and the same reload button, and the bar hides its own reload while the frame has one.
  The download link stays.

### The video player

- **Reload:** a plain `<button className="vplayer__reload">` in the `MediaControlBar` (light DOM,
  styled through `route.css` with the on-image tokens, 44px), with the same icon and
  `labels.reload`. It calls `video.load()`, restores `currentTime` once `loadedmetadata` fires, and
  calls `play()` only if the video was playing.
- **Its keys are its own.** `<media-controller>` listens for keydown on itself. It
  `preventDefault`s Space (so a plain button would never be clicked by it) and toggles playback on
  keyup. The button therefore handles Enter and Space with a NATIVE listener (a ref callback) and
  stops them. A React `stopPropagation` would come too late, because React handles events at the
  root, after they have bubbled through the controller. The unit test caught this.
- **The error overlay:** on the `<video>`'s `error` event, a `role="alert"` box in the
  `centered-chrome` slot shows `labels.error` and the same reload button. **Two things found in
  the browser:**
  - A missing file fails BEFORE hydration, because the server-rendered `<video>` starts loading
    at once. The event was missed (`error.code` 4, no overlay), so the player also reads
    `video.error` on mount.
  - `MediaLoadingIndicator` shares the slot and its box pushed the overlay ~50px low, so it is not
    rendered once the video has failed (then the overlay is centred: 648 vs 648).
- `VideoPlayer` takes `labels: { reload, error }`, and `MediaVideos` resolves them from the
  catalog (a client leaf takes no catalog, prompt 8).

### Strings — authored Persian, owed a native reader

| Key / literal       | English                           | Persian                      |
| ------------------- | --------------------------------- | ---------------------------- |
| `design.pdfReload`  | Reload PDF                        | بارگذاری دوبارهٔ PDF         |
| `media.videoReload` | Reload video                      | بارگذاری دوبارهٔ ویدیو       |
| `media.videoError`  | The video could not be played.    | پخش ویدیو ممکن نشد.          |
| dashboard (`fa.ts`) | Show the cover image on this page | نمایش تصویر کاور در این صفحه |

The dashboard help text ("Turn this off when the PDF or the videos should be the first thing a
visitor sees. …") is in `fa.ts` too. "Cover" is «کاور», matching the existing «تصویر کاور».

### The decisions

- **Assumptions held:** the centred 10/12 column with a flush header; the flag per record, on by
  default, design and media only; "the white background" = the `--s-1` ground; "card title image"
  = `cover_image`. Production held the records the prompt listed (`test-test` vertical with a
  one-page landscape PDF; `aaa` split with a 13-page portrait PDF and a cover; media `aaa` split,
  one video, no cover).
- **7fr : 5fr, as recommended.** The responsive contract names no standard ratio for a
  media/content split (its column rule is "fractions derived by division"). Its gap ladder is
  what the split uses.
- **10/12 at every width, as recommended — not 9/12 from 1440.** Measured at 1920: the column is
  1296px, the prose and note are held to 68ch (562px on /en), and the facts table is 1296px. That
  is narrower than the 1555px full-width table the owner accepted in prompt 28, so nothing reads
  wider than before.
- **Arrows always visible, as recommended**, at `--opacity-rest`, on hover-capable devices too.
- **Beyond the prompt, each stated above:** `DEFAULT true` rather than `DEFAULT 1`; `ShowCoverField`
  as a component; the icon set reused; no arrows for one page; the budget counts `.route`'s padding;
  the native key listener on the video's reload; the pre-hydration error read; no loading
  indicator after a failure.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (91 files, 1058
  tests). New: `show-cover.test.ts`, `ShowCoverField.test.tsx`, `pdf/__tests__/PdfDocument.test.tsx`
  (react-pdf mocked: no text buttons, two arrows, disabled ends, focus handover, one page, /fa
  order and keys, reload remounts and clamps, the error frame's reload),
  `video/__tests__/VideoPlayer.test.tsx` (load, position, paused stays paused, Enter/Space never
  reach the controller, the overlay on the event and on mount). There are new cases in
  `plates.test.tsx`, `DesignDetail.test.tsx` and `MediaDetail.test.tsx` (every section in
  `.detail__body`, the cover out, no photos section and no placeholder, the heading in the tree),
  and in both action tests.
- **In a browser** (headless Chromium 1243, `next dev`), against COPIES of production's
  `data/kavan.db` migrated to 0012 and a scratch copy of the `client-moslehifard-site_uploads`
  volume (`docker cp` from the container). `data/kavan.db`, the volume and `uploads/` were not
  written. A second copy gave the records a gallery, a related project and a long description, so
  the band, the related row and the sticky column could be measured. A third pointed a PDF and a
  video at missing files. /fa and /en at 390, 768, 1024, 1280 and 1920:
  - Vertical (`test-test`; media `aaa` switched to vertical): the plates, the facts, the PDF and
    videos sections (and their heading rules), the related project and the band all report the
    column's left and right. At 1280 the article is 122–1158 and everything is 208–1072 (864 = 10/12
    of 1036). At 1024 it is 166–858, at 1920 312–1608, and at 390 / 768 it is the article's own
    edges. The prose and the note start on the column's start edge (/fa right edge 1072, /en left
    208). There is no sideways scroll anywhere.
  - Split (design `aaa`, media `aaa`): 343 | 481 at 1280 and 523 | 733 at 1920 (5 : 7), with gaps
    of 40 / 32 / 40 at 1280 / 1024 / 1920. Both columns' tops are on one y (265). The media is on the
    left on /fa and the right on /en, and it is `position: sticky`. With a long description,
    scrolled at 1280 × 800, the PDF column holds at 168–719 (page 495, arrows 394–438, bar 675–719)
    inside the 144–744 scroller. At 1024 × 768 it is 163–688 in 139–714, and at 1920 × 1080 it is
    210–979 in 186–1004.
  - PDF: the stage's computed background is transparent in the light and dark themes. On /fa
    "previous" is at x 567 and "next" at 285 (1280), and on /en the reverse. The chevrons are rotated
    −90° / 90° outward. Opacity is 0.72 at rest and 1 on hover. Disabled at 1 and 13. ArrowLeft on
    /fa and ArrowRight on /en turn forward. Focus moved to "previous" at 13 / 13. Reload
    re-requested the file (2 requests in the network log) and kept page 2. The error frame
    (a missing file): message, one reload, the download link, transparent with a 1px rule, and its
    reload re-requested the file.
  - Video: reload clicked at 1.92s → `emptied`, `loadedmetadata`, seeked to 1.95s, playing. A
    paused video at 5s stayed paused at 5s. Space on the reload button did not toggle playback.
    The error overlay appears for a missing file (after the pre-hydration fix) and is centred.
  - The cover switch: unticked and saved in the dashboard for design `aaa`, it reopened unticked
    with `show_cover = 0`. The page then had no plates and no placeholder, and the `/design` card
    still showed the cover. With a gallery added, the page showed three gallery plates and no
    cover.
  - `/fa/projects` and `/en/projects` (two slugs, at 390, 1024 and 1440): the geometry of every
    element in the article was identical to the branch point's, and the screenshots were
    pixel-identical except the footer's live clock.
- **Not verified:** Safari / WebKit and Firefox; a real phone; a screen reader (the hidden heading
  and the alert were checked in the DOM and by jsdom, not heard); whether `columnFraction`'s
  `sizes` changed what the browser fetched (read, not measured); the video reload's network
  request (Playwright logged none on reload; Chromium likely served it from its media cache — the
  restored position was verified); a split media entry pinned beside a long note (only the PDF
  column was measured pinned); the dashboard in Persian in the browser (jsdom only); the live
  site — nothing was deployed.
- **Seen, not caused here:** a body of identical paragraphs (my scratch fixture) logs React's
  duplicate-key warning, because `DesignDetail` keys paragraphs by their first 32 characters.
  The media-chrome controls are still English on /fa (prompt 26).

## Project page order and the desktop viewer entry (prompt 32)

Two changes to the project page, on `/fa` and `/en`. (a) A new reading order at every width:
title, blurb, FACTS, ONE photograph, description, then the band with every other photograph.
(b) From 80rem (1280px) a visitor never sees a project page: a card on `/projects` opens the
image viewer on the project's first photograph, with its title, facts and description in the
viewer's sidebar, and closing the viewer returns to the list. Below 80rem nothing about (b)
applies. Design and media detail pages are untouched (checked: same markup, same pixels).

```
  src/modules/projects/components/ProjectDetail.tsx               the new order; .detail--project
  src/modules/projects/components/archive/ProjectDetailClassic.tsx the old order, archived, not rendered
  src/modules/projects/components/ProjectViewerEntry.tsx          opens the viewer, leaves on close
  src/modules/projects/components/ProjectListMemory.tsx           the list's card-click flag + scroll
  src/modules/projects/lib/viewer-entry.ts                        the sessionStorage flag
  src/common/components/lightbox/LightboxGroup.tsx                openFirst, onClose, useLightboxGroup
  src/common/styles/route.css                                     "THE PROJECT PAGE'S ORDER AND ITS DESKTOP VIEWER ENTRY"
```

### The order, at every width

`ProjectDetail` renders: BackLink → `h1.detail__title` → `p.detail__blurb` → the facts
(`ProjectFacts`) → `DetailPlates` with ONE image → the description (`.prose`) →
`GalleryBand` with the rest → `LightboxAside` → `ProjectViewerEntry`.

- **The one image is the cover**; a project with no cover leads with `gallery[0]` and the band
  starts at `gallery[1]`. With no photographs `DetailPlates` gets `[]` and shows its
  placeholder plate (prompt 15; `placeholder={false}` is NOT passed).
- **The split is `PROJECT_HEAD_PLATES = 1`**, a project-local constant. `HEAD_PLATE_COUNT`
  stays 3: design and media still take three into their heads.
- **The two photographs that used to sit beside the cover now OPEN the band**, in stored order.
  The band still shows `GALLERY_INITIAL_COUNT` (10) before "See more photos".
- The single plate is `DetailPlates`' existing one-plate geometry (its own ratio, capped at the
  content width and 80vh). No new geometry.
- **The facts keep the 68ch measure** they have had since prompt 19 (`.detail > .spec`); "the
  width they have today" was read literally. They follow the blurb now, which has no bottom
  margin, so `.detail--project > .spec` takes `--sp-6` above it, as `.detail__body > .spec`
  does on design and media. Measured at 1024: back→title 24, title/blurb→facts 32,
  facts→plate 32, plate→prose 32, prose→band heading 64 (the band heading's own margin, as
  before). `.detail > .prose`'s `--sp-5` now collapses into the plate's `--sp-6`; the rule is
  kept for the archived order and its comment says so.
- The viewer orders by document order, so its first slide is the single plate and "next" walks
  the band.

### The archived order — `archive/ProjectDetailClassic.tsx`

The prompt-19/31 page (description → three head plates → facts → band), copied before the
change and renamed `ProjectDetailClassic` / `ProjectDetailClassicProps`. **Not rendered and not
exported from the barrel.** It typechecks, lints and has its own test
(`archive/__tests__/ProjectDetailClassic.test.tsx`) pinning that order. **To restore it:**
render it from `src/app/[locale]/(site)/projects/[slug]/page.tsx` in place of `ProjectDetail`
and export it from `src/modules/projects/index.ts`. It renders no `ProjectViewerEntry` and no
`data-viewer-entry`, so a restored page is a page at every width. It uses only classes that
still exist; no CSS was archived.

### `openFirst` and `onClose` on the lightbox group

`LightboxContextValue` gained `openFirst(options?: { onClose?: () => void }) => () => void`:

- It opens the set on the FIRST connected entry in document order — `open`'s filter and sort.
- If nothing has registered yet (the triggers register in passive effects, after the caller's
  layout effect) it retries once per animation frame, **up to 10 frames, then gives up
  silently** (open decision; `OPEN_FIRST_FRAMES`). One or two frames is the normal case.
- `onClose` is kept in a ref and called ONCE from `close`, after the view is cleared, then
  forgotten. `open` (a photograph clicked) clears it, so a click-opened viewer never navigates
  on close — verified by a test.
- **It returns a CANCEL** — not in the prompt's sketch, and needed: it stops the retries and,
  if the viewer this call opened is still the one showing (a token in a ref), closes it
  WITHOUT `onClose`. `ProjectViewerEntry` returns it as its layout effect's cleanup, so a page
  hidden by Activity (browser Back while the viewer is open) does not leave the viewer open
  over the list, and does not navigate a second time.
- Also on the barrel: `useLightboxGroup()` (the context, `null` outside a group) and
  `LIGHTBOX_SIDE_QUERY = '(min-width: 80rem)'`, the width at which the sidebar exists — one
  string for script and stylesheet. The library is still imported from
  `common/components/lightbox/` only.

### `ProjectViewerEntry` and the list's flag

- **The card still navigates to `/projects/<slug>`** (chosen mechanism). The sidebar is fed by
  the project page itself (`LightboxAside`, the triggers); `ProjectSummary` carries no fact
  rows, so no second data path to the list was built. The URL is real and shareable, the card
  is still a real link (middle-click and new tab land on the project URL, which opens the
  viewer there too).
- **`ProjectViewerEntry`** (client leaf, renders nothing, takes `listHref`): in a
  `useLayoutEffect`, if `matchMedia(LIGHTBOX_SIDE_QUERY)` matches, it calls
  `group.openFirst({ onClose: leave })` and returns the cancel. It does nothing below 80rem
  and nothing on a resize after mount. `ProjectDetail` renders it **only for a project with a
  photograph**: with none there is no slide, and the page must stay visible.
- **`leave()`**: `router.back()` when the visitor came from the list in this tab, so the
  list's `?type=…` and scroll come back; otherwise `router.replace(listHref)`.
- **"Came from the list"** is `sessionStorage['kavan.projects.fromList']`, written by
  `ProjectListMemory` on a plain left click (no modifier, button 0) of an `a.card` in
  `#projects-grid` at ≥80rem, and consumed (removed) by the entry on every mount or reveal.
  Every storage access is in try/catch; a blocked storage means `replace()`. The answer is
  kept in a REF, which Activity preserves with the page, so Back to the list and Forward again
  still knows the list is behind it. It is never reset to false; the one stale case is a
  project page kept by Activity and reached again by a push from elsewhere (a related-project
  link) — closing then goes back to that page rather than to `/projects`. Accepted.
- `ProjectListMemory` is a new leaf in `modules/projects`, not a change to the shared
  `CardReveal` (design and media render that too).

### Hiding the page — `.detail--project[data-viewer-entry]`

`@media (min-width: 80rem) and (scripting: enabled) { .detail--project[data-viewer-entry] {
visibility: hidden } }`. The article carries `detail--project` always and `data-viewer-entry`
only when it has a photograph. The viewer is a portal outside the article, so it is not hidden
with it. `visibility`, not `display`, so the plates keep their layout and their loaded shapes
(the slides read them). **`(scripting: enabled)` is load-bearing**: with JavaScript off nothing
opens the viewer, and the rule must not apply (measured: `visibility: visible` with JS off).
Measured on click at 1280, 1440 and 1920: in every frame after the URL changes the article is
`visibility: hidden`, until the viewer covers it.

### Activity

Pages are hidden by React Activity, not unmounted (`preserving-ui-state.md`); effects clean up
on hide and re-run on show. So:

- **Browser Back while the viewer is open:** the entry's layout-effect cleanup (the cancel)
  closes the viewer quietly; no `back()` or `replace()` runs.
- **Forward to the project, or the same card clicked again:** the effect re-runs and opens ONE
  viewer (measured: one `.yarl__root`). At ≥80rem the page under it is hidden, so a page shown
  again with no viewer would be blank.
- **Open decision — Back from the list does not re-open the last project's viewer**
  (recommended, taken). It cannot: closing either went `back()` (the project is ahead of the
  list) or `replace()`d the project out of history. The recommendation's other half, "a hidden
  page coming back from Activity stays closed", was NOT taken for Forward: at this width that
  page is blank, so Forward re-opens its viewer, and closing it goes back again.

### The list's scroll — found here, fixed here

Measured at 1024, where none of the new viewer code acts: the FIRST Back from a project to the
list restores the list's scroll, a SECOND round trip comes back at the top (Next 16.3 Activity;
reproduced before `ProjectListMemory` existed). The prompt asks for the scroll back on every
close, so `ProjectListMemory` saves the scroll host's position in a layout-effect cleanup
(before `display: none`) and restores it on reveal — `.route__main` above 900px, `.route`
below. After: 600 → 600 on every round trip at 1024, 1280, 1440 and 1920; at 390 a stable 568
of 600 (`.route` host).

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass — 93 files,
  1080 tests (1058 after prompt 31). New: `ProjectDetail` (the order; the cover alone in the
  head with the band starting at the old plates two and three; no cover; no photographs →
  placeholder, no band, no attribute), `ProjectDetailClassic` (archived order), `openFirst`
  in `lightbox.test.tsx` (first in document order, waits for a late registration, gives up
  within 10 frames, `onClose` once and none for a click-opened viewer, cancel closes quietly,
  cancel leaves a click-opened viewer alone), `ProjectViewerEntry.test.tsx` (opens at the
  width, not below; back with the flag, replace without; Activity hide closes without
  navigating and reveal opens one viewer that still goes back; the flag only on a plain click
  at the width; the scroll restored on reveal; a throwing storage).
- **In a browser** (headless Chromium 1243; `next dev`, and the 1440 flow again on
  `next start`) against a COPY of `data/kavan.db` with two projects edited in the copy (one
  with no cover, one with no photographs) and a copy of the uploads volume. `data/kavan.db`,
  the volume and `uploads/` were not written.
  - 390, 768, 1024, /fa and /en, three projects: children in order back, title, blurb, spec,
    plates, (prose), band; one head plate = the cover (or `gallery[0]`, or the placeholder);
    the band starts with what were plates two and three; no sideways scroll.
  - 1280, 1440 and 1920, /fa and /en, from `/projects?type=Residential` scrolled 600px: the card
    opens the viewer on the cover with the sidebar ("1 of 11 - Aria Residence - design 1",
    "۱ از ۱۱ - …"); the article never visible; Escape and a backdrop click return to
    `?type=Residential` at 600; browser Back from the open viewer returns to the list with no
    viewer; Forward shows exactly one viewer; a direct project URL opens the viewer and Close
    goes to `/projects`. A project with no photographs is a visible page with no viewer.
  - Design (`test-test`, `aaa`) and media (`aaa`) at 390 and 1440: article HTML identical to
    the branch point apart from live player state (buffered seconds, attribute order); pixels
    differ only in the footer clock row and the video's buffer bar.
- **JavaScript off at 1440: NOT met, and pre-existing.** The project page shows only the
  `projects/loading.tsx` skeleton with JS off, because its content streams into a hidden
  boundary that needs a script to swap in. Confirmed by building the branch point (a temporary
  worktree): identical there, and the same for `/en/media/aaa`; `/en/design/aaa` and
  `/en/about` render. The new rule is inert with JS off (`visibility: visible` measured). Why
  the project and media detail routes stream while design's does not was not investigated.
- **Known limit:** a window resized from below 80rem to above on a project page shows a blank
  stage (the CSS hides the article, the entry decides only at mount). Reload, or close-and-
  reopen, fixes it. Not handled, as the prompt asked for no resize behaviour.
- **Not verified:** Safari, Firefox, a real phone, a screen reader, the dashboard; nothing was
  deployed.

## The viewer's chrome and videos that stop (prompt 33)

Five changes the owner asked for together. The viewer's toolbar loses its magnifier buttons
everywhere, and its X where the sidebar is shown. The sidebar's panel starts with the page's
own back link. The rail gains the masthead's theme and language switches. The description
gets its own More / Less fold. A video stops when its page is left.

```
  src/common/components/lightbox/LightboxGroup.tsx   render.buttonZoom → null, render.buttonClose, followBack
  src/common/components/lightbox/LightboxSide.tsx    the back link, the rule and the two switches
  src/common/components/lightbox/LightboxAside.tsx   `back`, and the description in its own fold
  src/common/components/lightbox/LightboxFold.tsx    `variant: 'facts' | 'prose'`
  src/common/components/lightbox/side-context.ts     AsideEntry.back, SideSwitchLabels, followBack
  src/common/components/variants/lightbox.ts         --lbx-tools counts --lbx-tool-count buttons
  src/common/components/collection/BackLink.tsx      an optional `onClick`
  src/common/hooks/usePauseOnLeave.ts                new — the pause, in a layout-effect cleanup
  src/common/components/video/VideoPlayer.tsx        uses it
  src/modules/dashboard/components/VideoUploadField.tsx   `StoredVideoPreview`, which uses it
  src/common/styles/route.css                        .lbx-close, --lbx-tool-count, .lbx-fold--prose, the rail
  src/app/[locale]/(site)/layout.tsx                 the switches' words in `sideLabels`
  the three detail pages (and the archived classic one)   `back` on `LightboxAside`
```

### The toolbar

- **No zoom buttons, anywhere.** The Zoom plugin stays in `PLUGINS`, so the wheel, pinch, double
  tap and the plugin's keys still zoom. Both render constants pass `buttonZoom: () => null`.
  Measured: a wheel over the photograph still zooms (3.9× at 1440 on `/en` and `/fa`), and no
  viewer, the dashboard's included, has a "Zoom in" or "Zoom out" button.
- **The close button is rendered by us** (`render.buttonClose` → `LightboxCloseButton`): the
  library's own `IconButton` + `CloseIcon` + `useController().close`, with its translated
  "Close", carrying the class `lbx-close`. Inside the existing `@media (min-width: 80rem)`
  block, `route.css` hides `.lbx--aside .lbx-close`. It is a component so `useController` runs
  inside the lightbox that renders it. Both render objects are still module constants
  (AGENTS.md 16.2).
- **`--lbx-tools` counts buttons:** `calc(var(--lbx-tool-count, 2) * (button) + padding)`. Two
  is fullscreen and close. Under `.lbx--aside` at ≥80rem `route.css` sets the count to 1. The
  count is a separate property, not a second `--lbx-tools`: `--lbx-tools` is INLINE on the
  root (the library's `styles.root`), which no class rule can override, while the count is not
  set inline and is read when `--lbx-tools` is computed on that same element. Measured: the
  header ends exactly where the toolbar starts, at 1376 of 1440 with a sidebar (64px) and
  112px from the end at 390 and 1024, in both directions.

### The sidebar's back link

- `AsideEntry` and `LightboxAsideProps` gained `back: { href, label }`. The pages pass what
  their own `BackLink` gets: `localeHref(locale, '/projects')` + `ui.allProjects`, `/design` +
  `ui.allWorks`, `/media` + `ui.allMedia`. The archived `ProjectDetailClassic` passes it too, so
  it still typechecks.
- **It is rendered by `LightboxSide`, not inside `content`.** This is a small departure from the
  prompt, which put it at the top of `content`. Here it is the first child of the panel in BOTH
  views, so the grid view starts with it too. In the details view it sits above
  `.lbx-aside__title`, as the prompt asked. It is `BackLink` itself (the same markup, `.detail__back` and
  arrow). Its rules in `panel.css` / `route.css` were never scoped to the page, so no selector
  had to be widened. It mirrors on `/fa` through the existing `[dir="rtl"] .detail__back svg`.
- **`BackLink` gained an optional `onClick`.** The pages pass none and stay Server Components.
- **Pressing it closes the viewer** (`followBack` on the side context, implemented in
  `LightboxGroup`). The group lives in the layout and does not close on a route change by
  itself. When the open viewer has an `onClose` (prompt 32's desktop project entry), the link's
  default is prevented and `close` runs `onClose`, which goes BACK to the list with its filters
  and scroll. Otherwise the viewer closes and the link navigates. A modified or non-primary click
  (a new tab) is left alone: nothing is prevented and the viewer stays open.

### The rail's switches

- After Details and All photographs: a 1rem hairline in `--rule` (`.lbx-rail__rule`,
  decorative, `aria-hidden`), then `ThemeSwitch` and `LanguageSwitch` themselves, each with the
  class `lbx-rail__switch`. Neither component was forked. ~~They are drawn as the masthead's
  chips (border, `bg-s-3`, accent on hover).~~ SINCE PROMPT 37 they take the `plain` surface of
  `mastheadSwitchVariants`: no background, border or radius, `--t-lo` / `--t-hi` like the rail's
  icons (see prompt 37).
- **Their words** are in `LightboxGroupProps.sideLabels`: `theme: { label, toLight, toDark }` and
  `languages: { current, names }`. The site layout passes the keys `Masthead` uses
  (`ui.theme`, `ui.themeToLight`, `ui.themeToDark`, `ui.langEn`, `ui.langFa`). The group memoises
  them by their strings, so a layout re-render does not re-render the open sidebar. A key left
  out renders no switch: the dashboard passes none, and it registers no sidebar anyway.
- **Size:** `.lbx-rail__switch` is an unlayered 1.75rem square (it beats the variant's layered
  `h-7 min-w-9`), centred in the 2.5rem rail like the icons. Each control has an invisible
  `::after` box of `--height-control` (44px), centred with symmetric logical insets. The second
  switch steps down `--sp-1`, so the two hit areas do not overlap. Measured with
  `elementFromPoint`: ±21px vertically and ±19px horizontally from each centre lands on the
  control. The focus ring is the variant's.
- **The theme switch** flips `data-theme` and the open viewer re-colours in place. Measured: the
  backdrop went from `rgb(247,247,245)` to `rgb(10,10,10)` with the same dialog open on the same
  slide.
- **The language switch** navigates to the same path in the other locale. Measured on every
  record type, both directions: the URL is the same record in the other language and the old
  viewer is gone. On a project at 1440, prompt 32's entry opened exactly ONE viewer there
  (`.yarl__root` count 1) with the other language's sidebar, and Escape went to that locale's
  `/projects`. On design and media no viewer is open after the switch. The rail now imports
  next-intl's navigation, so `ProjectViewerEntry.test.tsx` mocks `next/navigation` partially
  (`importOriginal`) rather than wholesale.

### The description's fold

`LightboxAside` wraps the description (`children`) in a second `LightboxFold` with the same
words and `variant="prose"`. The two folds are independent instances. `.lbx-fold--prose` has
no hairline or bottom margin (it is the last thing in the panel) and clips
`.lbx-fold__body:not([data-open])` to `--lbx-prose-lines` (6) × `--lbx-prose-lh` (1.75) ×
`1em`. Both are custom properties on `.lbx-aside`, beside `--lbx-row-*`, and
`.lbx-aside .prose` reads its line height from the same token, so the clip and the lines cannot
drift. The `:not([data-open])` matters: without it, this two-class selector would outrank the
plain `[data-open]` rule and the fold could never open. A record with no description has no
fold. Measured on a long description: 131px clipped and 547px open (`/en`), 142px and 432px
(`/fa`).

### Videos stop when the page is left

**The cause** is in `node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`: with
Cache Components, a page navigated away from is HIDDEN by React's `<Activity>` (`display:
none`), not unmounted. Its DOM stays in the document, and a playing `<video>` keeps playing.
**Measured as a control before relying on the fix**, with the hook commented out: on `/fa/media/aaa`
a video playing at 2.5s was still playing at 5.0s and 6.1s after the wordmark took the page to
`/fa`.

**The fix** is `usePauseOnLeave(media, fullscreenBox?)` in `common/hooks/`. It is a
`useLayoutEffect` whose cleanup pauses the element and, if the fullscreen element sits inside
`fullscreenBox` (media-chrome puts its controller in fullscreen) or the media element itself,
exits fullscreen. Activity runs layout-effect cleanups when it hides, and React runs them on a
real unmount, so one effect covers both. Nothing calls `play()` when the page is shown again.
The node is captured when the effect runs, because a ref may already be detached when an
unmount's cleanup runs.

- `VideoPlayer` calls it with its `<video>` and its frame.
- The dashboard's preview `<video>` in `VideoUploadField` moved into a small
  `StoredVideoPreview` component so it can hold a ref, and calls it too. Its markup is unchanged.
- Nothing pauses on the lightbox opening or on scroll.

Measured after the fix: the public video was paused at 3.0s once `/fa` was showing, still 3.0s
1.5s later, and paused at 3.0s after Back. The dashboard preview (`/dashboard/media/aaa` →
Projects → Back) was paused at 2.45s on both sides.

### The decisions

- **Assumptions held:** "the magnifier icons" are the Zoom plugin's two toolbar buttons;
  "Details and All" are the rail's two buttons; the back link reads "All works" / "All entries"
  on design and media.
- **The X disappears only where the sidebar is shown** (≥80rem with a sidebar registered), as
  recommended. There, the back link, Escape and a backdrop click all close the viewer. Below
  80rem, and on every viewer with no sidebar (studio, about, contact, the dashboard), the X
  stays: a phone has no Escape key and a full-width photograph leaves little backdrop.
- **The rail's switches appear only with a sidebar**, as recommended. The rail itself only
  exists with one.
- **Also decided here:** the back link is rendered by `LightboxSide`, in both views (above); a
  modified click on it is left alone; the dashboard preview became its own component.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (93 files, 1090
  tests; 1080 after prompt 32). New or changed tests:
  - the toolbar holds only Close in jsdom, which has no Fullscreen API, and no zoom buttons;
  - the close button carries `lbx-close`;
  - the back link is first in the panel in both views, with the right href and label;
  - a click-opened viewer closes and the link navigates (nothing prevented);
  - an `openFirst({ onClose })` viewer prevents the navigation and runs `onClose` once;
  - the rail reads Details, All photographs, rule, theme, language, and has no switches without
    words;
  - the theme flips with the viewer open;
  - the description has its own fold, opened independently, and none without a description;
  - `VideoPlayer` pauses on unmount and when `<Activity mode="hidden">` hides it, and does not
    play when shown again.
- **In a browser** (headless Chromium 1243 over playwright-core, `next dev`), against a COPY of
  `data/kavan.db` and a scratch copy of the uploads volume. `data/kavan.db`, the volume and
  `uploads/` were not written. Three changes in the copy only: long descriptions on
  `adib-apartment` and `test-test`, adib's gallery on `test-test`, and a cover and gallery on
  media `aaa`, which has no photographs in production. Results:
  - **1440, `/en` and `/fa`, a project (from `/projects?type=Residential`), design `test-test`
    and media `aaa`:** no zoom buttons and no X; the toolbar is fullscreen alone; the back link
    is first ("All projects" / «همه پروژه‌ها», "All works" / «همه کارها», "All entries" /
    «همه موارد»); the rail is Details / All photographs / rule / theme / language; and More on
    the long descriptions.
  - **The back link:** on the project it returned to `?type=Residential` with no viewer. On
    design and media it went to `/design` and `/media`, closed.
  - **390 and 1024, both locales:** the X is there and closes the viewer; no sidebar and no
    zoom buttons.
  - **The dashboard** (`/dashboard/design/aaa`, an upload preview): fullscreen and Close, no
    zoom buttons, no rail switches; the X closes it.
  - **Video:** as above, public and dashboard.
- **Not verified:** a real touch device (the hit areas were measured, not tapped); Safari,
  Firefox, a real phone; a screen reader; fullscreen being exited on leave (fullscreen was not
  entered in this run, so only the pause was observed); the live site — nothing was deployed.

## Index cards filled in and the dashboard's active link (prompt 34)

Two fixes in `/dashboard`. (a) An index card opens showing what the front page shows for that
column, instead of blank fields. (b) The sidebar's highlighted area follows the URL on every
client-side navigation.

```
  src/modules/dashboard/schemas/index-card-form.ts       IndexCardFallbacks; toIndexCardFormValues(row, fallbacks)
  src/app/(dashboard)/dashboard/(shell)/index-cards/[section]/page.tsx   builds the fallbacks from both catalogs
  src/modules/dashboard/components/IndexCardForm.tsx     `fallbacks`, `banner`; the Words help reworded
  src/modules/dashboard/components/ImageUploadField.tsx  `fallbackPreview`
  src/modules/dashboard/components/DashboardNav.tsx      new — the one client leaf in the shell
  src/modules/dashboard/components/DashboardShell.tsx    no longer reads `x-current-path`
```

### 34.1 — what was empty, and why

Both databases (`kavan.db`, `data/kavan.db`) hold five `index_cards` rows (projects, design, media,
studio, contact), every one with empty titles and captions and a NULL `cover_image`. `NAV` has
an `about` column and no `studio` column, so `/dashboard/index-cards/about` finds NO row at all.
`toIndexCardFormValues` mapped an empty row, and a missing one through `EMPTY_INDEX_CARD_FORM`,
to empty strings, while the front page shows `t(section.labelKey)` and `section.banner`
(`ColumnShell`). So the editor showed blank inputs for a column that was visibly titled and
pictured. The leftover `studio` row is untouched; nothing reads it since About replaced Studio.

### 34.2 — the fallbacks, and where they are computed

- **`toIndexCardFormValues(row, fallbacks)`**. A stored value that is non-empty after a trim wins;
  otherwise the fallback fills the field. `fallbacks` is `{ titleEn, titleFa, captionEn,
captionFa }`. A missing row and an empty row give the same result.
- **The `[section]` route builds them**, with `getIntl('en').t(...)` and `getIntl('fa').t(...)` on
  `entry.labelKey` and `entry.captionKey`, and passes them through `IndexCardForm`. The form
  reads no catalog. **Persian comes from the Persian catalog, never from the English value**,
  so the rule of prompts 13 and 14 (nothing is copied between languages) holds for the
  defaults too. It is a test.
- **Defaults, not a write.** Nothing is stored until Save. Saving an untouched card writes the
  wording the page already showed, so the front page is identical before and after. Save is
  still disabled until the form is dirty (typing then reverting is pristine again), which is
  `RecordForm`'s behaviour and unchanged.
- **The picture is not defaulted.** The banner is a file under `public/`, not an upload.
  `imagePathField` accepts only the upload store's path pattern, and it must never be written
  to `cover_image`, so `coverImage` stays `''`.
- `EMPTY_INDEX_CARD_FORM` is no longer called by the form. It stays, for the test that checks
  every field has a non-undefined default.

### 34.3 — `fallbackPreview` on `ImageUploadField`

An optional `{ src, label }` prop. While the value is empty and nothing is uploading, the
preview frame shows `src` as the current picture with `label` under it, and the picker reads
"Replace picture". An upload replaces it as usual. Removing an uploaded picture brings it
back. The form value stays `''` the whole time, so `requireAltWithImage` (which keys on the
value) is unchanged and the alt fields stay optional. The banner is a plain `<img alt="">`
and is NOT a lightbox trigger, for the reason the public placeholders are not (a bigger
"nothing uploaded yet" is not a picture). `IndexCardForm` passes it when the section has a
banner (all five do), with the label "Built-in banner — shown until you upload a picture".
The component is extended, not forked.

### 34.4 — the active link, and why the layout could not do it

`DashboardShell` is rendered by the `(shell)` layout. A layout is not re-rendered on a
client-side navigation (`preserving-ui-state.md`), so the `x-current-path` header it read was
read once, on the first document load, and the highlight stayed on that load's area through
every later sidebar click, in-screen link and Back/Forward. `DashboardNav` (client) takes the
list as props (`segment`, translated `label`, `table`, `available`, `href`, plus the two
strings of the inert entry), computes the area with `usePathname()` and the existing
`currentArea()`, and keeps the markup and classes exactly, including
`aria-[current=page]:bg-s-3 aria-[current=page]:text-a-1`. The labels are translated on the
server, so no catalog string joins the client bundle. The brand link to `/dashboard` has no
active state. **`src/proxy.ts` still sets `x-current-path`**: nothing else under `src` reads
it now, but it is harmless, and the prompt said to leave it. Delete it with the header read
the day nothing is expected to want it.

### The decisions

- **Assumptions held:** "auto fill" means the editor shows what the front page shows; it
  does not write anything before Save. The banner stays a shipped file and `cover_image` stays
  NULL when the form is saved with the banner showing.
- **Open decision, taken as recommended: the captions are filled in too**, although the form
  does not render them (prompt 20 removed the caption line). A save carries them through, so
  it does not clear a caption a later prompt may show again. They are the catalog's `cap.<id>`
  in each language.
- **The Words help text was reworded**, since "the column falls back to its own translated
  wording" no longer described a form that opens filled in. The rule it states, that nothing is
  copied from the English into the Persian, is unchanged. The title field's own help ("Empty
  falls back to …") is untouched; a title still cannot be saved empty (prompt 13, 5.3).

### New dashboard strings — authored Persian, owed a native reader

| English                                            | Persian                                                       |
| -------------------------------------------------- | ------------------------------------------------------------- |
| Built-in banner — shown until you upload a picture | بنر پیش‌فرض — تا وقتی تصویری بارگذاری نکنید نمایش داده می‌شود |
| (the Words help, reworded)                         | «فیلدها با متنی که ستون هم‌اکنون نشان می‌دهد پر شده‌اند…»     |

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (96 files,
  1104 tests). New: `index-card-form.test.ts` (empty and missing row give the fallbacks, a
  stored title wins, whitespace counts as empty, Persian is never the English value, the rest
  is carried through), `ImageUploadField.test.tsx` (the banner and its label with an empty
  value, the form value staying `''`, the upload instead with a value, unchanged without the
  prop) and `DashboardNav.test.tsx` (a nested path highlights its area, the overview nothing,
  the highlight moves when the mocked path changes, an unavailable area is inert text).
  `fa-coverage` passes with the new literals.
- **In a browser** (headless Chromium 1243, `next dev`, against a COPY of `data/kavan.db` and a
  scratch `UPLOAD_DIR`; the real database and `uploads/` were not touched):
  - All five cards (`projects`, `design`, `media`, `about`, `contact`) in both dashboard
    languages: the titles are `Projects … Contact` and `پروژه‌ها … تماس`, and the picture
    field shows that column's `/banners/<id>.webp` with the built-in label.
  - Saving the projects card with its prefilled values: the `/en` and `/fa` columns have the
    same titles, the same photographs, and identical column HTML. `/en` is pixel-identical.
    `/fa` pixels differ only between the FIRST load of a fresh browser and later ones (the same
    in unmodified state), so that is a font-swap artefact, not content.
  - Uploading a picture to the design card: the preview switches to
    `/api/media/…png`, the built-in label goes, and the front page's design column then uses
    that picture in both languages. Remove: the banner and its label return, and after Save
    the front page is back on `/banners/design.webp`. A reload shows the banner.
  - Navigation: `/dashboard` (nothing highlighted) → Projects → a link inside the projects
    screen → Design in the sidebar → Back → Back → Forward. After each step exactly one entry
    has `aria-current="page"` and it is the area the URL is in. No reload.
- **Not verified:** the `about` card saved or given a picture (the same path as the others, but
  not exercised); the other cards saved; the narrow-width layout of the preview frame and its
  label (the 10rem frame is unchanged, the label wraps under it); a screen reader; Safari and
  Firefox. The first project link the script found was "New project"
  (`/dashboard/projects/new`), not a project's edit page; both are in the Projects area and
  the highlight was right, but an individual project's edit URL was not visited.
- **Seen, not caused here:** `next dev` logs "Next.js encountered runtime data during
  prerendering" for `/dashboard` and `/dashboard/index-cards/[section]` (prompts 26 to 28 saw
  it for other dashboard routes).

## The about editor and the co-founders (prompt 35)

`/about` was the message catalog plus one database read (the team). Everything on it that is
content is now ONE record the owner edits under a new dashboard area, "About", with the
catalog behind every field; and the page gained pargar's "Co-founders" accordion above the
team. Three commits (the data layer, the page, the editor) and this record.

```
  src/common/services/schema.ts                     `about` — singleton, CHECK id = 1
  drizzle/0013_about.sql                            one CREATE TABLE, no INSERT
  src/common/schemas/about.ts                       row (tolerant) · toLocaleAbout · strict write
  src/common/services/about-{repository,service}.ts get · UPSERT · getAbout (cached, tag `about`)
  src/modules/studio/components/AboutScreen.tsx     the per-field fallback; the Co-founders section
  src/app/[locale]/(site)/about/page.tsx            reads getAbout beside getTeamMembers
  src/common/styles/route.css, src/app/globals.css  .cofounder*; --cofounder-gap
  src/modules/dashboard/schemas/about-form.ts       defaults from the catalogs; the picture rules
  src/modules/dashboard/components/AboutForm.tsx    three sections on RecordForm
  src/modules/dashboard/actions/about-actions.ts    updateAboutAction — one-tag purge
  src/app/(dashboard)/dashboard/(shell)/about/page.tsx   builds the fallbacks from getIntl('en'/'fa')
```

### The table and migration 0013

- **`about`**: `lead_*`, `disciplines_*`, `based_*`, `profile_heading_*`, `name_*`, `role_*`,
  `bio_*` (several paragraphs, separated by a blank line) — every one `TEXT NOT NULL DEFAULT
''` — then `portrait_image` (nullable upload path), `portrait_alt_en/fa` (nullable),
  `cofounders_en/fa` (nullable JSON `{ name, role, bio, image, imageAlt }[]`), the timestamps,
  and `CHECK (id = 1)`. Its OWN table, not the hidden `studio` record (whose founders are empty
  in both databases): Studio may come back, and the two pages are different documents.
- **`drizzle/0013_about.sql`** (`npm run db:generate -- --name about`) is exactly one `CREATE
TABLE`, no `INSERT`. **No row is seeded**: while none exists the page and the editor fall back
  to the catalogs, so there is nothing to keep in sync. The dev `kavan.db` was backed up to
  `kavan.db.bak-before-prompt-35` and migrated (14 rows in `__drizzle_migrations`).
- **Read tolerant (the Bans rule), pinned per column** in `common/schemas/__tests__/about.test.ts`:
  every text column reads NULL and an ABSENT key as `''`; `portraitImage` reads NULL, absent and
  a non-upload path as `null`; each co-founder list goes through `jsonArrayOfValid`, so NULL,
  junk JSON and a non-list read as `[]` and a malformed item is dropped while its siblings stay.
  `cofounderSchema` is `founderSchema.omit({ born: true })` — `founderSchema` is not edited, and
  its `embeddedImagePath` / `embeddedImageAlt` leaves come with it.
- **Write exact:** `aboutWriteSchema` is a `strictObject` of the whole record; a co-founder is a
  `strictObject` with `name` `.min(1)`, and neither a co-founder photograph nor the portrait is
  ever stored without a description (both languages for the portrait).
- **The repository UPSERTS** on `id`, `index-card-repository`'s pattern: the first save creates
  row 1, so the action has no 404 branch.

**The owner, for production** — back up first; the build migrates a copy, then `migrate` applies
0013 to the real file (as in prompt 30):

```bash
cp -p data/kavan.db data/kavan.db.bak-before-prompt-35
/root/srv/nginx/edge app build client-moslehifard-site
/root/srv/nginx/edge app up client-moslehifard-site
```

`data/kavan.db` and production were NOT migrated here. Nothing needs to be seeded afterwards.

### The fallback rule, and where it runs

**A stored value that holds anything after a trim wins; otherwise the catalog key it replaced
fills in**, field by field. It runs in TWO places, each with the catalog it needs:

| Field           | Catalog fallback                                          |
| --------------- | --------------------------------------------------------- |
| lead            | `about.lead`                                              |
| disciplines     | `about.disciplineList`                                    |
| based in        | `ui.tehran`                                               |
| profile heading | `about.profile`                                           |
| name / role     | `about.name` / `about.role`                               |
| biography       | `[about.bio1, about.bio2]` (form: bio1, blank line, bio2) |
| portrait + alt  | `/about/mansoureh-moslehi.jpg` + `about.photoAlt`         |

- **The page:** `AboutScreen` (it holds the dictionary). `getAbout` returns `null` with no row,
  and the localized strings otherwise; a stored portrait needs a description in the page's
  language (`toLocaleImage`), else the shipped one shows. The markup and classes are unchanged,
  so with no row — or a row whose fields are all empty — the HTML is identical to before
  (a test renders both and compares `innerHTML`). The meta description is the stored lead, else
  `about.lead`. The biography is split on blank lines (`toParagraphs`; a single line break stays
  inside its paragraph), one `.person__bio` per paragraph.
- **The editor:** the `/dashboard/about` ROUTE computes the fallbacks with `getIntl('en')` and
  `getIntl('fa')` and hands them to `AboutForm`, which reads no catalog. `toAboutFormValues` is
  prompt 34's `toIndexCardFormValues` rule. **Persian comes from the Persian catalog, never from
  the English value** (pinned). The portrait is NOT defaulted — the shipped file is not an
  upload — so `ImageUploadField` shows it through `fallbackPreview` ("Built-in portrait — shown
  until you upload one") while the value stays `''`. The portrait DESCRIPTION is defaulted to
  `about.photoAlt`, the shipped portrait's own, so it is what the page reads aloud today; its
  help text says to change it with a new upload.
- **Defaults, not a write.** With no row, `RecordForm` gets `allowPristine` (the form is a create
  seeded with valid defaults), so the owner can save it unchanged — which writes exactly what the
  page shows. After the first save the form is an ordinary edit form.
- **Nothing is required but what describes a picture**, because an empty field is a fallback on
  the page, never a blank. What is refused: a portrait upload without a description in either
  language (`requireAltWithImage`'s sentences, subject "portrait"); a co-founder photograph
  without a description, checked on BOTH lists against the ENGLISH row's image by index (the
  Persian row's own `image` is only what the last save copied); an English co-founder list
  beside an empty Persian one (`requireTranslatedList`); a co-founder without a name.

### The cache tag

**`about`**, set by `getAbout` (`'use cache'`, `cacheLife('max')`), purged by
`updateAboutAction` and by nothing else. One tag, no instance tag — a singleton. Photograph
sizes are read from their files inside the cached read (`withImageSizes`), as `getTeamMembers`
does. The team keeps its own `team` tag.

### The dashboard area

`DASHBOARD_AREAS` gained `{ segment: 'about', label: 'About', table: 'about', … }` **directly
above Team** (both are `/about`); `DashboardNav` picks it up and highlights it on
`/dashboard/about`. `AboutForm` has three sections: **Introduction** (lead, multiline;
disciplines; based in), **Profile** (heading, name, role, biography — "Separate paragraphs with
an empty line." — the portrait uploader and its description pair, `requiredWithImage`), and
**Co-founders**: two `RepeatableGroupField`s exactly as `StudioForm` edits founders — name, role,
biography (multiline) and portrait description, `imageKey="image"` on the English list only,
`imageAltKey="imageAlt"` on both; `toAboutColumns` copies each photograph path from the English
list into the Persian one by index, and nothing else crosses languages. A missing row is not an
error screen (unlike `/dashboard/contact`).

### The Co-founders section on `/about`

Pargar's own markup, checked with `curl` on 2026-10-04: an accordion item "Co-Founders" above
"Members", holding `.col-md-3` (image, name, rank) beside `.col-md-9 team-desc`.

- `<details className="team team--cofounders">`, **closed by default**, with the Team
  accordion's `<summary className="team__head">` and caret, titled `about.cofounders`; directly
  after ~~`.about-profile`~~ the hero (prompt 38 deleted the founder block) and directly before
  the Team `<details>` (which follows at `--sp-3`, as pargar's stacked items do). ~~Left out
  entirely with no co-founder in the page's language.~~ Since prompt 38 its first row is the
  founder, so it always renders.
- One `.cofounder` row per person: `figure.team__member.cofounder__figure` holding the team's
  ~~square~~ `.team__plate` (2:3 since prompt 38, `.team__plate--portrait`; `object-fit: cover`)
  with a `LightboxTrigger` + `next/image`, or the decorative placeholder (not a trigger) with no
  photograph; the name and role under it in the team's `.team__name` / `.team__role`; and
  `.cofounder__bio`, one `.person__bio` per paragraph (~~the page's body text~~ `--fs-md` at 1.5
  in `--t-md` since prompt 38), held to a 68ch measure.
- **Geometry (`route.css`):** below 768px one column, figure first; from 768px a 12-column grid,
  the figure spanning 3 and the biography 9, `align-items: start`. Column gap
  `--cofounder-gap` (new in `globals.css`): 24px from 768px, 32px from 1024px, 40px from 1280px —
  the responsive contract's stepped gap ladder (`md:gap-6`, `lg:gap-8`, `xl:gap-10`). Rows stack
  `--sp-7` apart. Logical properties only; `/fa` puts the photograph on the right with no rule
  of its own. `COFOUNDER_SIZES` = `(max-width: 767px) 92vw, (max-width: 1440px) 23vw, 20rem`.

### New strings — authored Persian, owed a native reader

| Where                      | English                                                                                       | Persian                                                                                     |
| -------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| catalog `about.cofounders` | Co-founders                                                                                   | هم‌بنیان‌گذاران                                                                             |
| dashboard area             | About                                                                                         | درباره                                                                                      |
| dashboard sections         | Introduction / Profile / Co-founders                                                          | معرفی / نمایه / هم‌بنیان‌گذاران                                                             |
| dashboard fields           | Lead / Disciplines / Based in / Profile heading / Biography / Portrait / Portrait description | پاراگراف آغازین / زمینه‌های کار / محل دفتر / عنوان نمایه / زندگی‌نامه / پرتره / توضیح پرتره |
| dashboard lists            | Co-founders · English / · Persian, Co-founder                                                 | هم‌بنیان‌گذاران · انگلیسی / · فارسی، هم‌بنیان‌گذار                                          |
| dashboard preview label    | Built-in portrait — shown until you upload one                                                | پرترهٔ پیش‌فرض — تا وقتی پرتره‌ای بارگذاری نکنید نمایش داده می‌شود                          |
| dashboard messages         | Give every co-founder a name. / Describe the portrait in English… / in Persian…               | in `i18n/fa.ts`                                                                             |

Plus the area's summary, the form's header text, the field help texts and the co-founders help,
all in `i18n/fa.ts`. "Disciplines" and "Based in" reuse the public catalog's Persian
(«زمینه‌های کار», «محل دفتر»).

### The decisions

- **Assumptions held:** a table of its own, not the studio record; the section headings
  (Disciplines, Based in, Team, Co-founders) stay interface text in the catalogs; co-founders are
  edited in the About editor, not on the Team screen (they carry a biography); no co-founder
  content was invented for the real database — the section appears once the owner adds one.
- **Open decision — the co-founders accordion opens closed.** As recommended: as on pargar and
  as the Team accordion. Opening it by default is adding `open` to the `<details>` in
  `AboutScreen`.
- **Open decision — the biography is plain paragraphs, no formatting.** As recommended, like
  every other text field in the dashboard. A blank line separates paragraphs.
- **Also decided here:** every text field optional (an empty one is a fallback, not a blank);
  the portrait description defaulted to `about.photoAlt`; `allowPristine` while no row exists;
  Persian co-founder descriptions checked against the English photograph; the two accordions
  `--sp-3` apart.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (100 files,
  1158 tests; 1104 after prompt 34). New: `common/schemas/__tests__/about.test.ts` (per column:
  NULL, absent, junk; paragraphs; the portrait and co-founder images per locale; the strict write
  refusing an unknown key, an undescribed photograph, a nameless co-founder),
  `schemas/__tests__/about-form.test.ts` (catalog defaults per locale with no row and with an
  empty row, a stored value wins, Persian never the English value, the English-photograph rule,
  the path copied by index), `__tests__/about-actions.test.ts` (401 before parsing, upsert and
  the `about` purge only, 422, a refused key, no purge on a failed write),
  `lib/__tests__/areas.test.ts` (About directly before Team, highlighted on `/dashboard/about`),
  and six new `AboutScreen` cases (catalog text and shipped portrait with no record; the same
  HTML for no record and an empty one; field-by-field replacement; the section absent with none,
  and closed, between the profile and the team, with photograph, name, role and biography;
  Persian heading and placeholder). `fa-coverage` passes.
- **In a browser** (headless Chromium 1243, `next dev` on :3235) against a COPY of
  `data/kavan.db` migrated to 0013 and a scratch copy of the uploads volume (`docker cp`);
  `data/kavan.db`, the volume and `uploads/` were not written:
  - Before any save: `/fa/about` and `/en/about` at 390, 768 and 1440 — the `.sheet`'s HTML and
    its screenshot were BYTE-IDENTICAL to the ones taken before `AboutScreen` changed.
  - `/dashboard/about`: every field filled in both languages with today's wording, the built-in
    portrait shown with its label, About highlighted in the sidebar directly above Team; in
    Persian at 390 px, «درباره», no sideways scroll.
  - Saved unchanged: row 1 created; `/about` still byte-identical in all six cases.
  - Changed the English lead and the Persian name: `/en/about` showed the new lead and `/fa/about`
    the new name; every other field kept its text.
  - Added a co-founder in both lists with a photograph uploaded on the English one: the Persian
    item got the same path. `/about` showed a closed «هم‌بنیان‌گذاران» / "Co-founders" accordion
    between the profile and the Team accordion. Opened: at 1440 the figure is 262 px (3/12 of
    1166 with 40 px gaps) and the biography 562 px (68ch; 9/12 would be 864); at 768, 143 px with
    24 px gaps; at 390 they stack, figure first; on `/fa` the figure is on the right. The
    photograph opened the viewer ("2 of 3 - Nima Rahimi on a building site", «۲ از ۳ - …»). No
    sideways scroll. Removed the co-founder: the section disappeared on both pages.
- **Not verified:** Safari, Firefox, a real phone, a screen reader; the portrait upload itself
  (the co-founder upload exercised the same field); the live site — nothing was deployed. The
  photograph used was an existing upload standing in for a person.
- **Seen, not caused here:** `next dev`'s "runtime data during prerendering" notice on
  `/dashboard`, `/dashboard/login` and `/dashboard/about` (prompts 26–34 saw it on other
  dashboard routes). Production's `team_members` holds one visible member named "Test".

## Sage surfaces, the footer's copyright and the contact maps (prompt 36)

Three changes the owner asked for together. (a) The business card's sage, `#d0d3c0`, is felt
across the site and the dashboard in both themes: a surface in the light theme, the hue of every
near-black in the dark, and the accent on more hover and selection marks. (b) The footer bar has
two ends: the city and the clock at the inline start, a copyright line at the inline end. (c) On
`/contact` an address can carry a Google Maps link (its text becomes the link) and a map (an
embedded Google map under the contact block). No migration, no new dependency.

```
  src/app/globals.css                            --sage; both ramps re-tinted; --map-ratio, --cmaps-gap
  src/app/__tests__/palette.test.ts              new — every ratio below, @theme = :root, where the sage is
  src/app/[locale]/layout.tsx, (dashboard)/layout.tsx   themeColor = the new --s-0
  src/common/styles/route.css                    the accent's reach, the footbar's two ends, .cmaps
  src/common/components/variants/*.ts            masthead switch (sage chip), button, tab switch
  src/common/components/layout/Copyright.tsx     new — the cached year and the sentence
  src/common/components/layout/Footbar.tsx       the second group
  src/common/i18n/tehran-time.ts                 tehranYear()
  src/common/schemas/contact.ts                  address mapUrl / embed; isGoogleMapsUrl, toEmbedSrc, mapEmbedSrc
  src/modules/contact/components/ContactScreen.tsx   the address link and the Map section
  src/modules/dashboard/schemas/contact-form.ts, components/ContactForm.tsx   two address columns
```

### 36.1 — the sage, by token

`--sage: #d0d3c0` (and `--color-sage`) is new in `:root`, with a comment that it is the card's
colour and is NOT redefined per theme. Every value is still written as hex in both `@theme` and
`:root`, so the light theme's `--s-3` and the dark theme's `--a-1` are the same hex as `--sage`,
not a `var()`. `palette.test.ts` checks that they match.

**REVERSED IN PROMPT 38: every surface, accent and rule below is zero-chroma again, in both
themes, and `--sage` is used only by the dark theme's logo tile.** See that prompt's section for
the new values. ~~**Which surface is exactly `#d0d3c0`:** in the LIGHT theme it is `--s-3`, the
cards-and-wells step (open decision, taken as recommended). In the DARK theme it is `--a-1`, the
accent, as it has been since prompt 20, and the dark rules are drawn in it.~~

| token         | dark: was → is                           | light: was → is                        |
| ------------- | ---------------------------------------- | -------------------------------------- |
| `--s-0`       | `#0a0a0a` → `#0d0e08`                    | `#f7f7f5` → `#e7e9df`                  |
| `--s-1`       | `#0f0f0f` → `#14150e`                    | `#f0f0ed` → `#e0e2d5`                  |
| `--s-2`       | `#151515` → `#1b1c15`                    | `#e8e8e4` → `#d8dbcb`                  |
| `--s-3`       | `#1b1b1b` → `#22241c`                    | `#e0e0db` → **`#d0d3c0`** (= `--sage`) |
| `--s-4`       | `#232323` → `#2c2d26`                    | `#d6d6d0` → `#c6cab8`                  |
| `--t-lo`      | `#8a8a8a` → `#959595`                    | `#555555` → `#4f4f4f`                  |
| `--a-2`       | `#8e9288` → `#969b8f` (card's 2nd grey)  | unchanged `#4a4e44`                    |
| `--rule`      | `rgba(245,245,245,.09)` → sage `.09`     | `rgba(10,10,10,.09)` → ink `.09`       |
| `--rule-md`   | `rgba(245,245,245,.16)` → sage `.16`     | `rgba(10,10,10,.16)` → ink `.16`       |
| `--rule-hi`   | `rgba(245,245,245,.34)` → sage `.44`     | `rgba(10,10,10,.34)` → ink `.6`        |
| `--row-hover` | unchanged                                | `rgba(10,10,10,.03)` → ink `.04`       |
| `--danger`    | `#d97757` → `#df7e5e`                    | `#9a4225` → `#8c3a1f`                  |
| `themeColor`  | `#0a0a0a` → `#0d0e08` (site + dashboard) | `#f7f7f5` → `#e7e9df`                  |

"sage" in the rules is `rgba(208, 211, 192, …)`; "ink" is the light accent `#262922` as
`rgba(38, 41, 34, …)`. Unchanged in both themes: `--t-hi`, `--t-md`, `--t-xlo`, `--a-1`,
`--a-glow`, `--danger-quiet`, and every `*-on-image` token (they sit over photographs and video).

- **How the ramps were made.** Light: mixed in oklab from `--sage` and `#fbfbf8` at 45% (the
  prompt's starting point, kept), 62% and 80%, then `--sage`, then `--sage` taken 14% toward
  `#8e9288` for `--s-4`. Dark: the prompt's starting point
  (`color-mix(in oklab, var(--sage) 6%, #0a0a0a)`) comes out as `#131313`, which only lifts the
  black and rounds to a neutral grey. So each dark step takes a 2–6% oklab mix of `--sage` for
  lightness plus half of `--sage`'s oklab hue (a, b) on its own. That reads as a deep olive-green
  black.
- **Three text tokens moved instead of the ground** (the rule: never lighten the ground back to
  grey). The tinted dark `--s-4` is lighter than before, which put the dark `--t-lo` at 4.0:1 on
  it, so `--t-lo` went up. The light `--t-lo` and `--danger` went darker for the new light
  `--s-4`. The dark `--a-2` became `#969b8f`, the card's second grey that the old comment
  already named, and the dark `--danger` went up a step.
- **`--rule-hi` is the one rule held to 3:1**, because it marks a control's edge on hover.
  `--rule` and `--rule-md` are decorative dividers (about 1.2 and 1.4:1) and stay faint.

**The contrast table**, computed with the WCAG 2 formula by `palette.test.ts` (the build fails
under target). Rules are composited over the ground they sit on. Targets: 4.5 for `--t-hi`,
`--t-md`, `--t-lo`, `--a-2` and `--danger`; 3 for `--t-xlo`, `--a-1` (focus ring) and `--rule-hi`.
`--t-xlo` is also held at 4.5 on `--s-0`.

| token       | dark on `--s-0` / `--s-4` | light on `--s-0` / `--s-4` |
| ----------- | ------------------------- | -------------------------- |
| `--t-hi`    | 17.8 / 12.8               | 15.4 / 11.3                |
| `--t-md`    | 7.7 / 5.5                 | 8.9 / 6.5                  |
| `--t-lo`    | 6.5 / 4.6                 | 6.7 / 4.9                  |
| `--t-xlo`   | 4.5 / 3.2                 | 4.7 / 3.4                  |
| `--a-1`     | 12.7 / 9.1                | 12.0 / 8.8                 |
| `--a-2`     | 6.8 / 4.9                 | 7.0 / 5.1                  |
| `--danger`  | 6.7 / 4.8                 | 6.3 / 4.6                  |
| `--rule-hi` | 3.3 / 3.0                 | 3.8 / 3.0                  |

**Where the green shows.** The tokens reach every page by themselves: the ground, the photo
frames and plates (`--s-1`), the filter drawer, the viewer's backdrop and sidebar, the dashboard.
The public CSS barely used `--s-3`, though, so two rules make the sage a surface on every public
page:

- **The masthead's two switches** (`variants/masthead-switch.ts`) are filled `bg-s-3`. In the
  light theme they are sage chips on every page and in the viewer's rail. In the dark theme they
  are a raised green-black.
- **A front-page column under the pointer or the focus** (`route.css`) is `--s-2`, with no
  transition, and only while the stage is not open, so the FLIP's expanding column stays on the
  ground. **Retired in prompt 41**: the index sits on a photograph, and the slab would
  cover it (prompt 41, 41.2).

Measured at 1440: neither is heavy. The hovered column reads as a sage panel behind its
photograph, and the chips are two small squares. So `--s-3` stays the sage step, and the `--s-2`
fallback the decision offered was not needed.

**The accent's reach.** It is applied only to marks of selection, hover on controls, and focus.
Body text is untouched.

- `route.css`: the viewer rail's pressed view, the Team accordion's hover, the fold's More/Less,
  and the PDF reload and download hovers all take `--a-1`.
- Utilities: the masthead switches' hover (text and border), the dashboard nav's hover, and a new
  2px inline-start `border-a-1` mark on the current area (transparent on the others, so nothing
  shifts). Also the outline and ghost `Button` hovers, `TabSwitch`'s unselected hover, the dialog
  close, and `RecordTable`'s sort hover.
- Already `--a-1`, unchanged: `:focus-visible`, the active filter option, the stepper marks and
  the wipe.

In the light theme `--a-1` is the sage ink and in the dark theme the sage, so every one of these
reads as the brand colour. The theme script, `data-theme`, the switch, the logos, the photographs,
the PDF paper and the video controls are untouched.

### 36.2 — the footer's copyright

- `Footbar` keeps `.footbar__set` (the city and the clock) first and adds
  `<Copyright locale={locale} />` last, a `<p className="footbar__copy">`.
- **`route.css`'s `.footbar { justify-content: center }` is removed** and its comment rewritten.
  Prompt 12 centred a lone group. Now there are two groups again, so the port's own
  `space-between` puts the clock on the left of `/en` and the right of `/fa` with no RTL rule.
- ~~Where both do not fit on one line (a phone), the bar wraps (`flex-wrap`), and the copyright
  takes the second line, still at the inline end (`margin-inline-start: auto`). The gap between
  the groups follows the gap ladder: 16px at base, the port's 24px from 768px.~~ SUPERSEDED IN
  PROMPT 37: below 768px the bar is a column of two centred lines in a taller `--foot-h` (see
  prompt 37); from 768px it is unchanged. The line height is
  1.5. At the inherited 1.85, two Persian lines measured 43px, 3px past the 40px bar at 360px.
- **The sentence** is composed in code, because the catalogs may not hold `{`/`}`:
  `© {num(year)} {brand.name}. {ui.rightsReserved}`. It reads "© 2026 Moslehi Fard. All rights
  reserved." and "© ۲۰۲۶ مصلحی فرد. تمامی حقوق محفوظ است.". The bidi order was checked in the
  browser: © at the start and both full stops in place. The footer's uppercase applies in English.
- **The year is cached, not dynamic.** `currentTehranYear()` is `'use cache'` +
  `cacheLife('days')` and returns `tehranYear(new Date())`, the Gregorian year in `Asia/Tehran`
  (new in `tehran-time.ts`, tested at the New Year boundary). It is NOT inside the clock's
  `<Suspense>`, and `Footbar` is not dynamic.
- **The route table, compared with the branch point's prerender manifest.** The same 104
  prerendered routes and the same dynamic routes are reported, and every ◐/○/ƒ marker is
  unchanged. What changed is the revalidate interval. Every public page now revalidates daily
  (`1d / 1w`; 82 routes) where it was `30d / 1y` (75 routes, from `cacheLife('max')`) or never
  (`/en|fa/{projects,design,media,studio}`). This is the price of a year that turns over by
  itself: the static shell is regenerated in the background at most once a day, and 1 January may
  show the old year for up to a day.

### 36.3 — the contact maps

- **Two keys INSIDE each address item**, `mapUrl` and `embed`, per locale like the address. No
  column was added. Read side (`addressSchema`): an absent key reads as `''` (the Bans rule), and
  so does any value that is not a Google Maps link or embed. A row edited outside the dashboard
  therefore can never put another site in the link or the iframe. Pinned in
  `common/schemas/__tests__/contact.test.ts`.
- **Validation**, shared through `common/schemas/contact.ts`:
  - `isGoogleMapsUrl`: https, and the host is `google.com`, `www.google.com`, `maps.google.com`,
    `goo.gl` or `maps.app.goo.gl`.
  - `isGoogleMapsEmbed`: starts with `https://www.google.com/maps/embed`, has that origin, and
    its path is `/maps/embed…`.
  - The write schema (`addressWriteSchema`) and the dashboard's list rule
    (`requireContactLists`) both use them. The dashboard refuses on the list's path, with a
    sentence naming what is accepted.
- **The snippet.** `toEmbedSrc` turns Google's whole "Share → Embed a map"
  `<iframe src="…" …></iframe>` into its `src`, decoding `&amp;`. It runs as a transform in the
  address row schema, on the form AND the submission, before validation. So only a
  `https://www.google.com/maps/embed…` URL is ever stored. A snippet that is not Google's is
  still refused.
- **The page.** An address with a `mapUrl` has its TEXT as
  `<a class="magnet" target="_blank" rel="noopener noreferrer">`, with a visually hidden
  `contact.openMap`. ~~Under the split~~ (in the details column under the list since prompt 37)
  there is a `<section class="cmaps">` with the heading
  `contact.map` and one `<figure>` per address that has an embed or a link:
  - The iframe's `src` is the embed, else
    `https://www.google.com/maps?q=<encodeURIComponent(text)>&output=embed` (`mapEmbedSrc`).
  - The iframe has `title` = "label — text", `loading="lazy"`,
    `referrerPolicy="no-referrer-when-downgrade"`, `allowFullScreen`, and no inline style.
  - The figcaption is the label (the text when there is none).
  - ~~Layout: one column below 768px, two from 768px when there are two or more, each
    `--map-ratio` (4/3, new) with a 1px `--rule` frame, gap `--cmaps-gap` (16/24/32/40 per the
    ladder, new).~~ SUPERSEDED IN PROMPT 37: two a row below 480px, three from 480px, square
    (`--map-ratio` 1/1), gap 8/12/16, no `--two` modifier. The 1px `--rule` frame stays.
  - No address with either key: no section.
- **The dashboard.** `ADDRESS_COLUMNS` gained "Google Maps link" (ltr) and "Map embed
  (optional)" (ltr, multi-line, because a snippet is long). ~~Each about 235px wide, side by
  side with the Persian list.~~ Since prompt 37 both span the row (`wide`), the embed is six rows,
  and the English list is stacked above the Persian one. Both empty rows carry `''`, and the
  English list carries the help text from the prompt, including "paste the same link and embed
  in both lists".

**The iframe and its cookies (open decision, taken as recommended).** It is lazy, so Google is
not contacted until the map nears the viewport. Once it loads, Google sets its own third-party
cookies and receives the visitor's IP; there is no consent flow (out of scope). If the owner ever
wants no Google request before the visitor asks, the alternative is a click-to-load placeholder
in `ContactScreen`.

### New strings — authored Persian, owed a native reader

| Where                   | English                                  | Persian                              |
| ----------------------- | ---------------------------------------- | ------------------------------------ |
| `ui.rightsReserved`     | All rights reserved.                     | تمامی حقوق محفوظ است.                |
| `contact.map`           | Map                                      | نقشه                                 |
| `contact.openMap`       | (opens Google Maps)                      | (در نقشهٔ گوگل باز می‌شود)           |
| dashboard column        | Google Maps link / Map embed (optional)  | پیوند نقشهٔ گوگل / کد نقشه (اختیاری) |
| dashboard help + errors | the addresses' help and the two refusals | in `modules/dashboard/i18n/fa.ts`    |

The first three are the prompt's own Persian (the copyright sentence was given verbatim).

### The decisions

- **Assumptions held.** The owner chose surfaces AND accents. "Time zone on the left, copyright
  on the right" describes `/en`, and `/fa` mirrors it. The owner chose a link field, and the
  address-text search is only the fallback. The dashboard turns green too (it is dark-only, so it
  takes the dark ramp).
- **`--s-3` is exactly `#d0d3c0` in the light theme**, as recommended. It was judged at 1440, not
  too heavy, on the chips and the hovered column.
- **The Google iframe loads lazily**, as recommended, and its cookies are recorded above.
- **Also decided here:**
  - The dark ramp carries the hue separately from the mix (above).
  - Three text and danger tokens and two rule alphas moved to keep the targets.
  - The read side blanks a non-Google link or embed.
  - The submission also reduces a snippet.
  - The footer line height.
  - Pages now revalidate daily (above).

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (102 files, 1220
  tests; 1158 after prompt 35). New tests:
  - `palette.test.ts`: every ratio above, `@theme` = `:root`, the light block restating both
    names, where the sage is, and the light ground being green-grey.
  - `footbar.test.tsx`: the set first and the copyright last, Persian digits and sentence on fa,
    the real cached year, and the New Year turnover.
  - Contact schema: old items read with `''`, foreign links and embeds blanked, the write schema
    accepting `maps.app.goo.gl` and an embed src and refusing another host, http, a snippet and a
    look-alike host, and `toEmbedSrc` / `mapEmbedSrc`.
  - Contact form: the snippet becomes its src on the form and the submission, the refusals land
    on the list's path, and stored values reopen.
  - `ContactScreen`: the link with `_blank` and the hint (en and fa), the iframe src, title,
    loading, referrer policy and full screen, the `q=` form, the captions, and no section without
    maps.
- **In a browser** (headless Chromium 1243, `next dev`). This branch and the branch point (a
  temporary worktree of `prompt-35-about-editor-cofounders`) ran side by side, each against its
  own COPY of `data/kavan.db` migrated to 0013, with uploads copied from the `kavan_studio`
  container. `data/kavan.db`, the volume and `uploads/` were not written.
  - **Screenshots.** 112 per server: `/en` and `/fa`, 390 and 1440, both themes, of the index,
    `/projects`, `sarv-residence` (the viewer at 1440), `/design`, `/media`, `/about` and
    `/contact`, plus `/dashboard/projects` at 390 and 1440. The green shows on every one, no text
    is lost, photographs and logos are identical, and no page scrolls sideways. Computed
    backgrounds:
    - html/body: dark `rgb(13, 14, 8)` (was `rgb(10, 10, 10)`), light `rgb(231, 233, 223)` (was
      `rgb(247, 247, 245)`), dashboard `rgb(13, 14, 8)`.
    - A card's frame (`.card__frame`): dark `rgb(20, 21, 14)` (was 15), light
      `rgb(224, 226, 213)` (was 240/240/237).
    - The masthead chip: light `rgb(208, 211, 192)`, dark `rgb(34, 36, 28)`.
    - A hovered column: light `rgb(216, 219, 203)`, dark `rgb(27, 28, 21)`.
  - **The footer** at 360, 768 and 1440 on `/en` and `/fa`: the clock is at the inline start and
    the copyright at the inline end. At 360 the two groups wrap onto two lines inside the 40px
    bar, with no overlap and `scrollWidth === innerWidth`. The year is `2026` on `/en` and `۲۰۲۶`
    on `/fa`.
  - **The maps, in the dashboard on the copy.** The first address in both lists got a
    `maps.app.goo.gl` link and Google's whole iframe snippet; the second got a link only. Saved,
    the database holds the snippet's `src`, not the snippet.
    - `/en` and `/fa/contact` at 390 and 1440 show both addresses as new-tab links with the hint,
      the "Map" / «نقشه» heading, and two Google maps (the embed, then the `q=` search) with
      their labels as captions.
    - They are side by side at 1440 (563 × 422 each, mirrored on `/fa`) and stacked at 390
      (328 × 246). Both maps loaded from Google in the headless browser.
    - A non-Google link (`example.com`) and embed are refused with the sentence under the list,
      and Save is disabled.
- **Not verified:**
  - Safari, Firefox, a real phone, a screen reader.
  - Google's cookies, observed: the claim is from Google's documented behaviour, not a cookie
    inspection.
  - A real `maps.app.goo.gl` link: the test links are made up and were not followed.
  - The live site: nothing was deployed.
  - The dashboard in Persian.
  - The FLIP transition with the hovered column's new background. The rule is off on an open
    stage, but the transition itself was not filmed.

## Contact map grid, wider dashboard rows, phone footer and the viewer's logo (prompt 37)

Five owner-reported UI problems, fixed together. The contact maps move into the details column
as a small grid. The dashboard's map-embed and co-founder fields get the form's full width. The
phone footer becomes two calm, centred lines. The viewer's sidebar shows the logo in its top
band, which is now smaller. The rail's theme and language switches lose their chip. No
migration, no new dependency.

```
  src/modules/contact/components/ContactScreen.tsx      `.contact-split__info` = the list + the maps
  src/modules/dashboard/components/RepeatableGroupField.tsx   column keys `wide`, `rows`
  src/modules/dashboard/components/{Contact,About}Form.tsx    wide columns; the EN/FA pairs stacked
  src/common/components/layout/Wordmark.tsx             new — the logo link, from Masthead
  src/common/components/layout/{Masthead,ThemeSwitch,LanguageSwitch}.tsx   Wordmark; `surface`
  src/common/components/variants/masthead-switch.ts     `surface: chip | plain`
  src/common/components/lightbox/{LightboxSide,LightboxGroup,side-context}.tsx   brand row, followHome
  src/app/[locale]/(site)/layout.tsx                    `sideLabels.brand`
  src/common/styles/route.css, src/app/globals.css      .cmaps, .footbar, .lbx-side__col / .lbx-brand
```

### 37.1 — the maps in the details column

- `ContactScreen` wraps the `<ul class="clist">` and the maps' `<section class="cmaps">` in one
  `<div class="contact-split__info">`, the split's first child. The split still has exactly two
  children, the details column and the form column. The maps sit directly under the list, so
  they are on the left of `/en` and the right of `/fa` (the grid follows `dir`). The section after
  the split is gone. "No address with a map → no section" still holds, and the figure, iframe and
  caption markup and attributes are unchanged.
- `.cmaps` opens `--sp-6` under the list. That is the distance the form column's heading keeps
  from its intro (`.sheet__h`'s `--sp-2` padding plus `--sp-4` margin, then `.cblock__v`'s
  `--sp-2`). The heading's top margin is already zeroed by `.contact-split .sheet__h`.
- `.cmaps__grid` is `repeat(2, minmax(0, 1fr))` below 480px and `repeat(3, …)` from 480px,
  whatever the count. One map takes one cell, never the row. The `--two` modifier is deleted
  (CSS and markup).
- `--map-ratio` is `1 / 1` (square). `--cmaps-gap` is re-picked for small tiles inside a column:
  8px at base, 12px from 768px, 16px from 1280px (it was 16/24/32/40).
- `.cmaps__cap` gained `min-inline-size: 0` and `overflow-wrap: anywhere`, so a long label wraps
  inside its cell.
- The small maps carry no link of their own. The address text above already opens Google Maps.

### 37.2 — the dashboard's wide rows

- `RepeatableGroupColumn` gained `wide?: boolean` and `rows?: number`.
  - `wide` puts `sm:col-span-2` on the row grid's item: the `Textarea` itself, or the `Input`'s
    container (`classNames.container`). That is the same span `ImageAltColumn` always had.
  - `rows` sets the textarea's rows; the default is 2.
  - With neither key set, the markup is exactly what it was, so every other caller is unchanged.
- `ADDRESS_COLUMNS`: `mapUrl` is wide; `embed` is wide with 6 rows. `COFOUNDER_COLUMNS`: `bio` is
  wide with 8 rows. Label, text, name and role stay half-width.
- The two pairs (addresses and co-founders) are STACKED: `flex flex-col gap-4` instead of
  `grid gap-4 md:grid-cols-2`, English above Persian. The Persian lists keep
  `dir="rtl" lang="fa"`, and the map link and embed stay `ltr`. Every other section of both
  forms keeps its layout. No new dashboard string.

### 37.3 — the phone footer

- Below 768px (`route.css`), `.footbar` is a column: `.footbar__set` (city and clock), then
  `.footbar__copy`, both centred. The gap between them is `--sp-1`. The padding is `--sp-2`
  above and `--sp-2 + env(safe-area-inset-bottom, 0px)` below. The copyright keeps `--fs-xs`;
  nothing is hidden.
- `--foot-h` in a new `(max-width: 767.98px)` block in `globals.css`, placed after the
  `991.98px` block that it overrides:
  `calc(max(5vh, 2 × 1.5 × var(--fs-xs) + var(--sp-1) + 2 × var(--sp-2)) + env(safe-area-inset-bottom, 0px))`.
  - Measured: 49px on `/en` and 51–52px on `/fa`, which has the larger Persian `--fs-xs`
    (it was 40px). 54px on `/fa` at 767 × 1024.
  - The stage's grid row, the route's scroller and `--detail-view-h` read it.
  - Measured: the scroller ends exactly at the bar's top on `/fa/contact` and on a project page.
- From 768px the bar is unchanged: one row, `space-between`, the copyright at the inline end.
  The base rules (`flex-wrap`, `row-gap: 0`, line height 1.5, the copyright's
  `margin-inline-start: auto` and `text-align: end`) are kept. The phone block overrides them.
- `viewportFit: 'cover'` is unchanged. This is the first use of `env(safe-area-inset-*)` in `src`.

### 37.4 — the rail's switches, plain

- `mastheadSwitchVariants` has a `surface` variant.
  - `chip` is the default: today's classes, unchanged.
  - `plain` is `text-t-lo hover:text-t-hi`, with no border, background or radius.
- `ThemeSwitch` and `LanguageSwitch` take an optional `surface`. The masthead passes none and
  keeps its sage chips. `LightboxSide` passes `plain` for both.
- `mastheadSwitchControlVariants`' focus ring is untouched, and so are `.lbx-rail__switch`'s
  1.75rem box and its 44px `::after` hit area. Neither component was forked.

### 37.5 — the logo in the viewer's sidebar

- **`Wordmark`** (`common/components/layout/Wordmark.tsx`, exported from the layout index)
  renders the masthead's link: both logo tiles (`-3` / `-2`, unoptimized, with the
  `.wordmark__logo` crops) and the name. Its props are `href`, `name`, `label` (the aria-label),
  `className`, `id`, `priority` and `onClick`. It has no hooks and no server-only import.
- **`id="home"` and `.wordmark` are NOT baked in.** `Masthead` passes
  `className="wordmark magnet"`, `id="home"` and `priority` itself, so its DOM is what it was.
  The reason:
  - `motion/shell.ts` looks up `#home`, and a second `#home` would be invalid HTML.
  - `motion/preload.ts` fades the first `.wordmark`, and a second one would be a target for it.
  - Pinned in `layout/__tests__/masthead.test.tsx` (exactly one of each). Measured in the browser
    with the viewer open: one `#home` and one `.wordmark`.
- **The words** come in `SideSwitchLabels.brand?: { name, label, href }`. The site layout passes
  `t('brand.name')`, `` `${t('brand.name')} — ${t('ui.home')}` `` and `localeHref(locale)`.
  `LightboxGroup` memoises them by their strings, like `theme` and `languages`. The dashboard
  passes none, and then no logo renders.
- **Structure.** `.lbx-side` holds the rail, then `.lbx-side__col`. The column is a flex column
  holding:
  - `.lbx-brand` (`flex: none`, `--lbx-head` tall, ~~inline padding 0.9vw~~ since prompt 38 no
    inline padding and reaching back over the rail's column, so the logo sits at `#home`'s x),
    holding the `Wordmark` with class `lbx-brand__link`;
  - then the keyed `<section class="lbx-aside">` (`flex: 1`, `overflow-y: auto`).

  The logo is outside the keyed panel, so switching Details ↔ All photographs remounts the
  panel, never the logo, and the logo does not scroll away. The column's inline-end hairline
  moved from `.lbx-aside` to `.lbx-side__col`, so it still runs the full height.

- `.lbx-brand__link` copies `.wordmark`'s values through the same tokens: `--fs-sm`, `--tr-mid`,
  uppercase, the 0.75em gap, `--t-md`, `--t-hi` on hover. It has no colour transition, like the
  rail. The 2rem tile and its theme ink come from the existing `.wordmark__logo` rules.
- ~~`.lbx-aside`'s top padding is `--sp-6`, the contract's card-interior step at ≥1024
  (`lg:p-8`). It was `var(--head-h)`. Its bottom (`--foot-h`) and inline (0.9vw) padding are
  unchanged.~~ Prompt 38: top padding 0 (the back link starts just under the `--head-h` band),
  bottom `--sp-6` (the column now stops at the frame's bottom band); inline 0.9vw unchanged.
- **`followHome`** (in `LightboxGroup`, passed in the side context). It closes the viewer and
  lets the link navigate. Modified and non-primary clicks are left alone, as `followBack` leaves
  them. **Unlike `followBack`, it drops the viewer's `onClose` first.** A project page's desktop
  entry (prompt 32) leaves through `onClose` (`router.back()` or `replace(listHref)`), and running
  it would race the home navigation the visitor asked for. Pinned:
  - a test proves `onClose` is not called and the click is not prevented;
  - the browser lands on `/en` or `/fa` with no viewer.

### The decisions

- **Assumptions held.**
  - "The left sidebar under the user informations" is the details column, mirrored on `/fa`.
  - "Three a row" applies from 480px, two below.
  - "Much more bigger" means wider; the controls were already 44px tall.
  - The empty space is the sidebar's `--head-h` band.
  - "Like the grid and description buttons" means the rail's icon buttons.
- **Open decision — the full wordmark at the narrowest sidebar.** Taken as recommended: tile
  plus name at every width. Measured: the link is 162px on `/en` (100px on `/fa`) in a column of
  288px at 1280, 317px at 1440 and 416px at 1920.
- **Open decision — no click-to-enlarge on a small map.** Taken as recommended. The address text
  already opens Google Maps in a new tab.
- **Observed, not changed: 900–1023px.** In that band the split is two columns, and the details
  column is only ~315px wide, so a map cell is ~97px. That is the size the "two below 480px"
  rule avoids on phones. The prompt fixed three a row "at every width from 480px", so it was
  built that way.
  - If the owner finds those cells too small, the fix is a container query on
    `.contact-split__info`: three a row only when the COLUMN is wider than ~400px.
- **Also decided here:**
  - `.cmaps` sits `--sp-6` under the list.
  - The map gap is 8/12/16.
  - The phone footer's gap is `--sp-1` and its padding `--sp-2`.
  - `.lbx-aside` starts `--sp-6` under the brand row.
  - `followHome` drops `onClose`.
  - The sidebar's logo is not `priority`.
  - The two stacked lists keep `gap-4`.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (104 files,
  1241 tests; 1220 after prompt 36). New or changed tests:
  - `ContactScreen`: the split's first child is `.contact-split__info`, holding `.clist` and
    then `section.cmaps`; no `.cmaps` outside it; one grid class whatever the count; no link
    inside a map.
  - `dashboard/components/__tests__/RepeatableGroupField.test.tsx`:
    - `wide` and `rows` on an input and a textarea; a column with neither renders as before;
    - `ContactForm`'s link and embed are wide and the embed has 6 rows; `AboutForm`'s biography
      is wide with 8 rows;
    - both pairs stacked with English first, Persian still `rtl`.
  - `lightbox.test.tsx`:
    - the rail switches are plain and keep the focus-ring class;
    - the logo links home with the brand label, outside the panel and the same node across
      views;
    - pressing it closes the viewer without preventing the navigation, and does not run
      `onClose`;
    - a Ctrl-click is left alone; no brand words means no logo.

    The `next/link` mock now passes every prop through.

  - `layout/__tests__/masthead.test.tsx`: one `#home` and one `.wordmark`; both switches are
    chips; a switch with no `surface` is the chip and `plain` is bare; `Wordmark` bakes in
    neither the id nor the class.
- **In a browser** (headless Chromium 1243, `next dev`). This branch and the branch point (a
  temporary worktree of `prompt-36-sage-footer-map` with a hard-linked `node_modules`: Turbopack
  refuses a symlinked one) ran side by side. Each used its own COPY of `data/kavan.db`, with the
  uploads copied from the `kavan_studio` container. `data/kavan.db`, the volume and `uploads/`
  were not written. On the copies:
  - the second address got the first one's embed;
  - a third address was added with a link only;
  - a fourth was added with an embed and a long label.

  Results:
  - **`/contact`, `/en` and `/fa`, at 360, 480, 768, 900, 1280 and 1440.**
    - The split has 2 children, and the maps are inside the details column under the list.
      None are outside it.
    - Two cells a row at 360 (147px); three from 480 at equal widths and the same top: 129px at
      480, 207px at 768, 97px at 900, 136px at 1280, 155px at 1440. Every frame is square.
    - Captions stay inside their cells. No sideways scroll anywhere.
  - **The dashboard at 1280 and 1440.**
    - The embed and biography boxes are 918px / 998px wide. They were 235px at 1440 on the
      branch point. The embed is 148px tall (6 rows) and the biography 189px (8 rows).
    - A name or label input is 455px / 495px.
    - The English list is above the Persian one.
    - Google's whole `<iframe …>` snippet (339 characters) fits the embed box with no scroll.
      Saved, the copy's database holds the `src`, and `/en/contact` renders that map.
    - Studio could not be compared: `/dashboard/studio` is a deliberate 404 on both branches
      (hidden since 2026-09-18).
    - The editors that use `RepeatableGroupField` without the new keys are byte-identical to
      the branch point in both the form's HTML and a full-page screenshot: a project (fact
      rows), a design work, a media entry and the team.
  - **The footer.**
    - At 320 × 640, 360 × 740, 390 × 844 and 767 × 1024, on `/en`, `/fa`, `/fa/contact` and a
      project page: both lines are inside the bar, centred (±1.5px), one line each, the
      copyright's bottom 8px above the screen's bottom, no sideways scroll.
    - With `Emulation.setSafeAreaInsetsOverride` (bottom 34px; `env()` resolved to 34px): the
      bar is 83px and the copyright 42px above the bottom.
    - At 768 and 1440, on the same four pages, the bar's, the set's and the copyright's
      geometry and computed styles are identical to the branch point's.
  - **The viewer** at 1280 × 800, 1440 × 900 and 1920 × 1080, `/en` and `/fa`
    (`/projects/adib-apartment`):
    - The logo, the tile, the counter and the fullscreen button are all centred at y = 32.
    - The logo's start edge equals the back link's.
    - The back link's top is 99px. It was 138px at 1440 and 165px at 1920.
    - The logo is the same node after Details → grid → Details.
    - The rail's theme switch flipped light → dark with the viewer open, and the logo went from
      `-2` to `-3` in place.
    - The rail switches: a transparent background, 0px border and 0 radius. At rest they match
      the icons' colour in both themes (`rgb(79,79,79)` light, `rgb(149,149,149)` dark), and on
      hover the icons' `rgb(17,17,17)`. "FA" / "EN" stay 11px text.
    - Keyboard focus shows a 1px ring on Details, All photographs, the theme and the language
      switch.
    - Clicking the logo lands on `/en` or `/fa` with no `.yarl__root`.
    - The masthead's switches are sage chips (`rgb(208,211,192)`, 1px border) on `/en`,
      `/fa/projects`, `/en/contact`, `/fa/about` and `/en/design`, and behind the open viewer.

- **Not verified:**
  - A real iPhone's home indicator (only Chromium's safe-area emulation).
  - Safari, Firefox, a real phone, a screen reader.
  - The dashboard in Persian.
  - The live site: nothing was deployed.

## The viewer's frame, contact groups, no index dots, About us, black and white, the founder as co-founder (prompt 38)

Six owner-reported changes, made together. The site's image viewer sits in the page's frame.
`/contact` lists its details in three labelled groups. The index shows no masthead dots. About
is "About us". Both themes are black and white again, with the business card's sage kept only
on the dark logo tile. The founder renders as the first co-founder on `/about`. No migration,
no data write, no new dependency.

```
  src/common/components/variants/lightbox.ts        --lbx-head reads --lbx-head-site; nav slots read --lbx-foot
  src/common/styles/route.css                       the frame, the sidebar in it, the logo mask, .cgroup,
                                                    .stage:not(.is-open) .mark, the accordion head, the co-founders
  src/app/globals.css                               every colour token neutral; --sage for the logo only
  src/app/[locale]/layout.tsx, (dashboard)/layout.tsx   themeColor
  src/common/components/layout/Wordmark.tsx         both spans draw from LOGO-2; the dark one is masked
  src/common/components/layout/MarkStepper.tsx      every mark hidden at rest
  src/common/lib/motion/preload.ts, shell.ts        the intro skips a hidden mark; a comment
  src/modules/contact/components/ContactScreen.tsx  three groups; LinkedIn
  src/common/icons/outline/LinkedIn.tsx             new
  src/modules/studio/components/AboutScreen.tsx     no founder block; the founder is row one
  src/modules/dashboard/components/AboutForm.tsx    the founder section's heading and a help line
  src/common/i18n/messages/{en,fa}.json             nav.about; contact.socials (new)
```

### 38.1 — the viewer sits in the page's frame

Measured on the live site before the change, the viewer ran to every edge at 1440 × 900: the
sidebar at x 0–357, the counter in a 64px band at y 0–64, the photograph from x 373 to 1424.
Every page has `--stage-x` gutters (137px at 1440, 182px at 1920, 8vw below 992px), a
`--head-h` band holding the logo (135px at 1440), and a `--foot-h` band (63px). The viewer now
sits in that same rectangle.

- **Site only, by construction.** Every rule is in `route.css`, which the site layout loads and
  the dashboard does not. The rules key on the library's root class `.yarl__root`, which every
  viewer has, with or without a sidebar. `.lbx--aside` is only set while a detail page registers
  a sidebar, so a viewer opened from `/about` or `/contact` would have no class of its own. That
  is why the root class was chosen over a new class through the `className` prop.
- **The top band is `--head-h`, through `--lbx-head-site`.** `--lbx-head` is set INLINE on the
  root by `lightboxStyles`, and a class rule cannot override an inline value. So it is now
  `var(--lbx-head-site, var(--sp-8))`, and `route.css` sets `--lbx-head-site: var(--head-h)` on
  `.yarl__root`. A custom property set by a class rule on the same element is read when the
  inline value is computed. The dashboard sets nothing and keeps `--sp-8`, 64px; a test pins it.
- **The photograph's box** is the container's content box, which the library measures and fits
  every slide into. Its padding is `--stage-x` inline, the band above (inline, from the slot),
  and `--lbx-foot` below. At ≥80rem with a sidebar, the inline start is `--stage-x + --lbx-side`.
- **`--lbx-foot`** is `--foot-h`, or 0 inside `.yarl__thumbnails_wrapper` where the strip takes
  the bottom band. At ≥80rem with a sidebar the strip is hidden, so the band comes back. The nav
  buttons' slot (`variants/lightbox.ts`) reads the same property, `calc(50% + head/2 − foot/2)`,
  so the buttons stay on the photograph's middle. With no `--lbx-foot` (the dashboard) the
  formula is unchanged.
- **The strip is inset by margin, not padding.** Seen at 390: it clips its scrolling track at
  its own padding box, so inline padding let the thumbnails run into the gutters. The plugin's
  column (`.yarl__thumbnails`) takes the backdrop colour, so the gutters beside the strip show
  the backdrop. The strip's block-end padding is `--foot-h`, so its thumbnails end at the
  frame's bottom (measured: 792 = 844 − 52 at 390).
- **Moved into the frame by hand**, because the library positions these from the padding box:
  - the toolbar, `inset-inline-end: --stage-x`, the full band tall;
  - `.lbx-head`, from the frame's start (or past the sidebar) to `--stage-x + --lbx-tools`;
  - the two nav buttons, three-class selectors as in prompt 19.
- **The sidebar at ≥80rem** starts at `--stage-x`. It runs from the top of the band to the
  bottom band (`inset-block: 0 var(--foot-h)`), so its hairline ends where the index's column
  rules end (open decision, as recommended).
  - The rail starts under the band.
  - The brand row reaches back over the rail's column with no inline padding, so the logo sits
    exactly on `#home`.
  - The back link starts just under the band (`.lbx-aside` top padding 0, bottom `--sp-6`).
- **`.lbx-side::before`.** The carousel's 30% spacing leaves the neighbouring slide about 250px
  from the photograph at 1440, so it reached past the sidebar into the gutter. This box, in the
  backdrop colour, covers the gutter beyond the sidebar.
- The slide sizing, zoom, keys, rail, fold, followBack and followHome are untouched. The
  dashboard's viewer is unchanged.

### 38.2 — `/contact` in three labelled groups

`ContactScreen` renders three groups in the details column, above the maps. A group with no
lines is left out, heading and all.

| Group           | Heading key                               | Lines                                  |
| --------------- | ----------------------------------------- | -------------------------------------- |
| Address         | `contact.address` (Address / نشانی)       | each address, label, text and map link |
| Phone           | `contact.telephone` (Telephone / تلفن)    | each `tel:` number, THEN the email     |
| Social networks | `contact.socials` (NEW, شبکه‌های اجتماعی) | Instagram, LinkedIn, any other social  |

- **The email is the last line of the Phone group.** The owner's list did not name it, and it
  is a direct contact like a number. A fourth "Email" group is the alternative, not taken
  without the owner.
- Each group is a `div.cgroup` (not a `<section>`: three more landmarks would be noise) holding
  an `h2.side__h` (the about aside's small label look, a port) and its `ul.clist`, which is
  `aria-labelledby` the heading. Groups are `--sp-6` apart, the same distance `.cmaps` keeps.
- Lines, icons, `.u-sr` words, `Lat`, `bdi` and `num()` are unchanged.
- **LinkedIn**: `LinkedInIcon` (24-unit, 1.5 stroke, like Instagram), recognised by
  `linkedin.com` in the URL or "linkedin" / "لینکدین" in the name. No LinkedIn social was added
  to any data; the owner adds it in the dashboard.

### 38.3 — no dots on the index

> **Prompt 39 changed the section-route half:** the dots are spread on the inner column rules
> and the lead is a bar over the current column. See "Section dots, frameless photographs and
> Vazirmatn (prompt 39)".

- `MarkStepper` hides EVERY mark when no section is open (was: the two outer ones, prompt 20).
- `route.css`: `.stage:not(.is-open) .mark { opacity: 0 }`. `Stage` settles `is-open` on the
  server from the pathname, so the server HTML has no dot before hydration. When the shell
  hands a mark back to CSS (it clears the inline value), the index hides it. The shell adds
  `is-open` in the FLIP's layout mutation, so the stepper still fades in as a column opens.
- `preload.ts`'s intro skips marks whose computed opacity is 0. A WAAPI keyframe overrides
  both the inline value and the CSS, and would otherwise pop all six in for half a second.
- Measured: no mark above 0, sampled every 250ms for 3s from load, on `/en` and `/fa` at 1440
  and 390 in both themes. Projects shows the stepper (active 1, others 0.85). Back to the index:
  all 0.
- Below ~860px `.marks` is `display: none` (`shell.css`), so phones show no stepper at all.
  That is unchanged.

### 38.4 — "About us"

`nav.about`: "About" → "About us", «درباره» → «درباره ما». The page title reads "About us —
Moslehi Fard" / «درباره ما — مصلحی فرد». `cap.about`, `design.about` and the dashboard's
`tr('About')` are unchanged.

**THE PROMPT'S ASSUMPTION WAS WRONG FOR THE FRONT-PAGE COLUMN.** Production's `index_cards`
row for `about` stores its own title ("About" / «درباره»), saved after prompt 34 prefilled the
editor. A stored title wins over the catalog, so the column keeps reading "About" until that
card changes. Asked; the owner's choice: **no code or data change. After deploying, the owner
edits `/dashboard/index-cards/about` once to "About us" / «درباره ما».**

### 38.5 — black and white, with a green logo in the dark theme

Every surface, accent and rule is zero-chroma in both themes. `--a-1` / `--a-2` are the neutral
greys at the old sage values' CIELAB lightness, so an active state reads by lightness exactly as
before. Ratios are on `--s-0` / `--s-4`, from `palette.test.ts`'s WCAG computation.

| token          | dark: 36 → 38                                                   | light: 36 → 38                                                  |
| -------------- | --------------------------------------------------------------- | --------------------------------------------------------------- |
| `--s-0…4`      | `#0d0e08 … #2c2d26` → `#0a0a0a #0f0f0f #151515 #1b1b1b #232323` | `#e7e9df … #c6cab8` → `#f7f7f7 #f0f0f0 #e8e8e8 #e0e0e0 #d6d6d6` |
| `--a-1`        | `#d0d3c0` → `#d1d1d1` (L* 83.86 → 83.84), 13.0 / 10.3           | `#262922` → `#282828` (L* 16.07 → 16.11), 13.8 / 10.1           |
| `--a-2`        | `#969b8f` → `#999999` (L* 63.27 → 63.22), 7.0 / 5.5             | `#4a4e44` → `#4c4c4c` (L* 32.53 → 32.32), 8.0 / 5.9             |
| `--a-glow`     | sage `.14` → `rgba(209,209,209,.14)`                            | ink `.14` → `rgba(40,40,40,.14)`                                |
| `--rule`       | sage `.09` → `rgba(245,245,245,.09)`, 1.2:1                     | ink `.09` → `rgba(10,10,10,.09)`, 1.2:1                         |
| `--rule-md`    | sage `.16` → `rgba(245,245,245,.16)`, 1.5:1                     | ink `.16` → `rgba(10,10,10,.16)`, 1.4:1                         |
| `--rule-hi`    | sage `.44` → `rgba(245,245,245,.36)`, 3.1 / 3.1                 | ink `.6` → `rgba(10,10,10,.46)`, 3.2 / 3.0                      |
| `--row-hover`  | unchanged (panel.css's literal)                                 | ink `.04` → `rgba(10,10,10,.03)`                                |
| `--a-on-image` | `#d0d3c0` → `#d1d1d1`                                           | (not redefined)                                                 |
| `themeColor`   | `#0d0e08` → `#0a0a0a` (site and dashboard)                      | `#e7e9df` → `#f7f7f7`                                           |

- **The light surfaces are pure neutral, not the pre-36 `#f7f7f5 … #d6d6d0`**: those carried a
  faint warm cast, and the owner asked for black and white.
- `--rule-hi` is held to 3:1. The pre-36 0.34 gives 2.9:1 (dark) and 2.3:1 (light), so the
  alphas are 0.36 and 0.46.
- The text ramps and `--danger` were out of scope and are unchanged. Their ratios on the neutral
  ramp were recomputed and rewritten beside each token. Every target still passes.
- `palette.test.ts` now pins zero chroma for the surfaces, accents and rules in both themes, and
  that nothing but `--sage` is `#d0d3c0`. The dark `--row-hover` is excluded: it is panel.css's
  own warm literal, which paints whatever the token says.
- The masthead chips (`bg-s-3`), the hovered column (`--s-2`) and every `--a-1` use simply follow
  the tokens. The ported files were not edited.

**THE LOGO.** `--sage` stays, with one use. In the dark theme the masthead's and the sidebar's
tile is a `--sage` fill drawn through `Moslehi LOGO-2.png` as a CSS mask: the tile is opaque, so
the sage shows; the "M" is transparent, so the black page shows through. It is a sage tile with
a black "M" (open decision, as recommended).

- The mask is an `::after` of the dark span, at the `-2` crop geometry (the same percentages as
  the image, `0 0 / 100% 100%`).
- The dark span's own `<img>` is now `-2` too (so one download serves the image and the mask),
  `visibility: hidden`, and only holds the box. `-3` is no longer drawn.
- In the light theme the `-2` image shows as it is: a black tile.
- `Wordmark.tsx`'s "no recolouring, no mask" line is struck through and says why.
- The built CSS keeps `mask:url(/assets/Moslehi%20LOGO-2.png)` (Turbopack leaves a
  root-relative URL alone).
- If the owner meant "no green anywhere", the mask rule in `route.css` is the one thing to drop.

### 38.6 — the founder is the first co-founder

- **The hero** (lead, Disciplines / Based in) is unchanged.
- **Deleted:** the founder block (`h2.sheet__h` profileHeading, `.about-profile` portrait, name,
  role, biography), its CSS and `PORTRAIT_SIZES`.
- **Rendered, not stored.** The Co-founders list is `[founder, ...about.cofounders]`. The founder
  uses the same field-by-field fallback as before: name `about.name`, role `about.role`,
  biography `[about.bio1, about.bio2]`, portrait the stored one or `/about/mansoureh-moslehi.jpg`
  with `about.photoAlt`. Her photo is a viewer trigger.
- Because the founder always exists, the block always renders. The empty branch remains for a
  list that is somehow empty. It is still closed by default, as pargar's is.
- **Heading outline:** with the founder `h2` gone, the page's `h2`s are the hero's two
  (Disciplines, Based in). The summaries are not headings, and none was invented.
- **Dashboard:** the Profile section is headed "Founder — shown first under Co-founders", and
  "Profile heading" says "Not shown on the page since the founder moved into Co-founders."
  (fa in `i18n/fa.ts`, authored). The column and field stay. Owed: the portrait's help still
  says "Shown beside the profile"; out of this prompt's list.

**Matched to pargar**, measured at 1440 on pargar.studio/aboutus (2026-10-18):

| pargar                                                                | here                                                                                                                |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `a.each-team` 16px, sentence case, white, 1px rule ABOVE, 8px padding | `.team__head` for BOTH accordions: `--fs-lg`, no case change, no tracking, `--t-hi`, `border-block-start`, `--sp-2` |
| image natural ratio, 139 × 208 (2:3)                                  | `.team__plate--portrait` 2:3 `cover` (co-founders only; the team stays square)                                      |
| `h3.team-title` 14.4px white, 10px under image                        | `.cofounder .team__name` `--fs-md` `--t-hi`, `--sp-2`                                                               |
| `h5.team-rank` 12.8px grey                                            | `.cofounder .team__role` `--fs-sm` `--t-lo`                                                                         |
| `.team-desc` 14.4px / 21.6px, grey                                    | `--fs-md`, line height 1.5, `--t-md`                                                                                |
| content right under the head                                          | `.cofounders` padding-top `--sp-3` (was `--sp-5`)                                                                   |

- **`.team__head` was restyled for BOTH accordions**, so they stay alike as pargar's do. The
  caret stays: it is this site's affordance.
- **The measure stays 68ch**, with `font-size` on the column so `ch` resolves at the text size.
  The owner's screenshot runs about 71 characters a line. 68ch here sets 76 at 1440 (562px),
  where the nine columns would set about 120. Persian keeps `i18n.css`'s taller leading.

### The decisions

- **Assumptions held:** the frame is the stage's (`--stage-x`, `--head-h`, `--foot-h`) at every
  width; the dots were the masthead marks; "black and white" covers surfaces, rules and accents,
  with the dark logo sage and the light logo black; the email stays in the Phone group; the
  founder moves in the rendering only; Co-founders stays closed.
- **One assumption was wrong:** `nav.about` does not feed the front-page column in production
  (38.4). Resolved by the owner: re-save the index card.
- **Open decisions, all as recommended:**
  - the sidebar stops at the bottom band;
  - the phone viewer keeps the 8vw gutter: the picture is 296px wide at 390 and 270px at 360;
  - the dark tile is sage with a black "M".
- **Also decided here:**
  - the root class `.yarl__root` rather than a new class;
  - `--lbx-foot` as one property for the padding and the nav buttons;
  - the strip inset by margin;
  - the gutter cover `.lbx-side::before`;
  - one logo file for both inks;
  - groups as `div`s, not sections;
  - `--rule-hi` alphas 0.36 / 0.46;
  - the light `--row-hover` back to 0.03.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (105 files,
  1263 tests; 1241 after prompt 37). New or changed tests:
  - `mark-stepper.test.tsx` (all hidden on `/en` and `/fa`; on a section none hidden, the active
    one "1");
  - `ContactScreen` (the three headings in order, en and fa; each list `aria-labelledby` its
    heading; the email last in Phone; empty groups left out with their headings; LinkedIn's icon
    and hidden name; a platform with no icon keeps its name; the maps after the groups);
  - `AboutScreen` (no `.about-profile` and no `h2.sheet__h`; the founder is row one with catalog
    fallbacks and the shipped portrait in a 2:3 plate; record fields replace them; the stored
    co-founders follow; the team plate stays square);
  - `palette.test.ts` (zero chroma; the sage only in `--sage`);
  - `lightbox.test.tsx` (`--lbx-head` resolves to `--sp-8` with no override and to `--head-h`
    with `route.css`'s).
- **In a browser** (headless Chromium 1243, `next dev`), against a COPY of `data/kavan.db` and a
  scratch copy of the container's uploads. `data/kavan.db`, `kavan.db`, the volume and
  `uploads/` were not written.
  - **Viewer:** `/en` and `/fa` `projects/adib-apartment`, both themes, at 1440, 1920, 1280, 1024,
    390 and 360. After next-slide and a resize, the photograph stays within `[--stage-x,
W − --stage-x] × [--head-h, H − --foot-h]`, and so do the toolbar, header and nav buttons.
    - The sidebar logo tile equals `#home`'s tile: (137, 52) at 1440, (182, 65) at 1920,
      (122, 44) at 1280, mirrored on `/fa`.
    - At 1440 `/en`: the sidebar is x 137–494 × y 0–837, the toolbar 1239–1303 × 0–135, the
      photograph 510–1288 × 243–729.
    - Phones: the strip within the gutters, ending at the bottom band.
  - **Dashboard viewer** (`/dashboard/projects/adib-apartment` preview): 64px top padding and no
    other, the header 0–1328, the toolbar 1328–1440, prev at x 0, the nav centre on the old
    formula. Unchanged by construction; NOT compared with a branch-point build.
  - **Contact** at 360, 900 and 1440 in both locales, with a LinkedIn social added to the copy,
    then with no phones and no email: the groups appear in order, the Phone group drops out, and
    there is no sideways scroll.
  - **Marks, "About us" and the palette** as above. The logo swaps in place with the theme switch.
  - **`/about`** at 390, 768 and 1440 in both locales: no founder block; Co-founders closed;
    opened, the founder first and TEST after. At 1440 the plate is 262 × 392 and the biography
    562px wide.
- **Differences from the owner's screenshot (1.png) not closed:**
  - our caret at the head's end;
  - a wider column, so a larger photograph (262px against pargar's 139);
  - the hairline above uses `--rule`, not pargar's warm brown;
  - the TEST row's placeholder is a light picture on the dark page.
- **Not verified:** Safari (mask support is unprefixed in Safari 15.4+, not seen), Firefox, a
  real phone, a screen reader; the FLIP opening filmed frame by frame (only end states were
  sampled); the live site. Nothing was deployed.

## Section dots, frameless photographs and Vazirmatn (prompt 39)

Three owner-reported changes. Every page but the index shows the masthead dots again, spread
on the column rules, with the current section marked as a bar. No photograph on the site has a
hairline or a ground around it. The Persian site's text is Vazirmatn; only the titles of works
stay Morabba. No migration, no new npm dependency.

| File                                                          | What changed                                                               |
| ------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `src/common/lib/motion/marks.ts`                              | the spread geometry; `MarkTarget.opacity`; `open`; `MARK_GAP` removed      |
| `src/common/components/layout/MarkStepper.tsx`                | applies the target's opacity; no snap on observe; hidden marks place still |
| `src/common/lib/motion/shell.ts`                              | same opacity; first observation ignored; `destroy()` commits, then cancels |
| `src/common/styles/route.css`                                 | lead and 100% mark hidden in the server HTML; FRAMELESS PHOTOGRAPHS        |
| `src/common/styles/fonts.ts`                                  | `vazirmatn`, `preload: false`, the Morabba fence                           |
| `public/fonts/Vazirmatn-Variable.woff2`, `Vazirmatn-OFL.txt`  | the face and its licence                                                   |
| `src/common/styles/i18n.css`                                  | `--f-sans` / `--f-serif` Vazirmatn; `--f-title` Morabba on work titles     |
| `src/app/[locale]/layout.tsx`, `(site)/not-found.tsx`         | the Persian `<html>` carries both variables; `detail__title--plain`        |
| `src/app/__tests__/persian-fonts.test.ts`, the two mark tests | new / rewritten                                                            |

### 39.1 — the dots, spread on every page but the index

> **Prompt 40 hid the four inner dots**: a section route shows the lead bar alone. See prompt
> 40, 40.1.

**Before** (the live site, 1440 × 900): every mark at 0 on `/en`; on a section route all six at
0.85 bunched into the centred stepper (start `(width − 18 × 4) / 2`, 18px apart, the active one
scaled 2.6), and the lead mark held at x 0, the `.marks` box's inline start, which is the logo's
edge — the dot just before the "M" on `/en/about`.

**Now**, decided in ONE place, `markTargets`, which both drivers read:

- **Index** (`open` false): every mark at rest, opacity `'0'`. Unchanged from prompt 38.
- **Section route:** marks 1–4 stay on the inner rules (20/40/60/80% of `.marks`) at CSS's
  0.85 (`opacity: ''`); mark 5, the 100% edge on the switches, is `'0'`; the lead (mark 0) moves
  to the centre of the current column, `(active + 0.5) / 5 × width`, mirrored in RTL as before
  (`isRTL ? 4 − activeIndex : activeIndex`), and is a bar at `'1'`.
- **A section route NAV does not list** (an unknown segment's 404): the inner dots and no bar.
  That is `markTargets`' new fifth argument, `open`, which `MarkStepper` passes from the
  pathname (`section !== null`); it defaults to `activeIndex != null`, so the shell's call is
  unchanged.
- `MarkTarget` gained `opacity: '0' | '1' | ''` (`MarkOpacity`), and both `MarkStepper.place()`
  and the shell's `moveMarks` write it — neither guesses any more.
- **`MARK_GAP` is removed** (nothing compresses; only the barrel re-exported it).
  `MARK_ACTIVE_SCALE` is kept and is now the lead bar's scale.

**Open decision, the lead bar:** on the column's CENTRE (as recommended — the dots already
mark the rules), scale **8**, so a 24px bar beside 3px dots: the "4px to 28px" the legacy
reference grew it by (`shell.css`'s `.mark--lead` comment). Was 2.6 on a dot, 7.8px, which read
as a slightly wider dot.

**What the change exposed, and the three fixes for it** (traced per animation frame in
Chromium, index → About → index):

1. **A one-frame flash of the bar on the logo at route commit.** The shell's `destroy()`, since
   prompt 13, cancels its `fill: 'forwards'` mark animations, which drops every mark to rest for a
   frame before `MarkStepper` re-places it. Harmless while the lead never moved; a full-strength
   bar on the logo now. `destroy()` calls `commitStyles()` on each before cancelling (in
   try/catch: it throws when `.marks` is not rendered, below 860px), and `MarkStepper` reads that
   inline transform as its from-keyframe and clears it. Measured after: the lead holds 70% (About,
   `/en`) through the commit, and no inline transform is left on any mark after a round trip.
2. **The bar snapping to the logo on the way back.** Both drivers' `ResizeObserver`s fire once on
   `observe()`, and both re-placed instantly then, cutting off the 900ms glide `MarkStepper` had
   just started. The shell ignores its first observation (`markW === 0`); `MarkStepper` ignores an
   observation at the width it just placed at. Measured after: the bar glides 70% → 0% while it
   fades, gone by ~430ms.
3. **Server HTML of a section route showed the 100% mark and the lead dot on the logo at 0.85**
   until hydration (deep link, ~300ms). `route.css` now hides `.stage.is-open .mark:last-child`
   and `.stage.is-open .mark--lead`; the drivers' inline `'1'` outranks it. And a mark that is
   HIDDEN when `place()` runs is placed instantly rather than animated, so the lead does not fly
   out of the logo on a deep link. Measured after: the 100% mark is 0 in every sample from load,
   and the lead appears at its column. The intro (`preload.ts`) still skips marks resting at 0.

**Measured after** (production build on scratch copies of the data, Chromium 1243), `/en` and
`/fa`, light and dark, 1440 × 900 and 1920 × 1080: the index at 0 for every mark, sampled every
250ms for 3s; on `/about`, `/projects`, `/contact`, `/design`, `/media` and
`/projects/partovision-clinic-kelardasht` the inner four at 0.85 on exactly 20/40/60/80% of
`.marks` (137–1303 at 1440, 182–1738 at 1920), the 100% mark at 0, and the 24px lead at the
column centre — `/en`: Projects 10%, Design 30%, Media 50%, About 70%, Contact 90%; `/fa` the
mirror (Projects 90%, About 30%). Two wordmark round trips per locale leave every mark at inline
`'0'`, no inline transform, and `#stage` without `is-open`. At 390 `.marks` is `display: none`
on every page (unchanged, `shell.css`). If the owner meant all six dots, the 0% and 100% opacity
lines in `markTargets` are the change.

### 39.2 — photographs have no frame

**Before** (live, 390 × 844, `/en/projects/partovision-clinic-kelardasht`): `figure.detail__plate`
327.6 × 184.3 with a 1px `rgba(10,10,10,0.09)` border on `rgb(240,240,240)`, and the image inside
it 325.6 × 182.3. The same pair on every card frame, gallery figure, team and co-founder plate.

**Now** the ported frames lose both in a `route.css` block ("FRAMELESS PHOTOGRAPHS"), because
`panel.css` is a port: `.card__frame`, `.detail__plate`, `.person__plate`, `.folk__plate`,
`.band` (`background: none; border: 0`) and `.relate` (`border: 0`, its hairline framed the
related-project thumbnail on three sides). `route.css`'s own frames lost them in place:
`.gband__f`, `.team__plate` (and so the co-founder's `--portrait`), `.lbx-grid__cell` (ground
only; it had no border). With no border there is no 1px inset, so the photograph's box is the
frame's box.

- **Kept, out of scope:** `.cmap` / `.cmaps__frame` (an iframe), `.pdfv__frame`, the "See more
  photos" button, the viewer's backdrop, and the dashboard.
- **Hover and focus feedback** never used the ground: the card's `filter` (0.88 → 1.02
  brightness) and the image's `scale(1.04 → 1)` still run (measured on `/en/projects` and
  `/en/design`); the viewer grid cell still lifts 0.55 → 1 and the current one keeps its 1px
  accent outline; Tab still lands on a lightbox trigger with its 1px outline. `.relate`'s hover
  was a border colour; its photograph's `filter` is now the only feedback.
- **UNMEASURED FRAMES** — the ones that can still pillarbox, now onto the page ground, never
  cropped: `.card__frame` (the size-unknown branch: 4:3, `fill`, `contain`), `.detail__plate`
  with no `--ar` (4:3 in a row, 3:2 alone, `contain`), and `.gband__f` without `--natural` (4:3,
  `contain`). The cropping frames (`.card__frame--crop`, `--square`, `.team__plate`,
  `.person__plate`, `.relate__f`, `.lbx-grid__cell`) crop on purpose and are unchanged.
  **Prompt 40 removed the first three**: an unmeasured photograph is a `--natural` frame at a
  nominal size and takes its own shape as it loads (40.3), and production stops caching the
  "unknown" a Docker build produces (40.2).

**Measured after,** at 390 × 844 (mobile, DPR 2) and 1440 × 900, on both partovision pages,
`adib-apartment`, `/en/projects`, `/en/design`, `/en/design/test-test`, `/en/media/aaa` and
`/en/about` with both accordions open: no ancestor within three levels of any content `<img>`
has a border or a non-transparent background; every photograph's layout box equals its frame's
(the cards' bounding rects are 4% larger only because of the resting `scale(1.04)`, clipped by
the frame). partovision's first plate is 327.6 × 184.3 and so is its image.

### 39.3 — Vazirmatn for Persian text, Morabba for the titles of works

- **The file:** `public/fonts/Vazirmatn-Variable.woff2`, the release's
  `fonts/webfonts/Vazirmatn[wght].woff2` renamed, from **v33.003** of
  github.com/rastikerdar/vazirmatn (the latest release on 2026-10-21), 111,152 bytes, sha256
  `4e3fa217d38fdafc1fea4414ceb58ca5e662cf0ab5fa735a8c8c20e8b42cad92`. One `wght` axis, 100–900.
  OFL-1.1, its licence beside it as `Vazirmatn-OFL.txt`. `next/font/local`, not
  `next/font/google`: the Docker build needs no network.
- **`fonts.ts` `vazirmatn`:** `display: 'swap'`, `adjustFontFallback: false` and the SAME
  `unicode-range` fence as Morabba — read with `fonttools`, Vazirmatn has a full Latin alphabet,
  so without the fence a Latin run on `/fa` would never reach Futura.
- **`preload: false`, NOT the `true` the prompt asked for.** Built with `true` first and
  measured: `/en` answered with a `Link: rel=preload` header naming `Vazirmatn_Variable…woff2`
  beside Futura's, because the preload is emitted by the root layout both locales share — the
  same finding prompt 8 recorded for Vazirmatn through `next/font/google`. The goal (and its
  verification) is that an English page fetches no Persian file, so the goal won. Cost: on `/fa`
  the request starts when the stylesheet resolves a glyph to the family, a slightly later swap.
- **`[locale]/layout.tsx`:** the Persian `<html>` carries `futura.variable`, `is-fa`,
  `vazirmatn.variable` and `morabba.variable`; English carries `futura.variable` only.
- **`i18n.css`:** `html.is-fa` `--f-sans` / `--f-serif` are `var(--f-vazirmatn, "Vazirmatn")`,
  `"Vazirmatn"`, `var(--f-futura, …)`, then the old system fallbacks. New `--f-title` holds the
  former Morabba stack, applied by `html.is-fa .card__title`,
  `.detail__title:not(.detail__title--plain)` and `.lbx-aside__title` — the titles of works on
  their cards, their detail pages and in the viewer's sidebar. The index column titles, page
  titles, the wordmark and all text are Vazirmatn.
- **Open decision, the 404 title:** a modifier class, `detail__title--plain`, on
  `not-found.tsx`'s `<h1>`, excluded by name — findable from either file, and the next borrowed
  `.detail__title` that is not a work title can take it too.
- **Open decision, the size nudge:** none. The Persian type scale and line heights are
  untouched; nothing clipped or overflowed in the screenshots at 390 and 1024. Weights used on
  the site are 400 and 700 (`.spec__k`), inside 100–900, and the fact labels now render a REAL
  Vazirmatn bold.
- **The dashboard is untouched** (its Persian block and its layout still load Morabba).

**Measured after** (production build, Chromium, `CSS.getPlatformFontsForNode`): `/fa` loads
`futura` and `vazirmatn` (no Morabba: no work title on the index); `/fa/projects`,
`/fa/design` and the project page load all three. A card title and the detail `<h1>` compute
`morabba` first and render in Morabba (+ Futura for a Latin character); fact keys and values,
the back link, the about lead, the accordion summary and the contact group headings compute
`vazirmatn` and render in Vazirmatn; the viewer sidebar's title (1440, `/fa/projects/adib-apartment`)
is `morabba`; the `/fa` 404 title is `vazirmatn`. A Latin email on `/fa/contact` renders 23
glyphs in Futura. In FRESH contexts `/en`, `/en/projects`, the partovision page, `/en/about`,
`/en/contact` and `/en/design`, at 1024 and 1440, request exactly one font file, Futura
(`/en/contact` also shows Roboto requests from inside the Google Maps iframes — not ours). The
live data holds no Persian description paragraphs on projects (prompt 24 moved them into fact
rows), so `.prose` was checked on `/fa/design/test-test` and `/fa/media/aaa`: Vazirmatn.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (106 files,
  1272 tests; 1263 after prompt 38). New or rewritten: `marks.test.ts` (index all hidden, inner
  four at rest, 100% hidden, the lead at the column centre with LTR and RTL for the first and last
  section, one mark grown, a section with no column), `mark-stepper.test.tsx` (section routes:
  lead `'1'`, 1–4 `''`, 5 `'0'`; an unlisted section; the index still all `'0'`), and
  `persian-fonts.test.ts`, which reads the sources as text because the root layout cannot be
  rendered in Vitest (it returns `<html>` and imports `next/font`).
- **In a browser:** everything above was measured with `next start` against a scratch copy of
  `data/kavan.db` and a `docker cp` of the container's uploads (`data/kavan.db`, `kavan.db` and
  `uploads/` were not touched), not `next dev`; the "before" numbers and screenshot are from the
  live site.
- **Not verified:** Safari, Firefox, a real phone, a screen reader; the deep-link intro filmed
  frame by frame (sampled every 100ms); `prefers-reduced-motion` (the transitions still use
  `animate` and `--d-sm`, unchanged); the live site after deploy — nothing was deployed.

## No section dots, measured sizes after a build, and full-width photographs on phones (prompt 40)

Three owner-reported problems on the live site (prompt 39, deployed 2026-10-21): the four inner
masthead dots still showed on every section page; every detail photograph sat in the
fixed-box fallback; and on a phone the photographs were cropped, two-up or narrower than the
column. Four commits (dots, cache life, unknown-size rendering, phone rules) and this record.

| File                                                                           | What changed                                                        |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| `src/common/lib/motion/marks.ts`                                               | marks 1 to count − 2 get opacity `'0'` on a section route           |
| `src/common/styles/route.css`                                                  | `.stage.is-open .mark:not(.mark--lead)`; the crops; the phone rules |
| `src/common/services/image-sizes.ts`                                           | `allSized`, `UNSIZED_CACHE_LIFE`                                    |
| `src/common/services/{project,design-work,media,team-member,about}-service.ts` | `cacheLife` chosen after sizing                                     |
| `src/common/constants/uploads.ts`                                              | `UNKNOWN_IMAGE_SIZE` (1600 × 1200)                                  |
| `src/common/components/collection/{CardPlate,DetailPlates,GalleryBand}.tsx`    | no `fill`; unmeasured frames `--natural`; `sizes` re-derived        |
| `src/modules/studio/components/AboutScreen.tsx`                                | team and co-founder photographs sized, not `fill`                   |
| tests: `marks`, `mark-stepper`, `cache-life` (new), `plates`, `AboutScreen`    | the new contracts                                                   |

### 40.1 — no dots on any page, only the bar

**Before** (live, 1440, deep-linked `/en/about`): computed mark opacities
`[1, 0.85, 0.85, 0.85, 0.85, 0]` — the lead bar, four inner dots, the hidden 100% mark.

- `markTargets` gives marks 1 to count − 2 opacity `'0'` on a section route. Their `x` and `s`
  are still the resting ones, so bringing the dots back is that one value (and the CSS rule
  below). The lead keeps `'1'` at the column's centre with prompt 39's scale (8) and motion; the
  100% mark keeps `'0'`; the index keeps every mark at `'0'`; an unlisted section route shows
  nothing.
- `route.css`: `.stage.is-open .mark:not(.mark--lead) { opacity: 0 }` replaces the prompt-39
  `:last-child` rule, for the server's HTML and for the moment `shell.ts`'s `destroy()` clears
  the inline value. `.stage.is-open .mark--lead { opacity: 0 }` is kept: in the server's HTML
  the lead rests on the logo's edge until `MarkStepper` moves it, and the drivers' inline `1`
  outranks the rule. `preload.ts`'s intro already skips marks whose computed opacity is 0.
- **Measured after** (production build, Chromium 1243): `/en` and `/fa` `about`, `projects`
  and `projects/adib-apartment`, light and dark, 1440 × 900 and 1920 × 1080 — all 24 read
  `[1, 0, 0, 0, 0, 0]`, the bar 24px wide at exactly the column's centre (`/en` About 70.0%,
  Projects 10.0%; `/fa` About 30.0%, Projects 90.0%). Index → About → index → Projects → index
  by clicks, sampled every 100 ms (100 samples per locale): no mark but the lead ever above 0;
  the bar glides (`/en` 0 → 0.683 → 0.700, back 0.425 → 0.006 → 0); the index ends all 0.
  The masthead layout does not move. Screenshots against prompt 39 differ in exactly the four
  3 × 3 dots (36 px) on every section page.

> **2026-10-21 (branch `fix-no-masthead-bar`): the lead bar is hidden too.** The owner still saw
> the bar gliding between columns on every section change and asked for it gone. `markTargets`
> writes `'0'` for the lead as well (its `x` and `s` are kept), and `route.css` hides every
> `.stage.is-open .mark`. The marks stay in the DOM, absolutely positioned, so nothing moves.
> Measured on a production build: `/en` and `/fa`, dark and light, index → projects → about →
> contact by clicks plus a deep link, every mark sampled every 80 ms — the maximum opacity is 0.

### 40.2 — an unknown size is no longer cached for good

**The cause.** The Docker build stage prerenders with `UPLOAD_DIR=/data/uploads`, which holds no
files at build time (uploads are runtime data on the volume). So every `readStoredImageSize`
answered `null`, and the `'use cache'` + `cacheLife('max')` reads kept that `null` until a
dashboard save purged the tag. Live, `/en/projects/adib-apartment` served
`<figure class="detail__plate">` and `<figure class="gband__f">` with no `--ar` and no
`--natural`: every detail photograph in the 3:2 / 4:3 fallback box, a 328 × 218 box at 390
whatever the photograph's shape.

**The fix.** Each sized read calls `cacheLife` AFTER sizing: `'max'` when `allSized(...)` (every
picture it asked about has a size, or it has none), `UNSIZED_CACHE_LIFE` when any does not. One
call runs per invocation, as `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cacheLife.md`
requires ("ensure only one call executes per function invocation … See conditional cache
lifetimes"). Applied to `listProjects`, `getProject`, `listDesignWorks`, `getDesignWork`,
`listMedia`, `getMediaEntry`, `getTeamMembers` and `getAbout`. A list judges its covers, a detail
read its cover and gallery. A record with no pictures, a missing slug and a missing about row
keep `'max'`; every tag is unchanged. `'use cache'` stays and no page became dynamic. The
Dockerfile is unchanged and no upload is copied into the build.

- **Two literal calls, not a computed profile:** the generated `cacheLife` types
  (`.next/types/cache-life.d.ts`) are one overload per profile name, so a union of two names
  matches none of them and fails `tsc`.
- **Open decision — the short life is the preset `minutes`** (revalidate 60 s, expire 1 h,
  client stale 5 min), as recommended. Its expire is over five minutes, so the page is still
  prerendered (the docs' "Prerendering behavior"). Cost: one 128KB header read per picture per
  minute, only while a file is missing. A record whose file is genuinely gone from the volume
  stays on `minutes` until the file or the record changes.
- **Measured, the production path** (built with an EMPTY scratch `UPLOAD_DIR` and a scratch
  copy of `data/kavan.db`, then `next start` with a `docker cp` of the container's uploads):
  the build's route table shows `1m / 1h` for the photographed detail pages
  (`/en/projects/sarv-residence`, `/en/design/aaa`, `/en/about`) and `1d / 1w` for
  `/en/media/aaa`, which has no pictures (`1d` is the footer's year, prompt 36). Prerendered
  03:57:26; requests at 03:57:49 … 03:58:19 served `detail__plate--natural` (the unknown-size
  render, 40.3); the request at 03:58:29 found it stale; 03:58:39 served
  `<figure class="detail__plate" style="--ar:6400 / 4000">` with sized gallery images. The same
  on `partovision-clinic-kelardasht` (`--ar:2488 / 1400`). So the first request a minute after
  a deploy starts the measuring render, and the next one gets it.
- Tests: `common/services/__tests__/cache-life.test.ts` mocks `next/cache`'s `cacheLife` and
  pins one call per invocation: `getProject` `'max'` when all measured, `'minutes'` with one
  gallery file unread, `'max'` with no pictures and for a missing slug; `listProjects` judges
  covers only; `getTeamMembers` both ways.

### 40.3 — an unknown size is not a fixed box

Before: with no size, `CardPlate` (split) drew a fixed 4:3 `fill` + `contain`, the tile a 1:1
`fill` + `cover`, `DetailPlates` a 4:3 / 3:2 `fill` + `contain`, `GalleryBand` a 4:3 `fill` +
`contain`, and `AboutScreen` `fill` + `cover`.

- **`fill` is gone from all five.** It writes `position: absolute; height: 100%` INLINE, which
  no stylesheet can undo, so no frame using it can ever follow its photograph. Every image now
  carries a `width` / `height`: the measured one, the placeholder's, the founder's shipped
  portrait's (`PORTRAIT_SIZE`, 1537 × 1023), or `UNKNOWN_IMAGE_SIZE`.
- **Open decision — the nominal size is 1600 × 1200**, as recommended (the old fallback's 4:3).
  With `width: 100%; height: auto` the browser maps the attributes to `aspect-ratio: auto
1600 / 1200`: the box is 4:3 only until the file loads, then the photograph's own ratio. No
  client JavaScript.
- An unmeasured card is `--natural`; an unmeasured plate is `detail__plate--natural` (no `--ar`,
  `aspect-ratio: auto`, the trigger back in flow, the image `height: auto` — it keeps the 4:3
  share of a row's width, so an unmeasured row is no longer one height; nothing is
  pillarboxed); every band figure is `--natural`.
- The crops `fill` used to draw at 768px and up are drawn in `route.css` instead: an absolute,
  `inset: 0`, `100%` × `100%`, `cover` image over `.card__frame--crop` (4:3),
  `.card__frame--square` (1:1) and `.team__plate` (1:1, 2:3 for `--portrait`).
- **Measured** on `next dev` with an EMPTY `UPLOAD_DIR` (every size unknown: the HTML has
  `detail__plate--natural` and no `--ar`), at 390 × 844, with the browser handed the real files
  by request interception (the server has none to serve): `adib-apartment`, 11 photographs per
  locale, each `1600x1200` in the HTML, each 327.6px wide in a 328px column at its natural 1.6
  after load; `sarv-residence`, a 0.8 portrait cover, ends at 0.8. 22 files served per run.

### 40.4 — on a phone every photograph is full width at its own shape

Below 768px (the width `.grid` already goes one column at), each rule beside its frame's rules:

| Frame                     | Before (390, live)                         | After, below 768px                              |
| ------------------------- | ------------------------------------------ | ----------------------------------------------- |
| `/projects` card          | half-width beside the text; portrait 4:3   | one column, picture ABOVE the text, whole       |
| `/design`, `/media` tiles | two a row below 992; 328 × 328 around 1.60 | one a row, the square released, title under it  |
| detail plates             | one portrait capped at 80vh                | the cap lifted: every plate the column's width  |
| gallery band              | two columns from 705px                     | one column to 767px                             |
| `/about` team             | 2-up (3-up from 576) 1:1, 158 × 158        | one column, the square released                 |
| co-founders               | 2:3 cover crop                             | the photograph whole above the name and the bio |

- **Open decision — the projects card's frame goes ABOVE the body** (as recommended, the way
  pargar's stacked cards read), by `order: -1` on the frame: the body stays first in the markup
  and the reading order. `--sp-3` between them; `contain-intrinsic-size: auto 23rem`.
- **The resting `scale(1.04)` hover is dropped below 768px** (`transform: none`). It is the
  "before" half of a hover a touch screen never performs, so on a phone it would crop 2% off
  every edge for good. From 768px it is unchanged. The focus-visible outline on every trigger
  is untouched.
- **The `sizes` strings were re-derived, not kept**, because the geometry they are derived
  from changed: `CARD_IMAGE_SIZES` `(max-width: 767px) 84vw` (was 42vw), `TILE_IMAGE_SIZES` 84vw
  to 767px (was to 575px), `BAND_IMAGE_SIZES` 84vw to 767px (was 705px), `soloSizes` gains a
  leading `(max-width: 767px) 84vw`, `TEAM_SIZES` `(max-width: 767px) 92vw` (was 46vw / 30vw).
  Each header's arithmetic says so. Everything from 768px is the same string as before.
- **A placeholder** (a record or member with no photograph) shows at its own 8:5 on a phone,
  like a photograph; from 768px it is cropped by the frame as before.
- **The "Test" team member's file has its black bars baked in** (`2026/09/8333eb…e0.png`,
  2940 × 1912, a letterboxed film still). Shown whole, the bars show. That is the file, not a
  background; it is fixed by uploading a cropped photograph in the dashboard. Nothing is trimmed
  in code.
- **Measured after** (production build, 390 × 844 and 767 × 1024, `isMobile`, DPR 2, `/en` and
  `/fa`: `/projects`, `/design`, `/media`, `projects/adib-apartment`,
  `projects/partovision-clinic-kelardasht`, `design/test-test`, `media/aaa`, `/about` with both
  accordions open): 296 content photographs, every one's box width equal to its column's
  content width (±1px) and its box ratio equal to its natural ratio (±0.01), so `object-fit`
  leaves no bars; no ancestor within three levels has a background, border or padding — except
  `.grid`'s ported `padding-bottom` (space under the whole list, three levels up from a card
  photograph, not around it), which is left as it is. Single plates narrower than the column at
  767 × 1024: before, five projects (`park-residence` 546/644, `mehrabaniha-hosseinieh` 509/644,
  `eyvan-residence` 542/644, `niayesh-residence` 540/644, `aria-residence` 614/644); after, none
  of 32.
- **768px and up is unchanged**, measured against a prompt-39 build (87e9938) at 1440 × 900 on
  the same 16 pages: every photograph's frame rectangle, image box, `object-fit` and transform
  identical (one gallery figure on partovision moved 1px in one run and the other way in the
  next — sub-pixel column balancing). Screenshot pixel differences: the four dots (40.1), the
  accordion and rail carets caught mid-rotation by the scripted open, a 1px resampling column
  inside the founder's photograph, and pdf.js re-rasterizing the PDF on `design/test-test`.
- Screenshots of `/en/projects`, `/en/design`, `adib-apartment`'s gallery and `/en/about`'s team
  at 390 were looked at: picture above text, one tile a row, the band whole, the team whole.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (107 files,
  1283 tests; 1272 after prompt 39).
- Everything above ran on scratch copies of `data/kavan.db` and the container's uploads;
  `data/kavan.db`, `kavan.db`, the volume, `uploads/` and the running `kavan_studio` were not
  touched, and nothing was deployed.
- **The environment, recorded:** while this prompt ran, an outside process deleted this repo's
  `node_modules` (three times: at 04:07:57, before 04:19 and again before the final gate), its
  `.next` (at 04:23) and `/root/node_modules`. Other Claude sessions were running on the
  machine. `node_modules` was restored with `npm ci` from the committed lockfile each time (no
  version changed); npm 11 left six packages' install scripts unapproved (esbuild ×3,
  `@parcel/watcher`, `@swc/core`, `unrs-resolver`) and the gate passes without them. One
  verification server lost its `.next` mid-run, so those numbers were thrown away and
  re-measured from a build in a scratch worktree.
- **Not verified:** a real phone (Chromium's `isMobile` emulation only), Safari, Firefox, a
  screen reader; the live site after deploy; the first-minute behaviour on the real container
  (the production path was reproduced locally, not on `kavan_studio`).

## The front page on the photograph (prompt 41)

The owner's mock of the front page (`design/home/landing-idea.jpg`, 1280 × 720) puts the five
columns on an evening photograph of the house over the pool, with white chrome, 01–05 over the
titles and a display serif. This prompt does that, in BOTH themes, on `/en` and `/fa`, with two
differences the owner chose: the five centred columns stay as they are (the mock sets the titles
in one row), and a hovered column will show its own slice of the photograph (prompt 42) instead
of the mock's separate picture panel. Every section route is unchanged. No migration, no npm
dependency (the serif is a file; `sharp` was already installed).

| File                                                           | What                                                            |
| -------------------------------------------------------------- | --------------------------------------------------------------- |
| `public/home/landing.jpg`                                      | the photograph, the owner's file byte for byte (1364 × 768)     |
| `design/home/landing-idea.jpg`                                 | the owner's mock, the visual-compare reference                  |
| `design/home/landing-cover-1280x720.png`                       | `landing.jpg` cover-fitted by sharp: the background job's ref   |
| `src/common/components/layout/HomeBackdrop.tsx`                | the backdrop, a Server Component, rendered by the index page    |
| `src/common/styles/home.css`                                   | every index-only rule, keyed on `.stage:not(.is-open)`          |
| `src/app/globals.css`                                          | the `--photo-*` tokens, `--f-display`, `--z-backdrop`           |
| `ColumnShell.tsx`, `LanguageSwitch.tsx`, `Masthead.tsx`        | the numeral, the "EN / FA" pair, the switches' wrapper          |
| `src/common/styles/fonts.ts`, `public/fonts/Marcellus-*`       | the display serif and its OFL licence                           |
| `scripts/home-cards-geometry.mjs`, `cut-home-cards.mjs`        | `npm run home:cards`: the five crops for prompt 42              |
| `public/home/card-1…5.jpg`, `src/common/styles/home-cards.css` | its output (generated; do not edit)                             |
| `visual-compare.jobs.json`, `.claude/visual-compare.json`      | the comparison against the mock (`.visual-compare/` is ignored) |

`home.css` is imported after `route.css` and before `i18n.css`; `home-cards.css` after it.
`shell.css` was not edited.

### 41.1 — the backdrop

- `HomeBackdrop` is rendered by `(site)/page.tsx` as a SIBLING of `ColumnShell`, never inside a
  `.col`: `.col` is `container-type: size`, which would make the column the containing block of
  a fixed descendant. `.home-backdrop` is `position: fixed; inset: 0` at `--z-backdrop` (−1, new),
  inside `.stage`'s own stacking context (`.stage` is fixed), so it is above the page's ground
  and below the column art. Measured: its box equals the viewport at 1280 × 720, 1440 × 900,
  1920 × 1080 and 390 × 844, and the index has no scrollbar (`scrollWidth`/`scrollHeight` equal
  the viewport at all four).
- `next/image` with `fill`, `object-fit: cover`, centred, `alt=""`, `preload` (Next 16's
  replacement for `priority`; the response carries `Link: </home/landing.jpg>; rel=preload`),
  and **`unoptimized`**, so the browser shows the original pixels: prompt 42 lays crops of the
  same file over it, which only line up with the file itself, not an optimizer re-encode.
- It fades out under `.stage.is-open` over `--d-md` (0.56s; 1ms under reduced motion, measured),
  so the column transition runs on the page ground as before. The section routes do not render
  it at all; after a column is opened it is `opacity: 0` and hidden with the index by Activity.
- **The index looks the same in both themes**: the photograph covers the theme's ground and the
  chrome's tokens are re-pointed (41.2). The one difference is the theme button's icon, which
  still names the theme a press goes TO (a sun on the dark theme, a moon on the light one). It
  was kept that way on purpose: an icon that ignored the theme would mislabel the action.
- `landing.jpg` is 1364 × 768, so it is upscaled (soft) on wide and 2x screens; accepted for now.
  A larger export can replace it, followed by `npm run home:cards`.

### 41.2 — the chrome on the photograph

Every rule is scoped to `.stage:not(.is-open)`, which `Stage` settles on the server, so the
server HTML is right and section routes never match; the shell adds `is-open` in the FLIP and
every rule stands down at that moment.

- **Tokens, sampled from the mock with sharp** (the brightest pixel of each stroke, the least
  blended into the photograph; the hairline as the white alpha that turns the photograph under
  it into the line's colour). The same in both themes; not redefined in the light block:

  | Token          | Value                   | Sampled from                                                 |
  | -------------- | ----------------------- | ------------------------------------------------------------ |
  | `--photo-t-hi` | `#f9f8f6`               | "CONTACT" over the sky (max of the stroke)                   |
  | `--photo-t-md` | `#c3c3c1`               | the "05" numeral; TEHRAN `#c7bfbc`, clock `#c2c2c2`          |
  | `--photo-rule` | `rgba(255,255,255,0.3)` | the title row's line (α 0.31–0.34), the footer's (0.27–0.29) |
  | `--photo-tile` | `#ede4d5`               | mean of the logo tile's 819 cream pixels                     |

  Inside the scope `--t-hi`, `--t-md`, `--t-lo`, `--t-xlo`, `--a-1` and `--rule` (and their
  `--color-*` twins, which Tailwind utilities read) point at them, so the wordmark, titles,
  footer, switches, column rules and every focus ring are light on the photograph — the light
  theme's `--a-1` is a dark ink that would vanish there.

- **The raised hover is retired** (`route.css`, struck through): `--s-2` behind a hovered column
  would be a grey slab over the photograph. Measured: a hovered column's background is
  transparent. Prompt 42 adds the hover back.
- **Logo tile**: the dark theme's masked tile (prompt 38) in `--photo-tile` instead of `--sage`,
  shown in the light theme too on the index. Section routes keep the black / sage tiles.
- **Switches**: no chip (border, fill) on the index, white glyphs, the sun 22px
  (`--photo-icon`), `--photo-switch-gap` before the language link. `LanguageSwitch` renders
  BOTH its single code and an "EN / FA" pair (`dir="ltr"`, the current code marked
  `data-current` and dimmed to `--photo-t-md`); `home.css` shows the pair on the index only. It
  is the same single link, same `href`, `hrefLang`, `lang` and accessible name. **Sampled, not
  followed:** in the mock "EN" (presumably the current locale) is slightly BRIGHTER than "FA"
  (stroke `#c9d4e0` against `#b8c3cf`); the prompt asked for the current code dimmed, which is
  what was built. The viewer rail's copy is outside `.stage` and keeps its single code.
- **`.masthead__switches`** (new) wraps the two switches and carries the `ms-auto` the theme
  switch had, so the index can space them and visual-compare can measure them as one box.
- **Footer**: a `--photo-rule` hairline between the city and the clock (a pseudo-element on the
  set's first child; no markup), `--photo-foot-gap` before the clock. The copyright stays the
  current year (the mock's 2024 is out of date).
- **English type fitted to the mock** (each size is the one whose cap height equals the mock's
  glyphs at 1280, from canvas metrics against the extents sharp read from the mock; carried in
  `vw` between rem bounds): the name `--photo-fs-name` 16.9px / 0.348em, the titles
  `--photo-fs-title` 15.5px / 0.081em, the numerals `--photo-fs-num` 8.5px / 0.326em, the footer
  `--photo-fs-foot` 8.3px / 0.18em (the copyright 0.02em). `/fa` keeps its sizes: Persian digits
  at 8.5px are unreadable and the Persian faces carry different metrics.
- **Contrast, measured** against the photograph DIRECTLY behind each glyph's strokes (the pixels
  where the render with text differs from the render with the text transparent), as mean / the
  brightest 5%, at 1280 · 1440 · 1920 on `/en`. Without a halo, "ABOUT US" was 4.1/2.5 ·
  4.7/3.6 · 4.1/2.5 and "CONTACT" 3.9/3.6 · 4.0/3.5 · 4.0/3.6 (over the sunset); the dimmed "EN"
  4.4/4.3. **Decision: a text-shadow was needed**, `--photo-text-shadow`, two layers: a 0.6em
  blur of black at 0.6 and a 2px blur of black at 0.75 — a halo, no box, no scrim — inherited
  by the masthead, the columns and the footer.
  After: "ABOUT US" 7.8/4.7 · 9.1/6.8 · 8.7/5.6, "CONTACT" 7.6/5.5 · 7.6/5.8 · 8.5/6.2, "EN"
  6.6/5.9 · 6.5/5.7 · 7.0/6.3, the footer ≥ 7.2, the name ≥ 16.7, titles 1–3 ≥ 8.1. `/fa`: every
  title ≥ 5.4 at the brightest 5%. **Still under 4.5: the numerals 04 and 05** (3.4/2.9 ·
  4.4/3.7 · 4.1/3.4 and 3.6/3.1 · 4.5/4.0 · 4.1/3.3 on `/en`; `/fa`'s ۰۵ down to 2.4). They are
  `aria-hidden` decoration (WCAG's "pure decoration" exemption) in the mock's grey; brightening
  them to `--photo-t-hi` would clear 4.5 (×1.68) if the owner prefers.
- The cursor's ring and dot are unchanged (white, `mix-blend-mode: difference`); they read on
  the photograph in both themes.

### 41.3 — the numerals (a bounded reversal of 20.1)

`ColumnShell` renders `<span class="col__num" aria-hidden="true">` inside each `<h2
class="col__title">`, before the link, `num()`-shaped (`01`–`05`, `۰۱`–`۰۵`). A new class, not
`.col__idx` (whose `shell.css` rule still centres it at the column's top). Absolutely positioned
above the title's inline-start edge, out of the title's flow, so the FLIP's glyph boxes are
where they were; `opacity: 0` under `.stage.is-open`. The link's accessible name is still the
title alone (tested). Prompt 20 removed the numeral at the owner's request; the owner's mock asks
for it now. `--photo-num-gap` is NEGATIVE (−1px): the title's box already holds its half-leading
above the caps, and the mock puts 10px between the digits and the caps.

### 41.4 — the serif

- **Marcellus**, chosen by measurement over Cinzel and Cormorant Garamond. Each candidate was
  set at the size and tracking that put its caps on the mock's, and scored with visual-compare
  against crops of the mock aligned on the glyphs (pixel match; the gate is 97%):

  | Job                                     | Marcellus | Cinzel | Cormorant Garamond |
  | --------------------------------------- | --------- | ------ | ------------------ |
  | the brand name alone                    | **77.4%** | 74.5%  | 77.2%              |
  | "PROJECTS" alone                        | **76.4%** | 74.5%  | 74.5%              |
  | "PROJECTS" with its numeral (padded 24) | **88.7%** | 88.1%  | 87.0%              |
  | the wordmark (tile + name)              | 75.5%     | 75.5%  | 75.6%              |

  None passes: text rendered by the mock's design tool over another patch of the photograph
  never matches a browser's bit for bit (41.6). Marcellus led on every glyph job.

- `public/fonts/Marcellus-Regular.woff2` is `marcellus-latin-400-normal.woff2` from
  `@fontsource/marcellus` 5.3.0 (`npm pack`, unpacked, not installed), renamed; sha256
  `8a539799…19c3`; the OFL licence beside it as `Marcellus-OFL.txt`. `next/font/local`,
  `display: swap`, **`preload: false`** (the photograph is the LCP, and a preload from the
  shared layout would fetch it on every page), fenced to the Latin range. `--f-marcellus` is on
  the ENGLISH `<html>` only. Measured on a production build: `/en` requests Futura (19KB) and
  Marcellus (14KB); `/en/projects` and `/en/about` Futura alone; `/fa` Futura and Vazirmatn, no
  serif.
- It applies under `:root:not(.is-fa) .stage:not(.is-open)`: the titles, their numerals and
  the brand name. Section pages keep Futura; `/fa` keeps Vazirmatn (Morabba stays on work
  titles only).
- **Decision: the active title holds the serif through the transition.** Recorded at 1440 × 900
  with CDP screencast (every compositor frame) while opening Projects: without the hold the
  glyphs were Marcellus at the column's centre in one frame and Futura glyphs in flight in the
  next, a visible jump in face and size (17.4px → 14px). `home.css` now keeps
  `.stage.is-open .col.is-active .col__title` in the serif and its size: re-recorded, the glyphs
  fly in Marcellus and the face changes only after the route commits (measured: Marcellus until
  `/en/projects` was in the URL), when the whole view is replaced. `shell.ts` was not touched.
- ~~**Decision: the brand name uses the serif on the index**, as in the mock, and therefore swaps
  to Futura in the frame `is-open` is added (it lives in the masthead, which section routes keep
  in Futura). Dropping the serif from the name is one selector in `home.css`.~~ REVERSED IN
  PROMPT 43: the name is Futura on the index too, exactly as on every section page (43.5).

### 41.5 — the crop script, and when to re-run it

> ~~The crop script~~ RETIRED IN PROMPT 43: `scripts/cut-home-cards.mjs`, its geometry module and
> test, the five `card-<n>.jpg` and `home-cards.css` are deleted with prompt 42's slices (43.8).

`npm run home:cards` (`scripts/cut-home-cards.mjs`) reads `public/home/landing.jpg` and its REAL
size, and for each column computes the union, over 110 desktop viewports (13 widths × 11
heights with width/height between 0.55 and 2.4), of the rectangle of the photograph the column's
hover box (`.col__art`: the column inset 5% each side, full column height) sits over, plus 2px
of bleed, clamped. The geometry is a pure module, `scripts/home-cards-geometry.mjs`, which names
every token line it mirrors (`--stage-x` 9.5vw/8vw, `--head-h`, `--foot-h` with their rem
floors, the 992px switch, the 5% inset) and is tested (`scripts/__tests__/home-cards-geometry.test.ts`).
It writes `public/home/card-1…5.jpg` (`extract()`, quality 95, mozjpeg, 4:4:4; landing.jpg has
Exif from Picasa and NO ICC profile, so both are untagged sRGB and nothing converts) and
`src/common/styles/home-cards.css`: `--home-img-w/h` on `:root`, and `--card-src`, `--card-x`,
`--card-y`, `--card-w`, `--card-h` (image px, unitless) per `.col[data-i]`. **Slots are
physical**: card 1 is the leftmost column. ~~`/fa` reverses the columns and the photograph does not
mirror, so the generated CSS maps `[dir='rtl'] .col[data-i='i']` to card 5 − i. Nothing reads
these yet; prompt 42 does.~~ **Prompt 42 measured `/fa` and found that mapping wrong** (its columns
sit where `/en`'s do), removed the `[dir='rtl']` block and added `--card-slot`; see prompt 42, 42.3.

| Card | x   | y   | w   | h   | left edge from | right edge from |
| ---- | --- | --- | --- | --- | -------------- | --------------- |
| 1    | 138 | 74  | 432 | 658 | 1280 × 600     | 1280 × 2160     |
| 2    | 359 | 74  | 285 | 658 | 1280 × 600     | 1280 × 2160     |
| 3    | 580 | 74  | 204 | 658 | 1680 × 720     | 1440 × 600      |
| 4    | 720 | 74  | 285 | 658 | 1280 × 2160    | 1440 × 600      |
| 5    | 794 | 74  | 432 | 658 | 1280 × 2160    | 1440 × 600      |

(Top from 861 × 600, bottom from 861 × 900, for all five.) Checked at 1364 × 768, where viewport
and image pixels are 1:1: each column's measured `.col__art` box lies inside its card's
rectangle, and cropping that box from `landing.jpg` and from the card gives a mean difference of
0.63–0.97 levels per channel (max 15–17): the q95 re-encode, worth knowing in prompt 42.

**Re-run it after replacing `landing.jpg`, or after changing `--stage-x`, `--head-h`, `--foot-h`
or the `.col__art` inset** (and update the geometry module first, if the tokens changed).

### 41.6 — visual-compare against the mock, with every remaining difference

> ~~The backdrop shows the ORIGINAL, ungraded~~ — PROMPT 43 gives it the mock's grade
> (`landing-dusk.jpg`, 43.6), and `home-1280-background` now compares against the mock itself.

Run against a production build (`npm run build && npm start`, port 5624, `.claude/visual-compare.json`)
on scratch copies of `data/kavan.db` and the container's uploads. `/en`, dark theme, 1280 × 720.

| Job                    | Result   | Score | Why it is where it is                                               |
| ---------------------- | -------- | ----- | ------------------------------------------------------------------- |
| `home-1280-background` | **PASS** | 99.5% | the backdrop is `landing.jpg`, cover-fitted and centred             |
| `home-1280-mock`       | fail     | 66.9% | see below (`main` scores 52.4% against the same mock)               |
| `home-title`           | fail     | 91.6% | glyph rendering; a window mullion behind our title the mock has not |
| `home-wordmark`        | fail     | 74.4% | the mock's tile draws a different "M" than the owner's logo file    |
| `home-footer-set`      | fail     | 71.3% | glyph rendering on 6px caps; the photograph's grade behind it       |
| `home-switches`        | fail     | 26.5% | the sky behind: mock mean `#303c49`, page `#415970` (the grade)     |
| `home-footer-copy`     | fail     | 38.3% | "2026" against the mock's "2024"; the pool's reflection behind it   |

**The assumption that the mock's background is `landing.jpg` cover-fitted was only half
right.** Its geometry is (the roof edge lands where the prompt said), but the mock's photograph
is GRADED: darker and less saturated, by a curve rather than a uniform overlay (per-channel
mock ÷ photograph: the sky 0.60–0.68, the mountains 0.63–0.69, the pool 0.68–0.73, the sunset
0.83–0.87). That grade is the page job's I01 (the whole frame, mean `#3c3736` in the mock
against `#525255`) and most of its 29 other blocking regions (`color` / `effect` kinds spread
over the sky, pool and house). The backdrop shows the ORIGINAL, as the prompt specifies and
the background job requires, and as prompt 42's crops need. Matching the mock would mean a
filter on the backdrop (and the same on the crops); it is the owner's call and was not done.

The page job's other failing regions are the stated causes: the titles in five centred columns
(the mock's row at y≈363); the mock's picture panel at x 849–1009; the chrome at the shell's
`--stage-x` gutter (122px at 1280, where the mock's is 50px; the gutter tokens were out of
scope); and the mock's menu icon (no menu exists). The component jobs cannot pass for two
reasons that no CSS closes: the photograph behind each component is a different patch from the
one behind the mock's (our chrome sits at another place), carrying the grade above; and text
rendered by a design tool and by Chromium never matches stroke for stroke at 6–17px.

**Responsive** (360, 768, 1024, 1440, 1920): no horizontal scroll and no lost text anywhere.
The gate fails on the same things `main` fails on: tap targets under 44px (the column links'
own boxes, whose real hit area is the column-wide `::after`; the switches' 26px-tall boxes) and
small text at 360px. This branch adds six small-text items at 360 (the numerals and the "EN /
FA" pieces): 45 against `main`'s 39.

### Verified

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (109 files,
  1293 tests). New: `scripts/__tests__/home-cards-geometry.test.ts` (the token mirror, 1:1 at
  1364 × 768 to the expected edges, the sweep, containment, clamping),
  `layout/__tests__/home-photo.test.tsx` (the backdrop's file, `alt`, `aria-hidden`; 01–05 and
  ۰۱–۰۵, `aria-hidden`, outside the link; the switches' wrapper), and cases in
  `language-switch.test.tsx` (the pair, its order, the marked code, one link) and
  `masthead.test.tsx`, `persian-fonts.test.ts` (the English `<html>` carries Marcellus and no
  Persian variable).
- In Chromium 1243 against a production build (scratch data): `/en` and `/fa`, dark and light,
  at 1280 × 720, 1440 × 900, 1920 × 1080 and 390 × 844 — the backdrop is the viewport, cover,
  no scrollbar, titles `#f9f8f6`, 01–05 / ۰۱–۰۵, "EN / FA" shown and the single code hidden,
  Marcellus on `/en` and Vazirmatn on `/fa`, the cream tile. The theme button on the index
  flipped `data-theme` and the stored choice, and `/en/about` then rendered light.
- Each of the five columns clicked from the index at 1440 × 900, in both themes: the transition
  ran, the backdrop ended at `opacity: 0` and hidden, and the landed section page was compared
  with `main`'s build pixel by pixel (the clock hidden): 0 differing pixels on `/en/projects`,
  `/en/design`, `/en/media`, `/en/about` in both themes and `/en/contact` light; 703 on
  `/en/contact` dark, all inside the Google Maps iframe (live third-party tiles).
- Keyboard: Tab reaches the skip link, the wordmark, the theme button, the language link and the
  five column links, each with a 1px outline in `--photo-t-hi` on the photograph (both themes).
- Reduced motion: the backdrop's transition is 1ms (`--d-md` collapses); 0.56s otherwise.

**Not verified:** Safari, Firefox, a real phone, a screen reader; a GPU-composited browser for
the transition (the recording is software-composited); the live site — nothing was deployed.
The `/fa` transition was not recorded frame by frame (the hold rule is English-only, since `/fa`
never had the serif).

## The card reveal: the background's own slice with a glass sweep (prompt 42)

A hovered or keyboard-focused front-page column, above 860px with a real pointer, fades in its
own crop of the backdrop's photograph (`public/home/card-<n>.jpg`, cut in prompt 41) inside its
hover box (`.col__art`: the column inset 5% each side, full height). The crop sits on the
backdrop's own pixels, so the photograph runs on across the box's edges. Three things show the
box is lit: a uniform ~6% lift, the mock's thin double frame, and one soft diagonal glass band
crossing it. Leaving the column fades it out. Nothing scales or moves the picture. The uploaded
index-card pictures, the banners and the generated drawings no longer render on the front page.
No migration, no new dependency, no client component, nothing in `src/common/lib/motion/`.

| File                                                               | What                                                               |
| ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `src/common/components/layout/ColumnShell.tsx`                     | `.col__art` holds one empty `span.col__card`, `aria-hidden`        |
| `src/common/styles/home.css`                                       | the crop, the snap, the lift, the frame, the sweep; `--rule-md`    |
| `src/app/globals.css`                                              | `--card-frame-outer/-inner/-inset`, `--card-wash`, `--card-sweep*` |
| `scripts/cut-home-cards.mjs`, `scripts/home-cards-geometry.mjs`    | `--card-slot`; the `/fa` mapping corrected (42.3)                  |
| `src/common/styles/home-cards.css`                                 | regenerated (the JPEGs are byte-identical)                         |
| `src/common/styles/route.css`                                      | notes only: `.col__photo` renders nothing; the desktop-only rule   |
| `visual-compare.jobs.json`, `design/home/card-5-rest-1280x720.png` | two hover jobs and their reference (42.4)                          |
| `layout/__tests__/home-photo.test.tsx`                             | the crop host replaces the picture, with an upload present         |

### 42.1 — the crop in the column

> ~~This section's mechanism~~ — RETIRED IN PROMPT 43: the index is one row of titles with ONE
> picture card; the slices, lift, sweep and crops are gone (the frame tokens moved to
> `.home-card`). See prompt 43.

`.col__card` carries the crop as a CSS background positioned against the VIEWPORT, so it lands
where the backdrop (prompt 41: `landing.jpg` cover-fitted and centred on a fixed full-viewport
box) shows the same pixels. With `s = max(100vw / iw, 100vh / ih)` and the crop's image
rectangle (x, y, w, h) from `home-cards.css`:

```
background-attachment: fixed;
background-size:      w·s  h·s;
background-position:  (100vw − iw·s)/2 + x·s   (100vh − ih·s)/2 + y·s;
```

`background-attachment: fixed` makes the viewport the positioning area and the element's box
only a clip, so the column's position never enters the formula. `100vw` is the backdrop's width
because the index never scrolls (`scrollWidth === innerWidth` at every viewport measured).

- **Fixed attachment works; the fallback was not needed.** Measured at 1440 × 900: computed
  `background-attachment: fixed`, and no ancestor of `.col__card` up to `<html>` has a
  `transform`, `filter` or `will-change`. Chromium paints a fixed background like a scrolling one
  under any of those, so nothing in the reveal scales or filters the box. `shell.css`'s
  `scale(1.06)` was on the `<svg>` and `route.css`'s on `.col__photo`, and neither renders now.
  The column transition transforms the columns, but `is-open` has faded the box out by then.
- **But the box is SNAPPED OUT TO WHOLE PIXELS**, because the unsnapped background did not land
  exactly. Chromium pixel-snaps a background's destination box before painting the tile, and a
  hover box starts at fractional x (148.45 at 1440 × 900). Unsnapped, the best match was a 1px
  shift in 10 of 65 cases, and as few as 89.1% of pixels were within 6 levels. `.col__card` is
  therefore the hover box rounded OUT to the pixel grid, using physical
  `top`/`right`/`bottom`/`left`. They are recomputed in CSS from the layout's own tokens:
  `--stage-x`, `--head-h`, `--foot-h`, five equal columns, the 5% inset, and the column's physical
  `--card-slot`, then floored or ceiled with `round()`. `.col__art`'s `overflow: hidden` clips
  it back to the exact box. After that, the unshifted match was the best one in all 65 cases.
- **What the snap cannot remove is Chromium's own resampling.** A background tile and an `<img>`
  are filtered differently. Proof: the WHOLE `landing.jpg` drawn as the same fixed background
  (no crop file involved) scores the same as the crops. Lossless PNG and q100 crops scored the
  same as q95, so the crop files are not the cause. An `<img>` crop at the exact fractional
  rectangle was worse (89.8–98.1%): it snaps at a different fractional phase from the backdrop's.
  The residual is a mean of 0.4–1.4 levels per channel, with no structure.
- `display: none` below 860px and on `hover: none` (`route.css`, 2026-09-19) now also means a
  phone or a touch tablet never fetches `/home/card-*.jpg`.

### 42.2 — the lift, the frame and the sweep

> ~~This section's mechanism~~ — RETIRED IN PROMPT 43: the index is one row of titles with ONE
> picture card; the slices, lift, sweep and crops are gone (the frame tokens moved to
> `.home-card`). See prompt 43.

All of it is the same in both themes, like the photograph. Every value is a token in
`globals.css`.

- **The lift: a near-black `color-dodge` layer, `--card-wash: rgb(15 15 15)`.** `color-dodge`
  divides each channel by `1 − 15/255`, a uniform ×1.063. It is a second background layer of
  `.col__card` (`background-blend-mode: color-dodge, normal`) with the crop's own size and
  position. MEASURED on screenshots, as each column box's mean luminance against the backdrop
  alone:

  | Viewport    | Columns 1–5                   |
  | ----------- | ----------------------------- |
  | 1440 × 900  | +6.0 · 6.0 · 6.2 · 6.2 · 6.2% |
  | 1920 × 1080 | +6.0 · 6.0 · 6.2 · 6.3 · 6.2% |
  | 1280 × 720  | +7.1 · 6.9 · 6.6 · 6.5 · 6.6% |

  The asked-for range is 4–8%. **Not the prompt's soft-light or screen white wash:** both lift
  darks far more than lights. Measured with soft-light, alpha 0.15 gave +26/22/12/10/9.5% across
  the five columns (the dark interior against the bright sunset). No single strength put every
  column in 4–8%. It is not `filter: brightness()`, which would kill the fixed background. It is
  not a `::before` either: the wash lives on the crop's geometry, so where a crop does not reach
  (42.3, 861 × 1700) there is no wash, only the unlifted backdrop, still in place.

- **The frame: `.col__art::after`**, which is exactly the hover box. Its border is the outer line,
  `--card-frame-outer: rgba(255,255,255,0.4)`. An outline pulled inside by
  `outline-offset: −(1px + --card-frame-inset)` is the inner line,
  `--card-frame-inner: rgba(255,255,255,0.12)`, with `--card-frame-inset: 3px`. Neither changes a
  box. It is painted after `.col__card`, so it sits over the wash and the sweep, and it fades with
  the box.
  - SAMPLED from the mock's panel (x 848–1009, y 158–598) with sharp, as the white alpha that
    turns the photograph beside each line into the line's luminance. Outer: 0.33–0.43 on the four
    sides, mean 0.39. Inner: 0.085–0.24, median 0.10, 3px inside on the left, right and bottom
    (the top is ambiguous over the sky).
  - Measured back the same way on the rendered page: outer 0.398, inner 0.120, 3px inside.
  - `route.css` had set this pseudo-element to `content: none` to kill `shell.css`'s vignette
    (prompt 20). It comes back here as the frame, with that vignette's `background` set to `none`.
- **The sweep: `.col__card::after`, a band skewed `--card-sweep-skew: 20deg`** (it reads as a
  110° gradient). It is `1 / --card-sweep-band` = a third of the box wide: a horizontal gradient,
  transparent → `--card-sweep: rgba(255,255,255,0.22)` → transparent.
  - **Skewed, not a diagonal gradient:** in an upright band a diagonal gradient runs out through
    the band's vertical sides on a tall column and shows a cut. A skewed band's slanted sides are
    its transparent ends, and its top and bottom sit on the box's edges, where `.col__art` clips
    them.
  - It rests just off the box at the inline START, the skew's overhang included
    (`50cqh · tan 20°`, in `.col`'s container units, which are the box's height). Only under
    `.is-hover` / `.is-focus` does it travel to just past the inline END:
    `transform var(--d-xl) var(--e-inout) var(--d-xs)`, so 1150ms after a 180ms delay. Because
    the transition is declared only on the hovered state, leaving snaps it back off-box unseen,
    and the next hover plays it again. It is transform-only.
  - **Direction:** a transform has no logical form, so `.col__card:dir(rtl)::after` sets
    `--card-sweep-sign: -1`, and on `/fa` it starts at the right and travels left.
  - **Reduced motion:** `--d-xs` / `--d-xl` collapse to 1ms. Measured: the band is at its end
    position, off the box, from the first sample, and the fade is done within 40ms.
- **Full strength, not 0.62.** On the resting index `.col.is-hover/.is-focus .col__art` is
  `opacity: 1`. A dimmed copy of the photograph over itself reads as a dark patch. The fade is
  `shell.css`'s own `--d-md` transition. `.stage.is-open` hands the box back to `shell.css`,
  which fades it out during the column transition.
- **`--rule-md` is re-pointed on the index** (`home.css`, prompt 41's token block, one line each
  name). `shell.ts` paints the two rules beside a hovered column `--rule-md`. On the photograph
  that was the dark theme's 0.16 white (dimmer than the resting 0.3) and the light theme's 0.16
  dark ink. It was the one difference between the themes, measured as exactly those two 702px
  lines. They now stay `--photo-rule`, and the hovered column has its frame instead.

### 42.3 — the alignment proof

> ~~This section's mechanism~~ — RETIRED IN PROMPT 43: the index is one row of titles with ONE
> picture card; the slices, lift, sweep and crops are gone (the frame tokens moved to
> `.home-card`). See prompt 43.

A scratch playwright-core script (not committed) ran against `next build` + `next start` on a
scratch copy of `data/kavan.db` and an empty scratch `UPLOAD_DIR`, in Chromium 1243 at DPR 1. For
each viewport and column it did three things:

1. Showed `.col__card` at full opacity, with the lift, frame and sweep off and the chrome hidden,
   and screenshotted the hover box's whole pixels.
2. Screenshotted the same box with `.col__card` hidden, so only the backdrop showed.
3. Compared the two per channel, then cross-correlated ±1px in each direction.

"Within 6" is the share of pixels with every channel within 6 levels. "Best shift" is the offset
with the lowest mean difference. The crop's viewport rectangle (from the computed background)
must contain the box.

| Viewport    | Within 6, columns 1–5 (%)              | Worst mean | Best shift | Covers |
| ----------- | -------------------------------------- | ---------- | ---------- | ------ |
| 1024 × 768  | 99.47 · 98.29 · 99.24 · 99.97 · 98.68  | 1.13       | 0,0 (all)  | yes    |
| 1280 × 720  | 98.43 · 95.06 · 97.52 · 99.27 · 99.11  | 1.35       | 0,0 (all)  | yes    |
| 1280 × 1024 | 99.07 · 97.05 · 99.40 · 99.93 · 97.48  | 1.21       | 0,0 (all)  | yes    |
| 1366 × 768  | 97.13 · 94.71 · 96.21 · 97.53 · 96.47  | 1.39       | 0,0 (all)  | yes    |
| 1440 × 900  | 99.66 · 99.72 · 99.94 · 99.98 · 99.42  | 0.79       | 0,0 (all)  | yes    |
| 1536 × 864  | 98.20 · 95.27 · 97.61 · 99.09 · 98.83  | 1.36       | 0,0 (all)  | yes    |
| 1680 × 1050 | 97.58 · 95.53 · 98.35 · 99.44 · 97.54  | 1.35       | 0,0 (all)  | yes    |
| 1920 × 1080 | 98.73 · 97.43 · 98.90 · 99.21 · 98.95  | 0.98       | 0,0 (all)  | yes    |
| 2560 × 1440 | 99.72 · 99.29 · 99.86 · 99.84 · 99.74  | 0.74       | 0,0 (all)  | yes    |
| 3440 × 1440 | 99.60 · 99.33 · 99.81 · 99.82 · 99.72  | 0.76       | 0,0 (all)  | yes    |
| 900 × 1200  | 99.84 · 99.81 · 99.95 · 100.00 · 99.98 | 0.77       | 0,0 (all)  | yes    |
| 1000 × 1600 | 99.73 · 99.80 · 99.95 · 99.99 · 99.99  | 0.80       | 0,0 (all)  | yes    |
| 861 × 1700  | 98.26 · 99.06 · 99.97 · 99.97 · 99.97  | 0.98       | 0,0 (all)  | 3 only |

- **No offset anywhere**: the unshifted comparison is the best in all 65 cases, and every crop
  covers its box at all twelve required viewports.
- **The prompt's 99% bar is met in 40 of 65 cases, not all.** The rest are 94.7–98.8%. That is
  Chromium's background-versus-`<img>` resampling, which no crop or placement here can remove
  (42.1). The mean difference is at most 1.39 levels.
- **`/fa` at 1440 × 900, 1920 × 1080 and 1280 × 720** gives the same numbers as `/en`, column for
  column, after the fix below.
- **861 × 1700 (aspect 0.51, outside the sweep's 0.55–2.4)**: the middle crop covers its box.
  The outer two stop 23.7px short of their boxes' far side (the side nearer the centre), and the
  next two 4.6px short. There the backdrop shows through unlifted, so a faint vertical edge
  marks where the lift ends. The photograph is still continuous and in place.

**AN ASSUMPTION OF PROMPT 41 WAS WRONG, FOUND HERE AND FIXED.** `/fa`'s columns are NOT mirrored
on screen. `/fa` is `dir="rtl"`, where a flex row already runs right to left, and `i18n.css` adds
`.cols { flex-direction: row-reverse }`, which runs it back. Measured: Projects is the leftmost
column on `/fa`, at the same x as on `/en`. `home-cards.css`'s `[dir='rtl']` block, which gave
`data-i="i"` the crop of slot 4 − i, therefore put four of the five `/fa` crops off their boxes:
0% coverage, the backdrop compared with itself. The generator no longer emits that block (struck
through in its comment and in `home-cards-geometry.mjs`), so `data-i` is the slot in both
locales. It also emits `--card-slot` for the snap. Re-running `npm run home:cards` left the five
JPEGs byte-identical. **The columns were not moved.** Whether `/fa` should list them right to
left is a separate question for the owner (it would be a change to `i18n.css`, a port, and the
generator's `[dir='rtl']` block would come back with it).

### 42.4 — visual-compare

> ~~This section's mechanism~~ — RETIRED IN PROMPT 43: the index is one row of titles with ONE
> picture card; the slices, lift, sweep and crops are gone (the frame tokens moved to
> `.home-card`). See prompt 43.

Ran against the production build above at 1280 × 720, `/en`, dark theme.

| Job                    | Result   | Score | Notes                                                          |
| ---------------------- | -------- | ----- | -------------------------------------------------------------- |
| `home-card5-hover`     | fail     | 97.7% | pixel gate passes; the one blocking region is the lift (below) |
| `home-card5-frame`     | fail     | 33.7% | expected: the mock's panel is a different shape (below)        |
| `home-1280-background` | **PASS** | 99.5% | unchanged from prompt 41                                       |
| `home-1280-mock`       | fail     | 66.9% | unchanged at rest (the page job does not hover)                |
| `home-title`           | fail     | 91.6% | unchanged                                                      |
| `home-wordmark`        | fail     | 74.4% | unchanged                                                      |
| `home-footer-set`      | fail     | 71.3% | unchanged                                                      |
| `home-switches`        | fail     | 26.5% | unchanged                                                      |
| `home-footer-copy`     | fail     | 38.3% | unchanged                                                      |

- **`home-card5-hover`** captures column 5's box, hovered, after the sweep has left it. It is
  compared with `design/home/card-5-rest-1280x720.png`, the same box with nothing revealed. That
  reference was made by a scratch playwright-core script: 1280 × 720, dark, `/en`, with
  `.col__card` and the titles hidden and the mouse away; then `locator('.col[data-i="4"]
.col__art').screenshot()`, 188 × 562. Every failing region is the lift or the frame:
  - I01 (blocking) is a uniform +12 RGB shift, `#78706f` → `#7f7776` (≈ +6%), "every pixel within
    tolerance". That is the lift.
  - I02 and I04 are the same shift in smaller boxes.
  - I03 is 1.7% of the box, drawn on its outer edges: the frame.
- **`home-card5-frame`** compares the mock's panel, resampled with `fit`, against the hovered
  box, with the interior masked ("the owner replaced the mock's picture with the background
  slice"). It cannot pass and is kept as the record. The panel is 162 × 441 (ratio 0.37) and the
  box 187 × 562 (0.33), so the panel scales to 509px tall (the size gate) and the lower lines
  cannot coincide. The frame is checked by the alpha numbers in 42.2 instead.
- **Both card jobs start with an `eval` step that sets `.col__art { display: block }`.** The
  comparer launches Chromium without the hover-capable `--blink-settings` Playwright adds by
  default, so the page reports `hover: none` and the box is `display: none` (`route.css`). The
  full Chromium binary in `.claude/visual-compare.json` did not change that (tried and reverted).
  The step hides and masks nothing.
- No reference was edited, no threshold loosened, no mask added to make a job pass.

### 42.5 — what the front page no longer shows

> ~~This section's mechanism~~ — RETIRED IN PROMPT 43: the index is one row of titles with ONE
> picture card; the slices, lift, sweep and crops are gone (the frame tokens moved to
> `.home-card`). See prompt 43.

The uploaded index-card picture, the shipped banner (`public/banners/`) and the generated SVG
fallback no longer render in a front-page column. `ColumnShell` lost `next/image`, `mediaUrl`,
`draw`, `COLUMN_IMAGE_SIZES` and the three-way branch. `data-art` / `data-seed` stay on
`.col__art` as `ensureArt`'s fallback contract; it finds the host non-empty (the span) and does
nothing. **The dashboard is unchanged**: `/dashboard/index-cards/<section>` still uploads,
stores and edits the picture and its descriptions, the `index_cards.cover_image` column and the
banners stay, and the column's TITLE still comes from the card. `COLUMN_ART_RATIO` in
`constants/site.ts` has no reader now and is left in place.

### The decisions

- **Assumptions held:**
  - "Reflection" is a glass sweep, not a mirrored water reflection.
  - The hover box is `.col__art`.
  - The crops are prompt 41's union over the desktop sweep, and they cover every required
    viewport.
  - The front page stops rendering the index-card pictures, and the dashboard keeps them.
- **One assumption was wrong:** prompt 41's "`/fa` reverses the columns". Fixed in the generated
  mapping, not by moving columns (42.3). Consequently, on `/fa` the columns read Projects …
  Contact left to right as before, each with its own crop. The sweep follows the inline
  direction, right to left.
- **Open decision — the lift:** `color-dodge`, `rgb(15 15 15)`, +6.0–7.1% mean luminance
  (42.2). It is not the soft-light / screen white wash the prompt suggested, for the measured
  reason given there.
- **Open decision — the sweep:** a skewed band at 20° (≈ 110°), a third of the box wide, peak
  white alpha 0.22, `--d-xl` (1150ms) on `--e-inout` after `--d-xs` (180ms).
- **Open decision — the inset:** kept the 5% inline inset, as recommended. It gives the frame a
  margin from the column rules, like the mock's panel.
- **Open decision — fixed attachment, not the fallback**, but with the box snapped out to whole
  pixels (42.1). Without the snap, fixed attachment was up to a pixel off.
- **Also decided here:**
  - The lift is a background layer, not a `::before`.
  - The frame is on `.col__art::after`, not `.col__card`, because that box is snapped.
  - The sweep starts after `--d-xs`, so it crosses a box that is mostly faded in.
  - `--rule-md` stays the resting line on the index.
  - `home-cards.css` gained `--card-slot`.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (109 files,
  1294 tests). The new test is the crop host in `home-photo.test.tsx`: with an uploaded picture
  on a card, there is no `<img>`, no `<svg>`, and one empty `aria-hidden` `.col__card` per column,
  with `data-art` / `data-seed` kept.
- In Chromium 1243 against the production build (scratch data):
  - **The alignment table above.**
  - **A frame sequence at 1440 × 900**, every 50ms, on columns 1 and 5 and on column 1 again.
    The box fades 0 → 0.6 at ~180ms and → 1.0 by ~450ms. The band starts at −199px in the 210px
    box, crosses from ~450ms and ends at +338px (off-box) by ~1350ms. On pointer out the box
    fades to 0 in ~450ms and the band is back at −199 at once. Hovering again plays it again.
  - **The pointer swept fast across all five columns** (25px steps every 16ms): at most the
    column being entered and the one fading out are ever lit, and exactly one after settling.
  - **`/fa`:** each column carries the crop of the slot it occupies. The band rests at +198
    (right) and travels to −339 (left), with the skew mirrored.
  - **Keyboard:** Tab reaches the five column links. Each gets `is-focus is-hover`, the box at
    opacity 1, and the link's 1px `#f9f8f6` ring, with the title at `--z-title` (10) above the
    art (0).
  - **Click through:** clicking a lit column runs the transition (the box fades 1 → 0 over
    ~500ms after `is-open`). `/en` and `/fa` `projects` and `about` landed pixel-identical to a
    direct load of the same page (clock hidden).
  - **Touch, 390 × 844 (`isMobile`) and 1024 × 768 (touch, `hover: none`):** `.col__art` is
    `display: none`, zero requests for `/home/card-*.jpg`, and one tap on Design navigated to
    `/en/design`.
  - **`prefers-reduced-motion`:** the fade and the sweep land at once, the band off the box.
  - **Both themes at 1440 × 900**, at rest and with column 4 hovered: 0 differing pixels (theme
    button and clock hidden) after the `--rule-md` fix; 1,404 before it.
- **Not verified:**
  - Safari and Firefox. Fixed backgrounds and `color-dodge` were not seen there; iOS ignores
    `background-attachment: fixed`, but `hover: none` hides the box there anyway.
  - A real mouse on a real screen, and a GPU-composited browser (headless composites in
    software).
  - DPR 2. The snap is to CSS pixels; on a 2× screen a CSS pixel is two device pixels, so the
    phase the snap fixes may differ.
  - The live site. Nothing was deployed.

## The front page as the mock: one row, a picture card and a horizontal rail (prompt 43)

The owner's mock (`design/home/landing-idea.jpg`, 1280 × 720) sets the five sections as ONE ROW of
titles across the photograph, joined by hairlines, with ONE tall picture card at the row's end. This
prompt builds exactly that, in both themes and both locales, and retires prompt 42's per-column
slices. Above 860px the index is the row; below, the phone's stacked rows are unchanged. Every
section route is pixel-identical to prompt 42's build. No migration, no new dependency.

| File                                                        | What                                                                  |
| ----------------------------------------------------------- | --------------------------------------------------------------------- |
| `src/common/components/layout/ColumnShell.tsx`              | `.col__line` per title; `.home-card` with a figure per section        |
| `src/common/styles/home.css`                                | the row, the hairlines, the card, the rail; prompt 42's block retired |
| `src/app/globals.css`                                       | `--home-*` tokens; `--card-wash`/`--card-sweep*`/`--photo-*-name` out |
| `src/common/styles/route.css`                               | the desktop-pointer-only rule now hides `.home-card`                  |
| `src/common/lib/motion/shell.ts`                            | one lit column, the card's pointer rules, the rail, RTL arrows        |
| `src/common/components/layout/HomeBackdrop.tsx`             | `landing-dusk.jpg`, through the optimizer                             |
| `scripts/grade-landing.mjs`, `public/home/landing-dusk.jpg` | `npm run home:grade`: the mock's colour grade, fitted per channel     |
| `visual-compare.jobs.json`                                  | three new jobs, the two `home-card5-*` jobs removed                   |

### 43.1 — the row

> ~~The row~~ — RETIRED IN PROMPT 44: the index is five full-width rows at every width. See prompt 44, 44.2.

**Measured on the mock with sharp** (cap extents on the row centred at y 363.5): PROJECTS starts at
x 89, DESIGN 296, MEDIA 466, ABOUT US 615, CONTACT 746; the card's outer frame is x 848–1009,
y 158–598; the hairlines run on y 363. The mock's chrome sits at x 50, ours at `--stage-x` (121.6px
at 1280), so the row keeps the mock's distances FROM THE CHROME: `--home-row-lead` 3.05vw (39px),
then five slots `--home-slot-1…5` = 16.17 / 13.28 / 11.64 / 10.23 / 7.97vw (207 / 170 / 149 / 131 /
102px, each title's start to the next one's, the last to the card's frame). Vertically the card's
centre is at 48.08% of the middle row (`--home-card-mid`) and the caps' centre `--home-row-drop`
(3.3% of the card's height, 14.5px) above it; the row is a band the card's height.

- **The slot is not a size container on the row.** `route.css`'s `container-type: size` made a
  column's min-content width zero, so a title wider than its share (a narrow window, Persian, an
  owner's renamed card) would run over the next hairline. On the row it is `container-type: normal`
  and `min-inline-size: min-content`: a slot never gets narrower than its title, its two gaps and
  the hairline's minimum. So the stretched hit area cannot use container units there; it is
  re-sized in `home.css` to the slot's width over the card's height (`--home-card-h`), offset by
  the drop. The full-height cq-based hit area is unchanged in the open state and on phones.
- **`.col__title`** is `position: relative`, in flow, spanning its slot, a flex row of
  [link, hairline]; the numeral keeps its prompt-41 rule (it is positioned from the title).
- **`.col__rule` and `.cols::after` are hidden on the row**; the phone's rows keep them.
- **RTL**: `.stage:not(.is-open) .cols { flex-direction: row }` outranks `i18n.css`'s
  `[dir="rtl"] .cols { row-reverse }` on the row only, so `/fa` runs right to left with Projects at
  the right and the card at the left. The open state and the 860px override in `i18n.css` are
  untouched (a pointer comment only). Arrow keys: ArrowRight/ArrowLeft move by VISUAL direction
  (swapped when `isRTL()`): measured `/fa` from col 1, ArrowRight → col 0 (x 912), ArrowLeft → col 2.

**Measured at 1280 × 720 (`/en`) against the mock + 71.6px of gutter:** PROJECTS 160.6 (mock 160.6),
DESIGN 367.6 (367.6), MEDIA 537.6 (537.6), ABOUT US 686.5 (686.6) — all within ±1px. **CONTACT
835.6 (expected 817.6, +18) and the card 950.2–1111.2 × 158–598 (expected 919.6–1080.6, +30.6,
y exact)**: our Marcellus titles render wider than the mock's (ABOUT US 85px against 72; CONTACT
83 against 69 — the title size and tracking are prompt 41's and out of scope), so slots 4 and 5 are
held open by their minimums (hairline 1.5rem, lead 0.75rem). Hairline ends at 1280: 258–348,
448–518, 613–667, 792–816 (the 24px minimum), and the lead 938–950 into the frame — each 20px from
the titles on both sides (mock 19–25).

**861 × 700 to 3440 × 1440, `/en` and `/fa`** (861×700, 900×700, 1024×768, 1280×720, 1440×900,
1920×1080, 2560×1440, 3440×1440): `scrollWidth === innerWidth` everywhere; every hairline at least
its minimum; every gap between a title and a hairline exactly `--home-line-gap` (13px at 861, 24px
at ≥1920); the card inside the stage (at 861: card 666–774 against the stage's 792 on `/en`,
138–246 against 69 on `/fa`). **The mock's proportions hold exactly** where no minimum binds: on
`/fa` from about 1000px (its titles are narrower), on `/en` from about 1600px; below that slots 4
and 5 (and on `/en` at ≤1024 the others) grow to fit their titles and push the card along. Nothing
overlaps and nothing stacks: the open decision's "drop to the stacked layout at a higher
breakpoint" was **not needed** — the row holds down to 861px in both locales.

### 43.2 — the connectors

> ~~The connectors~~ — RETIRED IN PROMPT 44 with the row: horizontal hairlines divide the rows instead. See prompt 44, 44.2.

`<i class="col__line" aria-hidden="true">` after each title's link (a real element, because the rail
motion animates it). Flex 1 between two `--home-line-gap`s (`clamp(0.5rem, 1.56vw, 1.5rem)`, 20px at
1280), min `--home-line-min` (1.5rem), 1px in `--photo-rule`. The LAST is the lead into the card: no
far gap, min `--home-lead-min` (0.75rem), shown only while the card shows. `display: none` in the
open state and below 861px. **Vertical place, measured**: on `/en` the link box's middle already
sits on the caps' (caps rows 357–369, hairline row 363; `--home-line-y-en: 0em`); on `/fa`
Vazirmatn's ink spans 358–371 (dots and descenders), so the hairline moves down 0.1em
(`--home-line-y-fa`) to row 364. Hiding the lines at the swap moves no glyph: on `/fa` the frame
where `is-open` appears shows 0px of glyph displacement (43.7).

### 43.3 — the card

> ~~The card~~ — RETIRED IN PROMPT 44: each row shows its own picture on hover again. See prompt 44, 44.3.

`<div class="home-card" aria-hidden="true">` after the five sections, holding one `<figure
class="home-card__pic" data-i>` per NAV section. The picture is `card.image ? mediaUrl(path) :
section.banner` — main's branch, moved here — through `next/image` (`fill`, cover, `alt=""`, `lazy`,
`fetchPriority="low"`, `sizes="13vw"`: `--home-card-w` is capped at 12.58vw). Size and place:
`--home-card-h` = min(78.35% of the middle row, 12.58vw × 440/161), `--home-card-w` from 161:440 —
161 × 440 at 1280 × 720. **No transition of any kind**; `visibility`, not `display`, so the pictures
have layout and load: the card shows while a column is `is-hover`/`is-focus`
(`.cols:has(...)`), and the figure whose `data-i` matches the column holding `is-hover`.

- **ONE lit column** (`shell.ts` `light()`): `is-hover` is held by the pointer's column, else the
  keyboard-focused one, so a focused column and a hovered one never show two pictures.
- **Pointer onto the card keeps the column lit**; leaving the card for anything that is not a
  column puts it out; a click on the card opens the lit section (it is not a link or a tab stop).
- **Desktop pointers only**: `route.css`'s `(max-width: 860px), (hover: none)` rule now hides
  `.home-card` (it hid `.col__art`). `.col__art` and `.col__card` are gone from the markup; `ensureArt`
  finds no host and returns. `data-art` / `data-seed` were dropped: no test or code reads them.

**Measured** (Chromium, scratch data): hovering each title shows exactly its figure in the same
frame — computed visibility flips, opacity stays 1 throughout, and no transition is declared on the
card, a figure or an image; moving onto the card keeps it; leaving hides it at once; a click opened
`/en/design` and `/fa/design`; Tab lights each of the five in turn. **Requests** at 1440 × 900: each
of the five pictures ONCE (10 `<img>`, 5 URLs — the reflection's copy adds nothing), lazily, all at
~437ms, i.e. at low priority BEFORE the load event (1068ms), not after it: Chromium starts lazy
images that are in the viewport right away, and the card is in the viewport, only hidden. 390 × 844
(`isMobile`) and 1024 × 768 (`hasTouch`, `hover: none`): zero card requests.

### 43.4 — its look

> ~~Its look~~ — RETIRED IN PROMPT 44 with the card; its double frame moved back to `.col__art::after`. See prompt 44, 44.3.

The prompt-42 double frame (`--card-frame-*`) on `.home-card` (border + an outline pulled inside),
moved, not copied. The picture fills the top `--home-card-water` (0.81: the mock's lit coping is at
y 509–516 of 158–598), graded by `--home-card-grade`; a 1px waterline in `--home-card-edge` (the
mock's brightest coping pixel, #c39271, at 0.55); below it the SAME picture mirrored (`scaleY(-1)`
about its own middle, so its bottom row lies on the waterline), `brightness(0.6) blur(1px)`, a shade
to the bottom and 1px ripples every 3px at 3.5% white. Not `-webkit-box-reflect`.

**The grade, measured** in Chromium on the five real uploads (1200 × 3000) against the mock card's
mean luminance, 60.0 of 255: `brightness(0.49) contrast(0.8) saturate(0.8)` gives projects **81.8**,
design **56.5**, media **56.8**, about **48.2**, contact **65.1** (mean 61.7). Three are within
±10%; the bright white interior (projects, +36%) and the night A-frame (about, −20%) cannot both be
brought in by one filter — a contrast of 0.65 that came closer (79 / 62.5 / 62.8 / 57 / 68) turned
every picture milky grey, which reads nothing like the mock. **Open decision — one fixed waterline at
81%**, not per picture, as recommended: the card stays stable as pictures swap.

### 43.5 — the wordmark

The prompt-41 rule giving `.wordmark` `--f-display`, `--photo-fs-name` and `--photo-tr-name` on the
English index is deleted, and so are the two tokens. **Measured**: on `/en` and `/en/about`, at
1280 × 720 and 1440 × 900, the name's box (121.6, 38, 162.4 × 32 at 1280), font (Futura 12.496px,
tracking 2.999px) and text rect are identical; ink extents within 1px (anti-aliasing against
different grounds). Colour (`--photo-t-hi`) and halo still differ on the index; the cream tile
stays. 41.4's "the brand name uses the serif" is struck through.

### 43.6 — the grade

> ~~The grade~~ — RETIRED IN PROMPT 44: the dark theme shows the night photograph and the light one the ungraded day photograph; `landing-dusk.jpg`, `scripts/grade-landing.mjs` and `npm run home:grade` are deleted. See prompt 44, 44.1.

`scripts/grade-landing.mjs` (`npm run home:grade`) cover-fits `landing.jpg` to 1280 × 720, masks the
mock's chrome (six boxes in the script), and fits per channel BOTH a monotone LUT (median per input
value, pool-adjacent-violators, linear fill, 5-tap smoothing; above the last well-sampled value —
blue past ~160 is a few hundred lamp pixels — it follows the gamma fit) and a gamma/gain curve.
**Fitted**, mean absolute error over the photograph regions: none 18.35, **LUT 4.32**, gamma 5.41.
Gamma/gain: R gain 0.665 γ 0.95, G 0.615 γ 0.94, B 0.570 γ 0.91. LUT knots (in → R/G/B): 0 → 2/1/1,
32 → 24/23/21, 64 → 45/46/45, 96 → 63/59/60, 128 → 86/96/96, 160 → 126/126/112, 192 → 157/161/112,
224 → 182/203/129, 255 → 237/238/145. Written to `public/home/landing-dusk.jpg` (1364 × 768, q90,
mozjpeg); `landing.jpg` stays the source.

**Open decision — the LUT, chosen by visual-compare**: `home-1280-background` (now against the mock
itself, chrome masked) **98.9%** with the LUT against **96.1%** with gamma/gain, and the page job
92.6% against 90.3%. Prompt 41's ungraded backdrop scores **70.4%** on the same job. Known cost: the
LUT's independent channels leave a faint green cast in the brightest clouds, which the gamma curve
does not; the remaining blocking regions are the mock's LOCAL work (its sunset is warmer and its
interior darker than any one global curve gives: `#b46d37` → `#89462a`).

`HomeBackdrop` lost `unoptimized` (it only existed for prompt 42's byte-exact crops): the optimizer
serves AVIF/WebP (`w=1920` at 1440 × 900, 828 on a 390px phone). `preload` and `alt=""` kept. **The
preload is now a `<link rel="preload" as="image" imagesrcset … imagesizes="100vw">` in the head, not
a `Link` response header**: Next emits the header only for a single-URL image.

### 43.7 — the rail motion

`#wipe` is restyled in `home.css` as a HORIZONTAL rail (1px, between the `--stage-x` gutters,
transparent → `--t-hi` → transparent); `sweep()` is replaced by `railOpen` / `railClose`. Transform,
opacity and clip-path only, every step through `animate`/`stagger` with `EASE` curves, each step's
end value set inline before it runs (no flash between steps), and `finally` clears every inline
value.

- **Open**, at the click: the card hides (`light(null)`); the rail stands up on the row's line from
  the active title's centre (240ms, expo); the hairlines retract toward the active title (origin on
  the nearer end, stagger outward) and the sibling titles drift 6px toward it (`composite: 'add'`, so
  the phone's centring transform is untouched) while the existing stagger fades them; at 140ms the
  photograph folds shut onto the rail (`clip-path` to a zero-height band, 520ms, expo) carrying
  `opacity: 1` in the same animation, so `.stage.is-open`'s `opacity: 0` (its CSS transition is
  removed) takes over only when the fold ends. The swap and FLIP run unchanged; the rail rises with
  the title to the head row's bottom edge (560ms) and lies down toward the inline start (240ms, in).
- **THE SWAP IS AT 140ms, NOT 300.** The prompt's timeline assumed 300 (the header comment said
  so); the code has always waited 140 before the swap, and `onChange` must not move. So the row's
  fold (hairlines and drift) is fitted into those 140ms (`ROW_FOLD_MS`, 100ms + 10ms steps): the
  swap collapses the siblings, and anything running past it would be cut off mid-move.
- **Close** (`runClose`): the reverse — rail stands at the head line, descends with the glyphs,
  lies down into the active title; the photograph opens from the band; the hairlines draw out.
  In this app it is effectively unreachable: closing a section is a navigation (`SectionEscape`,
  the wordmark, Back), so the index comes back fresh rather than playing `runClose`.
- **Clean-up**: every rail animation is tracked and cancelled by `resetColumnState`, which also
  clears inline values on the rail, every `.col__line`, every title and `.home-backdrop`; a step
  awaited after `destroy()` stops (`alive`). `shell.test.ts` asserts no inline clip-path, transform,
  opacity or transform-origin is left on the photograph, the rail or any hairline after open +
  destroy, and after a destroy MID-FLIGHT.
- **Reduced motion**: rail, fold and hairline animations do not run; the photograph and lines
  switch at once (measured: route push 287ms, no clip-path, backdrop opacity 0 at the swap).

**Measured** (rAF-sampled at 1440 × 900 plus a CDP screencast for frame counts; headless Chromium
on a loaded 4-core machine, software compositing, so ~30fps): `/en` Projects — rail y 456 (the row)
from 117ms, scaleX 0.86 at 213ms, hairlines at 0.01–0.15 by 213ms, `is-open` at ~300ms, backdrop
clip `inset(325px 0 316px)` at 375ms and `inset(452px 0 440px)` at 610ms then gone; rail y 228 at
610ms, 142 at 810ms, 135 (the head line) from 977ms, scaleX 0.55 at 1279ms, cleared by 1385ms.
`/fa` Projects the same, the rail standing at x 870 (the title's centre on the right). **No glyph
jump at the swap**: 0px displacement in the `is-open` frame on `/fa`; the largest per-frame moves
are the FLIP's own expo start (313px over a 112ms frame gap on `/en`, 347px on prompt 42's build)
and the route commit hiding the old index. **Route push**, from pointerdown, 6 runs each, both
builds served at once: Projects median ~1490ms (prompt 42 ~1400), About ~1250ms (prompt 42 ~1520),
spread 1180–2840ms on both — no code-path change (`wait(140)` → FLIP → `onChange`), the difference
is the machine's noise. **Escape mid-way** (450ms) is ignored, as before (the shell only accepts it
once open); the route lands. **Back, or Escape after landing**: `/en` and `/fa` come back with the
photograph whole (clip-path none, opacity 1), every hairline drawn (`transform: none`, widths
100/79/61/24/12 at 1440 on `/en`) and no inline value on the photograph, the rail or a hairline.

### 43.8 — what was retired

> ~~Prompt 43's own row, hairlines, card, grade and the jobs built on them~~ — RETIRED IN PROMPT 44 in their turn. See prompt 44.

Deleted: `scripts/cut-home-cards.mjs`, `scripts/home-cards-geometry.mjs`,
`scripts/__tests__/home-cards-geometry.test.ts`, `public/home/card-1…5.jpg`,
`src/common/styles/home-cards.css` and its import, the `home:cards` script,
`design/home/card-5-rest-1280x720.png`, the `home-card5-hover` / `home-card5-frame` jobs, the
`.col__card` / lift / snap / sweep rules, and the `--card-wash` / `--card-sweep*` tokens.
`grep -rn "card-src\|home-img-w\|card-slot\|home:cards\|card-sweep" src scripts package.json` returns
only struck-through prose. Pointers to prompt 43 were added to 41.4, 41.5, 41.6 and 42.1–42.5, and
to `route.css`'s and `ColumnShell.tsx`'s prompt-42 comments.

### The decisions

- **Owner's choices, as given**: the card shows each section's own dashboard picture (upload, else
  banner); one fixed place at the row's end; no fade, no sweep.
- **Assumptions held**: the gutter stays (so the page job carries a ~72px horizontal offset); `/fa`
  runs right to left with the card at the left; no menu icon; the copyright stays the current year;
  the uploads are 1200 × 3000 portraits.
- **Open decisions**: the grade is the LUT (43.6); one fixed waterline (43.4); no higher stacking
  breakpoint was needed (43.1).
- **Also decided here**: slots are not size containers on the row; the hit area is sized from the
  card's height; the rail's row fold fits the 140ms before the swap; `light()` keeps one lit column;
  the comparer's hover jobs light the card by keyboard focus (below).

### visual-compare against the mock (1280 × 720, `/en`, dark)

Prompt 42's build on the left; both runs on a production build against scratch copies of the data.

| Job                    | Prompt 42 | Prompt 43 | What is left, and why                                                                  |
| ---------------------- | --------- | --------- | -------------------------------------------------------------------------------------- |
| `home-1280-mock`       | 66.9%     | **92.6%** | the ~72px gutter offset, the grade's local differences, the mock's menu icon           |
| `home-1280-background` | 70.4%*    | **98.9%** | *re-pointed at the mock (chrome masked); the mock's local warm/dark work (43.6)        |
| `home-1280-mock-hover` | error     | **90.9%** | the card's picture is the owner's upload by decision; the offset; the focus ring       |
| `home-title`           | 92.0%     | **93.6%** | glyph rendering and the halo; selector is now the LINK (the title spans its slot)      |
| `home-row`             | error     | **76.9%** | +31px wider (the wider Marcellus titles, 43.1); the lead is hidden at rest on the page |
| `home-card-frame`      | error     | **35.2%** | only the 5px frame band is compared; at 3–5px in it is the picture, not the mock's     |
| `home-wordmark`        | 74.4%     | **43.4%** | EXPECTED: the name is Futura by decision, the mock's a serif (size Δ 9/11px)           |
| `home-switches`        | 26.5%     | **88.3%** | the graded sky behind them now matches the mock's; glyph rendering                     |
| `home-footer-set`      | 71.3%     | **70.6%** | glyph rendering on 6px caps                                                            |
| `home-footer-copy`     | 38.3%     | **19.1%** | "2026" against "2024"; the graded pool behind it is darker than the ungraded one was   |

Masks: the live clock; on the background job the mock's six chrome boxes (the page's chrome is
hidden), on the card-frame job the card's interior (151 × 430, the picture). No reference was
edited and no threshold loosened. **The hover jobs light the card with keyboard FOCUS**: the
comparer emulates reduced motion, and under it Chromium reports the pointer leaving the document
when the screenshot resizes the page (`pointerleave … -> null`, reproduced), which correctly puts
the light out; focus survives it, so the link's 1px focus ring is in those captures. The first step
of each undoes `(hover: none)` for the capture (the comparer's Chromium has no hover).

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (108 files, 1300
  tests). New: `home-photo.test.tsx` (the hairlines, no art host, one card after the sections, a
  figure per section, upload else banner, the mirrored copy at the same URL, `alt=""`, lazy, low
  priority, five links only); `shell.test.ts` (no inline value left after open + destroy and after a
  mid-flight destroy, the hairlines animated, one lit column, the card keeping and dropping the
  light, a card click opening the lit section, RTL and LTR arrows). The prompt-41/42 geometry test
  went with its script.
- In Chromium 1243 (playwright-core, scratch `data/kavan.db` and a `docker cp` of the uploads;
  nothing original touched): all of the above, plus the section pages `/en` and `/fa` × projects,
  design, media, about, contact × both themes at 1440 × 900 against prompt 42's build: **0 differing
  pixels** except inside the Google Maps iframe on `/contact` (19,140 px in its 155 × 155 box); the
  index in both themes at rest and hovered: **0 differing pixels** (theme button hidden).
- **Not verified**: Safari and Firefox (`:has()`, `composite: 'add'`, the clip-path fold), a real
  pointer and a real phone, DPR 2, a GPU-composited browser (the frame timings above are software
  compositing on a busy machine), and the live site — nothing was deployed.

## A backdrop per theme, full-width index rows with the old hover, WebP in public/ (prompt 44)

Three owner requests. The front page's photograph follows the theme: the night picture in the dark
theme, the owner's own day picture, ungraded, in the light one. Above 860px the index is five
full-width rows divided by horizontal hairlines, and each row shows its own picture on hover with
the reveal from before prompt 43. Every raster image under `public/` is WebP. No migration and no
new dependency.

| File                                                      | What                                                                 |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| `src/common/components/layout/HomeBackdrop.tsx`           | two images, `--night` and `--day`, both `preload`                    |
| `src/common/styles/home.css`                              | one image per theme; the rows; the hover, frame and sweep            |
| `src/common/components/layout/ColumnShell.tsx`            | `.col__art` back, with `.col__photo` and the empty `.col__glass`     |
| `src/common/lib/motion/shell.ts`                          | no card, no connectors; rows drift; rail on the row centre; arrows   |
| `src/app/globals.css`                                     | `--card-sweep*` restored; `--row-art-inset`, `--row-title-pad`       |
| `src/common/styles/route.css`                             | the touch/narrow rule hides `.col__art` again                        |
| `scripts/convert-public-webp.mjs`                         | new: every `public/` JPEG/PNG to WebP, with a table                  |
| `scripts/optimize-banners.mjs`                            | reads `design/banners/*.png`, writes `public/banners/*.webp`         |
| `public/**/*.webp`, `public/home/landing-night.webp`      | the converted files; the old JPEG/PNGs deleted                       |
| `visual-compare.jobs.json`, `design/home/landing-night-…` | five jobs retired, four moved to light, a night background job added |

Deleted: `scripts/grade-landing.mjs`, `npm run home:grade`, `public/home/landing-dusk.jpg`, the row,
slot, hairline and card rules and tokens. `grep -rn "home-slot\|home-row\|home-line\|col__line\|home-card\|home:grade"`
outside `AGENTS.md`, `node_modules` and `prompts/` returns nothing.

### 44.1 — the backdrops

- `HomeBackdrop` renders two `next/image`s in the one `.home-backdrop` wrapper:
  `.home-backdrop__img--night` (`/home/landing-night.webp`, from the owner's root
  `landing_night.jpg`, which stays where it is) and `.home-backdrop__img--day` (`/home/landing.webp`,
  the owner's `landing.jpg` with no grade). Both get `fill`, `sizes="100vw"`, `alt=""` and `preload`.
  `home.css` shows night by default and day under `html[data-theme='light']`, using
  `display: none` with no transition. This is `Wordmark`'s pattern. The wrapper is still what
  `shell.ts` folds, so the rail needed no change for it.
- **Both are preloaded**, because the server cannot know the theme (it is in `localStorage`). The
  response carries two `<link rel="preload" as="image" imagesrcset … imagesizes="100vw">` in the
  head, not `Link` headers: Next emits the header only for a single-URL image, as prompt 43 found.
  The hidden picture is downloaded too. Bytes per index view (AVIF from the optimizer): night
  39,380 / day 35,475 at `w=1920`, and 17,026 / 16,093 at `w=828`. The source files are 70,324 and
  63,990 bytes. Prompt 43's single dusk picture was 30,709 at `w=1920`. To fetch only one, read the
  theme from a cookie on the server. That is out of scope.
- **First paint, measured** with a CDP screencast of every frame on reload at 1440 × 900, `/en` and
  `/fa`, with each frame classified against each theme's settled backdrop:
  - light theme stored on a dark OS: preloader frames, then only day frames;
  - dark theme stored on a light OS: only night frames;
  - no frame showed the other picture.
- **Toggling** on the index swaps the shown `<img>` from night to day in the next frame
  (`complete=true`), with **0** requests for either picture after the toggle, on `/en` and `/fa`.
- **The chrome on the night picture.** Contrast of the text colour against the photograph behind
  its strokes, with the halo, using prompt 41's method (render with the text, render with it
  transparent, diff the two). Mean / brightest 5%, worst cases:

  | Theme (picture) | Lowest titles, name, switches, footer      | Lowest numeral             |
  | --------------- | ------------------------------------------ | -------------------------- |
  | dark (night)    | 15.3 / 7.9 (`/fa` CONTACT title, 1440)     | 9.1 / 6.8 (05, `/en` 1280) |
  | light (day)     | 6.5 / 5.6 (the "EN / FA" pair, `/en` 1440) | 3.0 / 2.1 (۰۳, `/fa` 1280) |

  The mean luminance behind every chrome region on the night picture is at most 0.071, against
  0.220 on the day picture, so no region of the night picture is brighter than the brightest
  region of the day picture. One night pixel behind `/fa`'s CONTACT reaches 0.89 (a lamp); its
  brightest 5% still clears 7.9:1. Nothing fails, so no `--photo-*` token changed. The day
  picture's `/fa` ۰۳ numeral is the only value under 4.5. Its row now sits where the sunset is,
  and numerals are `aria-hidden` decoration, as prompt 41 accepted.

### 44.2 — the rows

> ~~The rows~~ — RETIRED IN PROMPT 45: the index is the mock's title row over five equal full-height columns again. See prompt 45, 45.1.

- Above 860px, at rest (`.stage:not(.is-open)`), `home.css` restates `shell.css`'s phone values
  (`:306-310`):
  - `.cols` is a column;
  - each `.col` is `flex: 1 1 20%`;
  - `.col__rule` is each row's top hairline and `.cols::after` the bottom one.

  They are copied rather than imported, because that block also hides the marks and changes the
  type. The rule outranks `i18n.css`'s `[dir="rtl"] .cols { row-reverse }` at rest only. The open
  state's rules are untouched, so the FLIP's destination is exactly what it was. Prompt 43's slot,
  row and hairline rules and tokens are deleted, and `.col` is a size container again.

- **The title** sits at the row's inline start, vertically centred:
  `inset-inline-start: calc(--row-art-inset × 100% + --row-title-pad)`, which is 5% (the picture
  box's inset) plus `--sp-5`, so the title reads inside the frame. This applies above 860px only;
  the phone's rows keep their centred titles. The hit area `.col__hit::after` walks back by the
  same amount, so the whole row is the link.
- **Measured** in a production build on `/en` and `/fa`, at 861 × 600, 1024 × 768, 1280 × 720,
  1440 × 900, 1920 × 1080 and 2560 × 1440:
  - the five rows are equal, contiguous, and fill the space from the head row's bottom to the foot
    row's top (100 / 119.8 / 112.3 / 140.4 / 168.5 / 224.6px);
  - the six hairlines are 1px and the full content width (723 to 2074px);
  - no line is vertical, nothing overlaps, and there is no scroll;
  - the title starts 60 to 128px from the row's inline start, 24px inside the picture box.
- **Where it stops fitting**: the numeral plus the title are 27.8 to 43.0px tall (`/en`) and 42.7
  to 43.8px (`/fa`). They fit down to rows of 35px (`/en` at 861 wide), 54px (`/en` at 1920) and
  58 to 60px (`/fa`), which means viewports about 276, 392 and 392 to 420px tall. Below that the
  numeral crosses the row's top hairline into the row above. Nothing scrolls and nothing is cut.

### 44.3 — the hover

> ~~The picture's source (the upload, else the banner) and its 5% inset~~ — REPLACED IN PROMPT 45: each column shows a closer crop of its theme's own backdrop, and the box is the whole column. The reveal, frame and sweep stand. See prompt 45, 45.2 and 45.3.

- `ColumnShell` renders `.col__art` again before each title. It holds a `next/image` `.col__photo`,
  chosen as main chose it (the upload, else `section.banner`), with `fill`, `alt=""`,
  `loading="lazy"`, `fetchPriority="low"` and `sizes="(max-width: 991px) 76vw, 73vw"` (0.9 of the
  content width, 81vw or 84vw). The section's empty `<span class="col__glass">` comes after it.
  There is no drawing branch and no `data-art`/`data-seed`: `ensureArt` returns at
  `!drawArt || host.firstElementChild`, because the host is never empty.
- The reveal is restored from prompt 42:
  - `opacity: 1` on `.is-hover`/`.is-focus`, faded by `shell.css`'s transition;
  - the double frame on `.col__art::after`, moved from the card, not copied;
  - the sweep on `.col__glass::after`. This is a new host, because `.col__card` carried the
    backdrop's slice and `.col__art::after` is the frame. It keeps prompt 42's band, skew,
    `:dir(rtl)` sign and hovered-state-only transition.

  The picture is `object-fit: cover`, centred (it was `contain` before; see the decisions). It
  rests at `route.css`'s `scale(1.06)` and relaxes on `:hover`. There is no colour-dodge lift.

- **One addition**: `.stage.is-open .col__art { visibility: hidden }`. A CDP screencast of an
  opening row showed its half-faded picture blown up across the whole stage for about 400ms. The
  light goes out at the click, and the swap 140ms later expands the active row. Hidden at the swap,
  the picture fades for 140ms and is gone. No geometry changed.
- **Measured** at 1440 × 900, row 1 and row 5, `/en` and `/fa`:
  - `.col__art` opacity rises 0 → 0.45 → 0.69 → 0.88 → 0.97 → 1.00 over about 480ms
    (`--d-md`, `--e-out`);
  - the picture's scale goes 1.06 → 1.000;
  - the frame is `1px rgba(255,255,255,0.4)` plus a `0.12` outline at `-4px`;
  - the box is 1050px wide and the sweep's band travels −375 → +1075px once, starting after 180ms
    and settling at about 1.3s. On `/fa` it travels +375 → −1075;
  - leaving the row fades it 1 → 0 in about 560ms, and the band is back off-box at once;
  - keyboard: Tab to a link gives `is-focus is-hover`, opacity 1 and the 1px `#f9f8f6` ring.
    ArrowDown/ArrowRight go to the next row and ArrowUp/ArrowLeft to the previous one, in both
    locales.
- **Requests** (CDP, `/en` and `/fa`):
  - 1440 × 900 fetches the five pictures, each URL once, at **Low** priority, at 166 to 271ms,
    which is _before_ the load event (297 to 349ms). As in prompt 43, Chromium starts a lazy image
    that is in the viewport at once, and an `opacity: 0` box is in the viewport.
  - 390 × 844 (`isMobile`) and 1024 × 768 (`hasTouch`, `hover: none`) fetch none: `route.css`
    hides `.col__art` there again.
- **Title contrast while its row is lit** (the picture is the same in both themes), mean / brightest
  5%:
  - `/en`: 3.7/2.4, 15.4/14.1, 10.5/8.2, 14.2/9.3, 9.8/4.2;
  - `/fa`: 6.7/2.9, 14.7/12.3, 11.2/8.9, 17.1/15.9, 13.3/7.7.

  Projects' upload is a bright white interior, so its title reads poorly while lit. This is
  reported, not fixed: the prompt asked for the full-opacity reveal. A darker or a landscape upload
  in the dashboard fixes it, or a scrim or prompt 13's 0.62 opacity would, which is the owner's call.

### 44.4 — the motion (`shell.ts`)

> ~~The rows' block-axis drift, the row-centre rail and the unswapped arrows~~ — REVERSED IN PROMPT 45 (inline drift, the title line, visual arrows). See prompt 45, 45.4.

- Deleted: the card's pointer handling and click, the hairline retract and draw steps
  (`linesFrom`), and the RTL swap of the arrow keys. `light(null)` at the click is kept. It is the
  pre-43 "the active column's own artwork gets out of the way", not the card's step, and it is
  needed for the picture to leave.
- `driftRows`: the siblings drift `ROW_DRIFT` (6px) along the block axis toward the active row,
  composited onto their own transform. `rowLineY` is the row's centre at every width.
- `resetColumnState` clears the titles' drift, the rail and the photograph. The new
  `shell.test.ts` case hovers a row, opens it and destroys the shell, and leaves no inline style on
  `.col__art`, the titles, the rail or `.home-backdrop`.
- **Measured** with `requestAnimationFrame` sampling against both production builds (1440 × 900,
  rows 1 and 5, `/en` and `/fa`):
  - the rail stands up at y 205.7 / 767.3, where the row centres are 205.2 / 766.8;
  - the glyph moves 0.0px in the `is-open` frame (no jump), and the largest per-frame moves are
    the FLIP's expo start (11 to 175px on a loaded 4-core machine; prompt 43's build measured 35 to
    111px);
  - the route push lands at 1134 to 1259ms, against 1131 to 1247ms on prompt 43's build;
  - Escape back to the index: `is-open` gone, the photograph's clip-path `none`, opacity 1, no
    inline style anywhere, no `inert`.

  Reduced motion: no rail and no fold, `is-open` at about 40ms and the push at 85 to 138ms.
  Screencast crops are in the session's scratch, not committed.

### 44.5 — WebP in public/

`node scripts/convert-public-webp.mjs` (no new dependency; `sharp` is Next's):

- A photograph: q80, effort 6, `smartSubsample`.
- An image with alpha: lossless, or near-lossless when that is smaller and decodes within 1 level
  of lossless.
- Dimensions kept, `.rotate()` applied, and a larger result re-tried losslessly.
- `EXTRA` maps the root's `landing_night.jpg` to `public/home/landing-night.webp`.

| File                               | Size      | Old bytes | New bytes | Saving | Encoding         |
| ---------------------------------- | --------- | --------- | --------- | ------ | ---------------- |
| `about/mansoureh-moslehi.jpg`      | 1023×1537 | 689,425   | 37,566    | 94.6%  | q80              |
| `assets/Moslehi LOGO-1.png`        | 1477×690  | 15,098    | 3,294     | 78.2%  | near-lossless Δ0 |
| `assets/Moslehi LOGO-2.png`        | 454×495   | 5,158     | 386       | 92.5%  | lossless         |
| `assets/Moslehi LOGO-3.png`        | 457×468   | 5,035     | 390       | 92.3%  | lossless         |
| `assets/Moslehi LOGO.png`          | 1393×993  | 15,827    | 4,190     | 73.5%  | lossless         |
| `assets/Person.jpg`                | 1023×1537 | 689,425   | 37,566    | 94.6%  | q80              |
| `assets/mansoure FINAL-01.png`     | 1004×650  | 6,686     | 1,488     | 77.7%  | lossless         |
| `assets/mansoure FINAL-02.png`     | 1004×650  | 9,463     | 2,552     | 73.0%  | near-lossless Δ0 |
| `brand/moslehi-mark.png`           | 256×256   | 5,105     | 2,396     | 53.1%  | near-lossless Δ1 |
| `home/landing.jpg`                 | 1364×768  | 124,420   | 63,990    | 48.6%  | q80              |
| `landing_night.jpg` (root, source) | 1280×720  | 88,334    | 70,324    | 20.4%  | q80              |

Every file is smaller. The five banner WebPs are untouched (about 137,110, contact 95,892, design
83,170, media 105,648, projects 95,676): `optimize-banners.mjs` already fitted them to its budget.
Their PNG sources moved with `git mv` to `design/banners/`, and the script reads them there.
`public/` (tracked, excluding `pdfjs`) went from **3,869,989 to 1,101,141 bytes**, fonts included.

- **The logo** (`LOGO-2`, an image and a CSS mask): lossless, pixel for pixel against the PNG
  (RGB Δ 0 on every visible pixel, alpha Δ 0). The rendered tile on `/en/about` and the index, both
  themes, at DPR 1 and DPR 2, is **Δ 0** against prompt 43's build.
- **The portrait**: decoded file against file, mean Δ 1.35, max 25. On `/en/about` and `/fa/about`
  the page is max Δ 33 inside the portrait's box, from the q80 encoding and the conversion of its
  compact ICC profile to untagged sRGB. Every other section page is **0 pixels different** in both
  themes and both locales, apart from the Google Maps iframes on `/contact` and a 1px edge row of
  the portrait on `/fa/about` (max Δ 5).
- **FINDING, not changed: `AboutScreen`'s `PORTRAIT_SIZE` is `{1537 × 1023}`, but the file is
  1023 × 1537** (EXIF orientation 1). From 768px the 2:3 frame sets the box (262 × 392 at 1440,
  before and after load). Below 768px the image is in flow at `height: auto`. The box is reserved
  at 328 × 218 before the portrait loads and grows to 328 × 492 after, a 274px layout shift on
  phones. Swapping the two numbers fixes it.

### The decisions

- **The owner's words**:
  - "When the page is dark mode, landing_night is shown; when it is light mode, the landing image
    is shown as the background."
  - The index cards span the full content width and show their image on hover, with the same hover
    as earlier versions, but with horizontal lines.
  - Convert `public/`'s images to WebP and compress them.
- **Interpretations, held**:
  - "The landing image" is `landing.jpg` ungraded, so the dusk grade is retired.
  - "Full width, horizontal lines" means the phone's stacked rows at every width.
  - "The same hover" means `shell.css`'s fade to full opacity, the 1.06 → 1 relaxation, and
    prompt 42's frame and single sweep, showing the section's dashboard picture.
  - WebP keeps every pixel dimension.
- **Open: portrait pictures in a band.** Cover, centred, as recommended. Each row shows a horizontal
  strip through its picture's middle. The hover screenshots show it: Projects is a white interior
  with lamps, Design concrete stairs and planting, Media a brick wall with doors, About us the
  A-frame roof at dusk, Contact a timber facade. The owner may want landscape uploads; no focal
  point was added.
- **Open: the sweep's duration** on a band about 8× wider than tall. It keeps `--d-xl` (1150ms
  after `--d-xs`): the band covers 1450px in about 1.15s at 1440. It reads as one quick pass. No
  longer token was added; `--d-xl` is the longest there is, and a new one would be the change.
- **Also decided here**:
  - the picture is hidden in the open state;
  - the title is offset `--sp-5` inside the frame;
  - the title placement is desktop-only;
  - `light(null)` is kept;
  - the sweep's host is a new span, `.col__glass` (44.3 says why);
  - visual-compare runs with `--workers 1` (below).

### visual-compare

Scores are against prompt 43's build ("before") and this one ("after"), both production builds on
scratch copies of the data, run with `--workers 1`. Parallel workers share one browser profile's
`localStorage`, so a light job's `init` raced the dark night job. Measured: 54.0% in parallel,
100.0% alone.

| Job                          | Before (43)                          | After (44)      | Note                                                |
| ---------------------------- | ------------------------------------ | --------------- | --------------------------------------------------- |
| `home-1280-background`       | 98.9% (vs mock) / 64.7% (vs new ref) | **99.4% PASS**  | light theme vs prompt 41's ungraded cover-fit       |
| `home-1280-background-night` | 62.3%                                | **100.0% PASS** | new; dark theme vs the night photograph             |
| `home-wordmark`              | 43.4%                                | 43.5%           | expected: Futura by decision (prompt 43)            |
| `home-switches`              | 88.3% (dark, graded)                 | 26.0%           | prompt 41's own 26.5%: the ungraded sky behind them |
| `home-footer-set`            | 70.6%                                | 71.4%           | glyph rendering on 6px caps (prompt 41: 71.3%)      |
| `home-footer-copy`           | 19.1%                                | 38.4%           | "2026" vs the mock's "2024" (prompt 41: 38.3%)      |
| `home-1280-mock`             | 92.6%                                | retired         | the mock is no longer the index's layout reference  |
| `home-1280-mock-hover`       | 90.9%                                | retired         |                                                     |
| `home-row`                   | 76.9%                                | retired         |                                                     |
| `home-card-frame`            | 35.2%                                | retired         |                                                     |
| `home-title`                 | 93.6%                                | retired         |                                                     |

No reference was edited, no threshold loosened, no mask added. `design/home/landing-night-1280x720.png`
is `landing_night.jpg` written to PNG by sharp, unchanged.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (108 files, 1298
  tests). Changed tests:
  - `home-photo.test.tsx`: the two backdrop images; each row's box, glass, upload or banner, lazy
    and low priority; no card;
  - `shell.test.ts`: rows instead of hairlines, the hover → open → destroy case, one lit row, and
    Down/Up/Right/Left in both locales;
  - `AboutScreen.test.tsx`: the WebP path.
- In Chromium 1243 (playwright-core in scratch) against `next start` on 5624, with prompt 43's
  build on 5625 from a worktree at `b28233f`. Both used a scratch copy of `data/kavan.db` and a
  `docker cp` of the uploads; the originals were not touched. The database copy holds no static
  `/about`, `/assets` or `/banners` path. Everything above was measured there.
- **Not verified**: Safari and Firefox (WebP as a CSS mask, `:dir()`, `tan()` in `calc`); a real
  pointer, a real phone, DPR 3; a GPU-composited browser for the motion timings; the live site.
  Nothing was deployed.

## The mock's title row over five columns, each with its own tall picture from the backdrop (prompt 45)

The owner's mock (`design/home/landing-idea.jpg`) sets the five section titles on ONE line joined by
hairlines. This prompt brings that line back, but each title now owns a full-height column. Hovering a
column shows a picture behind it that fills the whole column. There is no picture card, and the
picture is a closer crop of the theme's own backdrop. Above 860px, at rest, these replace prompt 44's
full-width rows. The phone's stacked rows, every section route, the open state, the backdrops, the
masthead and the footer are unchanged. No migration and no new dependency.

| File                                             | What                                                                   |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| `scripts/make-home-hover.mjs`                    | new: the ten crops, their table and the overlap check                  |
| `public/home/hover/<id>-night.webp`, `-day.webp` | its output, one per section per theme                                  |
| `src/common/components/layout/ColumnShell.tsx`   | `.col__line` after each link; two theme pictures; `COLUMN_IMAGE_SIZES` |
| `src/common/styles/home.css`                     | prompt 44's rows deleted; the title row, hairlines, `inset: 0`, themes |
| `src/app/globals.css`                            | `--row-art-inset`/`--row-title-pad` out; `--home-line-*` restored      |
| `src/common/styles/route.css`                    | comments only (pointers to prompt 45)                                  |
| `src/common/lib/motion/shell.ts`                 | the title-line rail, inline drift, visual arrows, line clean-up        |
| `shell.test.ts`, `home-photo.test.tsx`           | the new contracts                                                      |
| `visual-compare.jobs.json`                       | a `_comment` line only                                                 |

### 45.1 — the row

- **The columns are `shell.css`'s own desktop geometry, untouched.** That is five equal fifths of the
  content width, from gutter to gutter and from the head row to the foot row, which is also what the
  open FLIP was written against. `home.css` deletes prompt 44's rows block and its row-start title
  rules. It hides `.col__rule` and `.cols::after` at rest. It also sets `.cols { flex-direction:
row }` at rest, which outranks `i18n.css`'s `[dir="rtl"] row-reverse` (that rule cancels the
  document's own RTL flow), so `/fa` runs right to left with Projects at the right. The open state
  keeps `i18n.css`'s rule, and at the swap the siblings have already collapsed.
- **The title** is still the absolutely positioned box the FLIP measures, still centred vertically, so
  all five sit on one line. It is `inset-inline: var(--home-line-gap) 0`: from the gap inside the
  column's inline start to the column's inline end, as a flex row of [link, `.col__line`]. The open
  state keeps `shell.css`'s corner.
- **`.col__line`** is prompt 43's hairline (`aria-hidden`):
  - `flex: 1`, `min-inline-size: --home-line-min`, `margin-inline-start: --home-line-gap`, 1px,
    `--photo-rule`;
  - translated by `--home-line-y-en` (0em) or `--home-line-y-fa` (0.1em);
  - the last column draws none;
  - `display: none` in the open state and below 861px.
- **The hit area is the whole column.** `.col` stays a size container, and `.col__hit::after` walks
  back `--home-line-gap` from the title's start.
- **Measured** with a production build at 861×600, 1024×768, 1280×720, 1440×900, 1920×1080 and
  2560×1440, on `/en` and `/fa`, in both themes:
  - the five columns are equal (144.6 → 414.7px), contiguous (0px seams), from `--stage-x` to
    `--stage-x`, and from the head row's bottom to the foot row's top;
  - the titles share one line (Δy 0);
  - there are four hairlines, each 1px, and the gap before each title equals the gap after it
    (13.4 / 16 / 20 / 22.5 / 24 / 24px);
  - each line ends exactly on its column's edge (0px);
  - each line sits on the caps' middle: −0.01px on `/en`, +1.49px on `/fa` (the 0.1em offset);
  - no rule is shown, there is no horizontal scroll, and `/fa` runs contact … projects from left to
    right;
  - points 3px inside every column's four corners all hit that column's link.
- **The titles' x at 1280 × 720 (`/en`, link box):** 141.5, 348.9, 556.3, 763.6, 971. The mock's
  title starts plus prompt 43's gutter offset are 160.6, 367.6, 537.6, 686.6, 817.6. They differ by
  decision (equal columns; see the decisions below).
- **Narrowest fit:** the shortest hairline anywhere is 46.3px (`/en` ABOUT US at 861 × 600), against
  a 24px minimum. So every title fits with room to spare down to 861px, the row's own breakpoint, in
  both locales. Below that the stacked rows apply.

### 45.2 — the full-column picture

- At rest above 860px, `.col__art { inset: 0 }` in `home.css` overrides `route.css`'s 5% inset (the
  owner's "remove the padding"). `route.css` is unchanged.
- Measured on every column, in both locales and both themes: the box equals the column (0px on each
  side). It is 207.4 × 561.6 at 1280 × 720, 233.3 × 702 at 1440 × 900, and 311 × 842.4 at
  1920 × 1080.
- The reveal is prompt 44's, unchanged:
  - opacity rises from 0 to 1 in about 440–460ms on `--d-md`;
  - the picture relaxes from `scale(1.06)` to 1 under the pointer;
  - the frame is `1px rgba(255,255,255,.4)` with a `.12` outline at −4px, on the column's edges;
  - one sweep crosses the box. At 1440 it moves from −206 to +361px (from +206 to −361 on `/fa`), so
    the band starts and ends just off the box and has no cut at the top or bottom. The overhang
    term is `50cqh · tan 20°` of the column's height.
- Sweeping the pointer across all five columns in 6px steps never lit more than one column.
- Keyboard, `/en` and `/fa`:
  - Tab gives each link `is-focus is-hover`, opacity 1 and the solid 1px ring;
  - ArrowRight goes to the next section on `/en`, and ArrowLeft does on `/fa`;
  - Down goes to the next section and Up to the previous, in both locales.
- **Requests**, from CDP:
  - a desktop (1440 × 900) fetches exactly the active theme's five pictures, each once, at Low
    priority (about 20.8KB night, 22.1KB day);
  - toggling the theme fetches the other five once (22.1KB);
  - 390 × 844 (`isMobile`) and 1024 × 768 (`hasTouch`, `hover: none`) fetch none.
- **Title contrast while lit** (prompt 44's method, with the halo, at 1440 × 900), mean / brightest
  5%:
  - `/en` dark 17.1/14.2, 18.8/17.5, 18.9/16.9, 17.8/15.3, 17.5/16.8;
  - `/en` light 17.4/14.4, 17.1/11.6, 18.5/13.9, 16.1/9.7, 14.3/12.8;
  - `/fa` dark 12.4/10.4, 17.7/16.8, 15.7/14.2, 16.4/15.3, 18.3/16.6;
  - `/fa` light 13.7/11.7, 10.1/8.0, 10.5/7.5, 11.8/10.0, 16.9/13.2.

  Every title clears 4.5:1 at its mean and at its brightest 5%. Prompt 44's worst case (Projects on
  the white upload, 3.7/2.4) is gone, so no crop was changed and no scrim was added.

### 45.3 — the generated pictures

`node scripts/make-home-hover.mjs` uses sharp, which Next already installs. Its sources are
`public/home/landing-night.webp` (1280 × 720) and `public/home/landing.webp` (1364 × 768). They are
the same 16:9 frame at two sizes: the roof's tip, the lantern and the lone pine sit at the same
fractions in both. So each crop is one rectangle in scene fractions, the same subject in both themes.
The settings are `convert-public-webp.mjs`'s: q80, effort 6, `smartSubsample`. The aspect is 1 : 2.71,
the median of the three measured boxes. Every file is written at the crop's own pixel size and never
upscaled.

| Section  | Subject                                           | Crop (x, y, h of the scene) | Zoom |
| -------- | ------------------------------------------------- | --------------------------- | ---- |
| projects | the lit living room: downlights, amber wall, sofa | 0, 0.26, 0.60               | 1.30 |
| design   | the cantilevered roof's edge into the pines       | 0.39, 0, 0.60               | 1.30 |
| media    | the terrace lantern and the lit trees beside it   | 0.336, 0.42, 0.52           | 1.50 |
| about    | the lone pine, the mountains, the valley lights   | 0.703, 0.36, 0.60           | 1.30 |
| contact  | the pool's edge and reflection, the horizon       | 0.8755, 0.40, 0.60          | 1.30 |

The zoom is relative to the backdrop behind the column at 1280 × 720, where the night photograph is
shown 1 : 1 and the column is 561.6px tall.

| File                  | Crop (px)        | Out     | Bytes |
| --------------------- | ---------------- | ------- | ----- |
| `projects-night.webp` | 0,187 159×432    | 159×432 | 4598  |
| `design-night.webp`   | 499,0 159×432    | 159×432 | 7526  |
| `media-night.webp`    | 430,302 138×374  | 138×374 | 4762  |
| `about-night.webp`    | 900,259 159×432  | 159×432 | 9082  |
| `contact-night.webp`  | 1121,288 159×432 | 159×432 | 4948  |
| `projects-day.webp`   | 0,200 170×461    | 170×461 | 4304  |
| `design-day.webp`     | 532,0 170×461    | 170×461 | 6334  |
| `media-day.webp`      | 458,323 147×399  | 147×399 | 5740  |
| `about-day.webp`      | 959,276 170×461  | 170×461 | 9604  |
| `contact-day.webp`    | 1194,307 170×461 | 170×461 | 6794  |

**The overlap check.** This is the share of each crop that lies inside the backdrop strip directly
behind its OWN column, computed in both locales because on `/fa` Projects' column is the rightmost:

| Section  | en 1280 | fa 1280 | en 1440 | fa 1440 |
| -------- | ------- | ------- | ------- | ------- |
| projects | 24%     | 0%      | 0%      | 0%      |
| design   | 17%     | 0%      | 22%     | 0%      |
| media    | 23%     | 23%     | 15%     | 15%     |
| about    | 31%     | 0%      | 12%     | 0%      |
| contact  | 21%     | 0%      | 0%      | 0%      |

At most 31% of a crop overlaps its own strip, and that 31% is also shown 1.3× closer, so every hover
visibly changes its column.

- **Effective resolution.** The files are 138–170px wide and 374–461px tall. A column is 562px tall
  at 1280 × 720, 702px at 1440 × 900 and 842px at 1920 × 1080. So the browser magnifies a night
  crop about 1.3×, 1.6× and 1.9× at DPR 1, and twice that at DPR 2 (about 2.6×, 3.2× and 3.9×).
  The day crops are magnified about 7% less. The pictures read soft on a 2x screen, as the backdrop
  itself does, since it is only 720 or 768px tall.
- **The lift:** `LIFT = 1.06`, a straight multiply of every channel, with no curve and no hue shift.
  Measured on the decoded files against the same unlifted rectangles, it raises mean luma by 4.1–5.0%
  (night) and 4.0–5.4% (day). Highlights clip, which is why it falls short of 6%. Contrast stayed far
  above 4.5:1 with it (45.2), so it was kept. `LIFT = 1` turns it off.

### 45.4 — the motion (`shell.ts`)

- **`rowLineY` returns the title line's y:** the centre of the first drawn `.col__line`, which is the
  same for every column. If no line is drawn (below 861px), it falls back to the active title's
  centre. The rail stands up there and the photograph folds onto it.
- **`driftTitles`** (was `driftRows`) moves the siblings `ROW_DRIFT` along the INLINE axis toward
  the active column (`composite: 'add'`), within `ROW_FOLD_MS`. It is measured on physical x, so
  it points the right way in both directions.
- **The hairlines fade with their titles.** Each line is inside its title, so the existing stagger
  fades it. The active title's line disappears at the swap with the open state's `display: none`,
  under the rail standing on that same line. Screencast frames show nothing left behind, so no
  retract or draw step came back. `resetColumnState` also clears any inline value on each `.col__line`.
- **Arrows:** ArrowRight and ArrowLeft move by visual direction (swapped when `isRTL()`). Down is the
  next section and Up the previous one, in both locales.
- **Measured** at 1440 × 900 with rAF sampling and a CDP screencast of every compositor frame, opening
  Projects and Contact on `/en` and `/fa`:
  - the rail starts at y 486 (`/en`) and 487.5 (`/fa`), exactly the title line (prompt 44: 205.2 and
    766.8, the row centres);
  - just before the swap the siblings had drifted −5.1 to −5.6px for Projects on `/en`, +5.6 for
    Contact on `/en`, +5.85 for Projects on `/fa` and −5.6 for Contact on `/fa`, each toward the
    active column;
  - four hairlines were visible before the swap and none at it;
  - the first glyph moves 0px in the `is-open` frame;
  - the route push came at 1308, 1282, 1209 and 1241ms, against prompt 44's build at 1282, 1291,
    1153 and 1205ms on the same machine (noise).
- **Back** to the index: `is-open` is gone, the photograph has `clip-path: none` and opacity 1, there
  is no `inert`, and there is no inline style on the rail, the photograph, any title, line, art box
  or column.
- **Reduced motion:** there is no rail and no drift, `is-open` comes at 52–69ms, the push at
  104–150ms, and nothing is left behind.
- **FOUND, NOT FIXED (pre-existing, out of scope):** `flip()` passes `fill: 'none'` with a
  `GLYPH_STEP` delay per glyph. A glyph still waiting for its delay is drawn at its DESTINATION, so
  for up to about 126ms the end of the active title shows in the head-row corner while its first
  letters are still flying ("ROJECTS" there while "P" leaves the line). The screencast shows the same
  on prompt 44's build ("ONTACT" in the corner) and so on every build since the FLIP was ported.
  The fix is `fill: 'backwards'` in `flip()`, which is out of this prompt's scope.

### The decisions

- **The owner's words:**
  - "I want the showing cards will be the same as landing_Idea.jpg. The 5 cards will show in a single
    line with a horizontal line. But I don't want the hovering image to be a single section where
    hovering a card changes that single image. While the user hovers a single card, the hover image
    shows in a vertical way, as the background of the card. I want the exact hovering of the old
    version, but the cards' look outside hovering changes. Also remove the padding for showing the
    hovering image."
  - "Change the index card hovering image, and generate 5 images that relate to the background, not
    so different from the background."
- **Interpretations, made without the owner:**
  - the line is prompt 43's title row and hairlines, with no end card;
  - "vertical, as the background of the card" means a full-height column per title;
  - the columns are EQUAL fifths, not the mock's slots (an uneven slot would make Contact's picture
    102px wide), so the titles leave the mock's x (45.1);
  - the hairline after CONTACT is dropped, because it led into the card. Restoring it is one rule:
    delete `.col:last-of-type .col__line { display: none }`;
  - "the exact hovering of the old version" is prompt 44's reveal, on the whole column, with no
    colour-dodge lift on the box;
  - "remove the padding" is `inset: 0`;
  - "5 images" means five per theme, cropped by sharp from the owner's photographs.
- **The owner should know:** the dashboard's index-card picture field
  (`/dashboard/index-cards/<section>`) no longer affects the front page. The editor still saves it, it
  still stores it, and nothing was deleted. The card's TITLE still drives the column. The banners in
  `public/banners/` stay on disk.
- **Open, resolved here:**
  - the five crop rectangles are the table in 45.3. Hovered screenshots of all five, in both themes,
    at 1440 × 900, are in the report for the owner to choose other subjects;
  - the lift is applied at ×1.06, measured at 4.0–5.4% mean luma.
- **Also decided here:**
  - `rowLineY` reads a drawn hairline;
  - `COLUMN_IMAGE_SIZES` is `(max-width: 991px) 25vw, 18vw`, derived in its comment. Every file is
    narrower than any candidate it asks for, so it only picks the smallest copy.

### visual-compare

Run with `--workers 1` on prompt 44's build (from a worktree at `d05fb8c`, port 5625) and on this one
(5624).

| Job                          | Before (44) | After (45)  | Note                                     |
| ---------------------------- | ----------- | ----------- | ---------------------------------------- |
| `home-1280-background`       | 99.4% PASS  | 99.4% PASS  | the chrome and `.cols` are hidden        |
| `home-1280-background-night` | 100.0% PASS | 100.0% PASS | the same                                 |
| `home-wordmark`              | 43.5%       | 43.5%       | Futura by decision (prompt 43)           |
| `home-switches`              | 26.0%       | 26.0%       | the ungraded sky behind them (prompt 44) |
| `home-footer-set`            | 71.4%       | 71.4%       | glyph rendering on 6px caps              |
| `home-footer-copy`           | 38.4%       | 38.4%       | "2026" against the mock's "2024"         |

No title or hairline enters a chrome job's crop, so nothing moved. `home-row` and `home-title` are not
restored: equal columns leave the mock's slot positions on purpose, and the jobs file's `_comment`
says so. No reference was edited, no threshold loosened and no mask added.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (108 files, 1299
  tests). Changed tests:
  - `shell.test.ts`: columns side by side; the inline drift's direction and size per sibling; the rail
    on the title line read from a hairline, including for Contact, which draws none; the hover → open
    → destroy case extended to every `.col__line`; the visual arrows on `/en` and `/fa`;
  - `home-photo.test.tsx`: a hairline after each link; two theme pictures per column with the right
    files; no upload or banner on the index; decorative, lazy, low priority.
- In Chromium 1243 (playwright-core in scratch) against `next start` on 5624, with prompt 44's build
  on 5625. Both used a scratch copy of `data/kavan.db` and a `docker cp` of the uploads; the originals
  were not touched. Everything above was measured there.
- **Section pages:** `/en` and `/fa` projects, design, media, about and contact, in both themes, at
  1440 × 900, with the clock hidden: 0 differing pixels against prompt 44's build. The only
  differences are inside `/contact`'s Google Maps iframes (4,567–20,233 px).
- **Harness note:** playwright intermittently reported "Target page, context or browser has been
  closed" on a page's first `evaluate` under load, on both builds. A standalone loop of 8 open → click
  runs on this build had no crash, so each case retries.
- **Not verified:**
  - Safari and Firefox (`:dir()`, `tan()` in `calc()`, and the `translate` property on the hairline);
  - a real pointer and a real phone;
  - DPR 3, and how soft the magnified crops look on a real 2x screen;
  - a GPU-composited browser for the timings;
  - the live site. Nothing was deployed.

## The front page background, uploadable (prompt 46)

The owner asked for "creating a section in dashboard to upload the main page background image in
index card section in dashboard … put those to uploaded images and then fill out the image in the
input". The front page's photograph — one per theme since prompt 44 — is now ONE record the owner
uploads from a "Front page background" section at the top of `/dashboard/index-cards`, with the
shipped WebP files behind each theme as the fallback. The owner's two new photographs were then
uploaded through that section into the DEV store and saved in the DEV database.

```
  src/common/services/schema.ts                         `home_backdrop` — singleton, CHECK id = 1
  drizzle/0014_home_backdrop.sql                        one CREATE TABLE, no INSERT
  src/common/schemas/home-backdrop.ts                   row (tolerant) · toHomeBackdropImages · strict write
  src/common/services/home-backdrop-{repository,service}.ts  get · UPSERT · getHomeBackdrop (cached, tag `home-backdrop`)
  src/common/services/cache-tags.ts                     homeBackdrop: 'home-backdrop'
  src/common/components/layout/HomeBackdrop.tsx         takes { nightSrc, daySrc }; SHIPPED_*_SRC; backdropSources()
  src/app/[locale]/(site)/page.tsx                      reads getHomeBackdrop beside listIndexCards
  src/modules/dashboard/schemas/home-backdrop-form.ts   two imagePathFields; '' -> NULL
  src/modules/dashboard/actions/home-backdrop-actions.ts updateHomeBackdropAction — one-tag purge
  src/modules/dashboard/components/HomeBackdropForm.tsx RecordForm + two ImageUploadFields
  src/modules/dashboard/components/IndexCardListScreen.tsx  the section, above the five cards
  src/app/(dashboard)/dashboard/(shell)/index-cards/page.tsx reads getHomeBackdropRow beside the cards
```

### The table and migration 0014

- **`home_backdrop`**: `id` (CHECK `id = 1`), `night_image`, `day_image` (nullable upload paths, the
  column type of `about.portrait_image`), `created_at`, `updated_at`. Its OWN table, as recommended:
  `index_cards` is keyed by section and has no row for "the whole page" (`about`'s precedent).
- **`drizzle/0014_home_backdrop.sql`** (`npm run db:generate -- --name home_backdrop`) is exactly one
  `CREATE TABLE`, no `INSERT`. **No row is seeded.** The dev `kavan.db` was backed up to
  `kavan.db.bak-before-prompt-46` and migrated (`__drizzle_migrations` 14 → 15 rows).
- **No alt columns.** The backdrop is decorative (`alt=""` in an `aria-hidden` wrapper), so neither
  the write schema nor the form has `requireAltWithImage`; the schema file's header says why.
- **Read tolerant:** both paths read through `imagePath` — NULL, an absent key, a non-upload path
  (`/home/landing.webp`, `../../etc/passwd`) and a non-string all read as `null`, each column on its
  own (`common/schemas/__tests__/home-backdrop.test.ts`). **Write exact:** a `strictObject` of
  `imagePathWrite`.
- **The repository UPSERTS** on `id`, `about-repository`'s pattern; the action has no 404 branch.

### The fallback rule

**Per theme, independently:** a stored night path shows `/api/media/<path>` in the dark theme, else
`/home/landing-night.webp`; a stored day path shows `/api/media/<path>` in the light theme, else
`/home/landing.webp`. `backdropSources()` (a pure helper beside `HomeBackdrop`, unit-tested in
`home-photo.test.tsx`) makes the choice; `(site)/page.tsx` only passes the result. Everything else
`HomeBackdrop` did stays: two `next/image`s, `fill`, `sizes="100vw"`, `preload` on both, `alt=""`,
the same classes, a sibling of `ColumnShell`. **With no row the markup is byte-identical to prompt
45's** (checked by rendering prompt 45's component and this one with `renderToStaticMarkup`).
`home.css` is unchanged. `public/home/landing.webp` and `landing-night.webp` are unchanged.

### The cache tag

**`home-backdrop`**, set by `getHomeBackdrop` (`'use cache'`, `cacheLife('max')`), purged by
`updateHomeBackdropAction` and by nothing else. Its own tag rather than `index-cards`: the two are
saved by different forms.

### The dashboard section

On `/dashboard/index-cards`, between the screen's header and the five-card list (as recommended — it
is the largest thing on the front page): `<section aria-labelledby="home-backdrop-heading">`, an
`<h2>` "Front page background" at `text-fs-sm` (the header's `text-fs-xl` scale one step down, the
size of a card title), the line "The photograph behind the front page. One for each theme; an empty
field shows the built-in photograph.", then `HomeBackdropForm`: "Night picture (dark theme)" first
(dark is the default theme), then "Day picture (light theme)", each with `fallbackPreview` showing
the shipped file ("Built-in photograph — shown until you upload one"), a Save button and
`RecordForm`'s result region. `allowPristine` while no row exists. Clearing a field (Remove) and
saving writes NULL — that theme's shipped file again. The area summary in `lib/areas.ts` now mentions
the background. The schema-agreement check for this pair lives in
`schemas/__tests__/home-backdrop-form.test.ts` (`schema-agreement.test.ts` only covers the project
pair; it enumerates nothing).

### The owner's photographs, in the DEV environment

Uploaded through the form in headless Chromium 1243 (playwright-core) against `next dev` on :5630:
the file inputs were set, both `/api/uploads` POSTs answered 200, Save showed "Saved. The front page
is already showing it."

| Theme | Source file                            | Size             | Stored path                                    |
| ----- | -------------------------------------- | ---------------- | ---------------------------------------------- |
| night | `design/home/owner-backdrop-night.png` | 1184 × 864 PNG   | `2026/11/a898a861013363fc59892d3c60670f4d.png` |
| day   | `design/home/owner-backdrop-day.jpg`   | 2660 × 2000 JPEG | `2026/11/755ada0b3e89aba96f187bce063cd5dd.jpg` |

`SELECT * FROM home_backdrop` shows row 1 with both paths; both files are in `./uploads/2026/11/`,
byte-identical to the sources; the five `index_cards` rows are unchanged against the backup.
**Production was NOT migrated or filled.**

**The owner, for production** — back up first; the build migrates a copy, then `migrate` applies 0014
to the real file (as in prompts 30 and 35):

```bash
cp -p data/kavan.db data/kavan.db.bak-before-prompt-46
/root/srv/nginx/edge app build client-moslehifard-site
/root/srv/nginx/edge app up client-moslehifard-site
```

Then sign in on the live site, open `/dashboard/index-cards`, upload the two photographs under "Front
page background" (night: `owner-backdrop-night.png`, day: `owner-backdrop-day.jpg`) and Save.

### The owner should know

- **The hover pictures no longer match.** The ten files in `public/home/hover/` are crops of the
  SHIPPED photographs (prompt 45, 45.3), so on hover a column shows the old house over the pool on
  top of the new lake scene. They were left as they are, as recommended. Re-cutting them from the
  new photographs is a separate request: `scripts/make-home-hover.mjs` would need the new files as
  its sources and new crop rectangles for the new scene.
- **The night photograph is small.** 1184 × 864, so it is upscaled at 1920 × 1080 and on any 2x
  screen (the optimizer serves the 1184-wide original there). A larger export can be uploaded in its
  place at any time.
- **Both pictures are preloaded** (two `<link rel="preload" as="image">` in the head, now pointing at
  `/_next/image?url=/api/media/…`), so the hidden theme's picture is still downloaded, as in 44.1.

### New strings — authored Persian, owed a native reader

| English                                                                                                 | Persian                                                                              |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Front page background                                                                                   | پس‌زمینهٔ صفحهٔ اصلی                                                                 |
| The photograph behind the front page. One for each theme; an empty field shows the built-in photograph. | عکسی که پشت صفحهٔ اصلی است. یکی برای هر پوسته؛ فیلد خالی عکس پیش‌فرض را نشان می‌دهد. |
| Night picture (dark theme) / Day picture (light theme)                                                  | عکس شب (پوستهٔ تیره) / عکس روز (پوستهٔ روشن)                                         |
| night picture / day picture                                                                             | عکس شب / عکس روز                                                                     |
| Built-in photograph — shown until you upload one                                                        | عکس پیش‌فرض — تا وقتی عکسی بارگذاری نکنید نمایش داده می‌شود                          |
| Saved. The front page is already showing it.                                                            | ذخیره شد. صفحهٔ اصلی هم‌اکنون آن را نشان می‌دهد.                                     |

Plus the index-cards area summary, rewritten in `i18n/fa.ts`.

### The decisions

- **Assumptions held:** the cloudy daylight JPEG is the light-theme (day) picture and the dusk PNG
  with lit windows the dark-theme (night) one; "in index card section" is a section on the
  `/dashboard/index-cards` screen, not a sixth card or a new area; no resizing before upload (3.76 MB
  and 2.12 MB < 8 MB); DEV only.
- **Open decisions, resolved as recommended:** the hover pictures are left alone (above); a separate
  singleton table; the section above the list.
- **Also decided here:** no alt columns (decorative); the tag is its own; the shipped paths are
  exported from `HomeBackdrop.tsx` as `SHIPPED_NIGHT_SRC` / `SHIPPED_DAY_SRC` and the form imports
  them from that file (not the layout barrel, which would pull the shell into a client bundle).
- **Implemented directly in a Telegram session (18)**, not through prompt-runner: session 17's
  tmux launch was blocked, so this session followed `prompts/prompt-46.md` itself.

### Verified, and what could not be

- `npm run typecheck && npm run lint && npm run build && npm run test`: all pass (111 files, 1328
  tests; 1299 after prompt 45). New: `common/schemas/__tests__/home-backdrop.test.ts`,
  `schemas/__tests__/home-backdrop-form.test.ts`, `__tests__/home-backdrop-actions.test.ts` (401
  before parsing, `''` saved as NULL and the `home-backdrop` purge only, 422 for a traversal path and
  for a shipped public path, an unknown key refused, no purge on a failed write); two new cases in
  `home-photo.test.tsx`. `fa-coverage` passes.
- **In a browser** (Chromium 1243, `next dev` :5630, the dev database): `/en` and `/fa`, dark and light,
  at 1280 × 720, 1440 × 900, 1920 × 1080 and 390 × 844 — exactly one backdrop image shown, the
  uploaded one for that theme, loaded, `object-fit: cover`, its box equal to the viewport (16/16).
  `/dashboard/index-cards` in English (LTR) and Persian (RTL) at 360 and 1440: both fields filled
  with the uploads after a reload, the list below the section, no horizontal scroll.
- **Not verified:** Safari and Firefox; a real phone; production (nothing was deployed or migrated).

## The index-card picture drives the hover again (2026-11-02, branch `feat/index-card-hover-uploads`)

The owner: keep prompt 45's hover style, but make its pictures changeable from the index cards in
the dashboard. Chained from prompt 46 (`7d9b1df`). No migration, no CSS change.

- **`ColumnShell`**: a card with an uploaded picture (`card.image`, `/dashboard/index-cards/<id>`)
  renders ONE `.col__photo.col__photo--upload` (`/api/media/<path>` through the optimizer) instead
  of the two theme crops; no theme modifier, so it shows in both themes. Same `fill`, `alt=""`,
  lazy, low priority, `COLUMN_IMAGE_SIZES`; the box, `cover`, fade, frame, sweep and `scale(1.06)`
  rest all come from `.col__photo` / `.col__art`, unchanged. No upload → prompt 45's crops.
  `hoverPicture` is exported.
- **The editor** previews the night crop as the built-in picture (`builtInPicture`, was the unused
  banner) and its copy says what the picture does now and that a tall portrait (~1 : 2.7, at least
  1200 × 3000) crops best. Three strings re-authored in `i18n/fa.ts` (owed a native reader).
  `NAV[].banner` is now unused; files and field kept.
- **The owner should know:** the LIVE `data/kavan.db` already has pictures on projects, design,
  media, about and contact (uploaded in October, alt "."), so after the next deploy those show on
  hover instead of the crops until each is removed in its editor. The dev `kavan.db` has none.
- **Verified:** the full gate (111 files, 1329 tests). `next dev` on a migrated copy of `data/kavan.db`
  with a `docker cp` of the live uploads, Chromium 1243 at 1440 × 900: hovering projects and design
  in both themes showed the upload, loaded, `cover`, 233 × 702 = the whole column, opacity 1.
  Not deployed.

## The front page readable in the light theme (2026-11-03, branch `fix/home-light-theme-contrast`)

The owner: in the light theme the front page's buttons and text could not be read. Cause: the index
kept its white `--photo-*` chrome in both themes, and the day photograph (the owner's upload since
prompt 46, an overcast sky over dark pines and a lake) is near-white at the top and dark below.
Chained from `feat/index-card-hover-uploads`.

- **`globals.css`, light block:** `--photo-t-hi` #111, `--photo-t-md` #222, `--photo-rule`
  `rgba(10,10,10,.32)`, `--photo-text-shadow` a white glow, `--photo-veil` `rgba(247,247,247,.55)`,
  `--photo-lit-text-shadow` (denser white glow). Dark `:root` adds `--photo-veil: transparent` only,
  so the dark theme is unchanged (screenshot checked).
- **`home.css`:** `.home-backdrop::after` paints the veil above both images (folds/hides with the
  backdrop); a lit column's title in the light theme takes `--photo-lit-text-shadow` (its picture is
  unveiled); the light theme keeps its own black logo tile on the index (the cream one vanished).
- **Why 55%:** a paper veil at 0.55 over pure black is sRGB 136 (L ≈ 0.25), so #111 clears ~5.3:1
  and #222 ~4.5:1 on ANY pixel of ANY day upload, before the halo.
- **Verified:** gate 111 files / 1329 tests; Chromium 1243, `next dev` on a copy of the live data,
  `/en` + `/fa` at 1440 × 900 and 390 × 844 light, `/en` dark, `/en/projects` light, hover on an
  upload in light.

## Deviations from the architecture playbook

Each is deliberate. Re-enable conditions are stated so the next agent does not "fix" them.

- **No MSW / no `src/mocks/` front-db** (skips A14). This app's SQLite database _is_ its
  own local data source, so a seeded dev database gives the same standalone-run property
  MSW would. Re-enable if an external HTTP backend is ever introduced.
- **No Storybook** (skips the workshop half of A12 and the `build-storybook` CI step).
  Deferred under a two-day delivery deadline, not rejected. `eslint-plugin-storybook` is
  therefore absent, and its import and spread are deleted from `eslint.config.mjs` — a
  config referencing an uninstalled plugin cannot load at all. Re-enable when the `ds/`
  tier is stable and there is time for a11y stories.

  **OUTSTANDING (owed, not waived):** `references/02-design-system.md` §7 requires a story per
  `ds/` control, one per meaningful state. Prompt 3 shipped nine `ds/` controls with **no**
  stories. What is NOT owed is the accessibility gate — a Storybook a11y panel was never the
  gate anyway, and every `ds/` control has a real `jest-axe` test in `npm run test` today,
  plus a `direction.test.tsx` covering `dir="rtl"`. When Storybook lands, the stories to
  write are: Button, Input, Textarea, Select, Checkbox, Table, Dialog, Field, Label.

- **`db → repository → service` replaces the HTTP transport ring** (A8's
  `http → api-client → services`). Landed in prompt 2 — see **The data layer** above.
  There is no backend to talk to and no wire response to zod-parse; the ring's invariants
  still hold, one layer lower. This is why `common/constants/api.ts` exports no `API_URL`
  and `common/config/env.ts` declares no API origin.
- **A single signed HttpOnly cookie replaces A9's three-legged JWT rotation.** Landed in
  prompt 6 — see **Auth and the dashboard** below. There is one admin and no user table, so
  there is no refresh token to rotate and no session ring to single-flight. Re-enable the
  full ring only if multi-user auth arrives.
- **No production error tracker.** `common/observability/dev-log.ts` stays dev-only; its
  three reporting call sites report nowhere. Reason and re-enable condition are in that
  file.
- **`legacy/` was a temporary reference and is now gone.** Landed in prompt 7 — see
  "Deleting `legacy/`" above. It was never part of the running application; every prompt
  that needed it ported the value it needed into `src/` or into `scripts/seed.ts` (itself
  deleted alongside it) and read the rest with eyes only. Nothing to re-enable; the content
  lives in the database and the code lives in `src/`, permanently.
- **CI seeds a minimal fixture, not real content** (`scripts/ci-fixture.ts`, prompt 7).
  Cache Components requires every `generateStaticParams` to return at least one result, so
  CI's throwaway database needs SOME rows in `projects`/`design_works`/`media` before
  `npm run build` will succeed — but the one thing that used to provide rows,
  `scripts/seed.ts`, is deleted along with its sole data source. The fixture script writes
  one minimal, clearly-fake row per table through the same repositories the app uses. Not a
  gap: it exists to satisfy a build-time constraint, not to stand in for real data anywhere
  a person would see it.

## Bans

- **Nothing under `src/` imports anything under `legacy/`.** `legacy/` is the original
  static site, kept byte-for-byte as a read-only reference and **deleted in prompt 7**.
  Read it with your eyes; port values deliberately. Lint enforces this.
- **Do not edit, reformat or "clean up" anything under `legacy/`.** It is the record of
  how the original site worked, and later prompts read it expecting it unchanged.
- No `any`. Use `unknown` plus a type guard, or parse with a schema — `any` disables
  checking transitively for everything downstream.
- No colour, radius, duration or z-index literal in a component. If a token is genuinely
  missing, add it to `src/app/globals.css`; never inline the hex.
- No suppression: `typescript.ignoreBuildErrors`, `eslint.ignoreDuringBuilds`,
  `git commit/push --no-verify`, file-level or blanket `eslint-disable`, `.skip` on a test
  you just broke. A narrow, single-rule, one-line disable naming the false positive is the
  only sanctioned escape hatch.
- No new dependency for something `common/` or the design system already does; check
  first, and say what you checked. Prompt 10 added image uploads with none: the byte sniff,
  the dimension read, the drop zone and the progress bar are all platform APIs.
  **Prompt 16 is the second: `yet-another-react-lightbox`**, added at the explicit request of
  the site's owner. What was checked: nothing in `common/` or the design system opens an
  image larger, `ds/Dialog` is a form dialog with no slide model, swipe or arrow-key protocol,
  and the platform's only "bigger image" is opening the file in a new tab. It is reached from
  exactly one folder, `common/components/lightbox/`. See "The lightbox, the tab switch and
  the dashboard's sideways scroll (prompt 16)".

  **Prompt 26 is the third: `media-chrome` 4.19.2**, the owner's choice for playing a media
  entry's videos. What was checked: nothing in `common/` or the design system plays video; a
  bare `<video controls>` works with no dependency, but its controls are drawn by each browser,
  differ between Chrome, Safari and Firefox, and cannot take the site's tokens; media-chrome
  WRAPS the native element rather than replacing it, so the browser still does all the
  loading, buffering and seeking — the requirement; and the owner chose it over Vidstack (1.x
  only on npm's `next` tag), Plyr (`plyr-react` last published 2025) and native controls. Its
  one dependency is `ce-la-react` 0.3.2, which declares `react: >=17.0.0` — React 19.2.8
  satisfies it with no override — and `npm run build` (server rendering included) is clean
  under Next 16.3. It ships no Persian
  translation. It is reached from exactly one folder, `common/components/video/`. See "Videos
  on media entries (prompt 26)".

  **Prompt 27 is the fourth: `react-pdf` 11.0.0**, the owner's choice for drawing a design
  work's PDF in place. It brings `pdfjs-dist` 6.3.289 (Mozilla's pdf.js) as its one real
  dependency, and pdfjs-dist brings `@napi-rs/canvas` as an OPTIONAL one for rendering in Node,
  which nothing here does. What was checked: nothing in `common/` or the design system renders a
  PDF; the platform's built-in viewer (`<iframe>` / `<object>`) is inconsistent — iOS Safari
  shows the first page only, Android usually offers a download instead — and cannot take the
  site's tokens; and the owner chose react-pdf over it and over EmbedPDF (PDFium compiled to
  WebAssembly, much heavier). Its peers are React 19 and react-dom 19 — 19.2.8 satisfies them
  with no override — and pdfjs-dist declares `node: >=22.13.0 || >=24`, which the Dockerfile's
  `node:24-alpine` and the dev machine's Node 24.21 meet. `npm run build` is clean under Next
  16.3 with Turbopack, which emits the pdf.js worker as a same-origin asset. It is reached from
  exactly one folder, `common/components/pdf/`, loaded client-side only through `next/dynamic`
  with `ssr: false`, and its static files are copied into `public/pdfjs/` by a script rather
  than fetched from a CDN. See "A PDF on design works (prompt 27)".

  **Prompt 11 is the first deliberate exception on record** — `@dnd-kit/*`, added at the request
  of the person who uses the tool, after checking that what `common/` and the design system
  provided was the arrow control it replaces and that the platform has no keyboard-capable drag
  primitive at all. See "Drag-and-drop reordering (prompt 11)" for what was checked and against
  which installed versions. The rule is not repealed: the next dependency needs the same
  argument made in the same detail.

- **Never add a key to a stored JSON object without making the read schema tolerate its
  ABSENCE.** Every row already in the database predates it, `jsonArray` degrades an
  item-schema failure to `[]` on purpose, and the result is a section of a page silently
  disappearing with all four gate commands green. It has now happened twice — `studio.awards`
  in prompt 5, `studio.founders` in prompt 10. Use `embeddedImagePath` /`embeddedImageAlt` in
  `common/schemas/image.ts` as the pattern.

  **The same applies to a whole COLUMN added to a table that already has rows.** An
  `ALTER TABLE ... ADD COLUMN` with no default leaves NULL on every existing row, so a JSON
  column declared with a leaf that rejects NULL blanks its section on the very first read.
  Prompt 14 added `gallery_en` / `gallery_fa` to three more tables and pinned the tolerance
  per table, by name, in `common/schemas/__tests__/image.test.ts` — an abstract test of
  `galleryColumn` would not have caught a single column declared wrong.

<!-- project-analyzer:start -->

## Project stack

`project-info.json` at the repository root is the generated description of this project's
stack: ecosystems, frameworks, every dependency with its resolved version, the tooling, and the
commands to run. **Read it at the start of every session, before searching for the stack by
hand.** The `summary`, `frameworks` and `commands` blocks are first in the file, so
`sed -n '1,60p' project-info.json` is usually enough.

Refresh it after adding, removing or upgrading a package — this costs no tokens:

```bash
python3 .claude/scripts/update-project-info.py
```

`--check` exits non-zero when the file is stale, which makes it usable in CI or a pre-commit
hook. The `analysis` block is written by a model and preserved across refreshes; everything else
is regenerated from the manifests. Re-run the `project-analyzer` skill only when the project's
architecture changes, never for a routine dependency bump.
<!-- project-analyzer:end -->
