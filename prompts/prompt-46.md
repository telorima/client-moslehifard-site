# The front page's background photograph, uploadable from the index-cards dashboard

**Prompt 46**

The owner wants to change the front page's background photograph from the dashboard rather than by replacing files in `public/home/`. This prompt adds a "Front page background" section to `/dashboard/index-cards`, with one upload for the dark theme (night) and one for the light theme (day), backed by a new singleton table. The front page then shows the uploaded pictures and falls back to the shipped WebP files when nothing has been uploaded. Finally, the owner's two new photographs are uploaded through that new section and saved in the dev database.

---

## Prompt 46 — A dashboard upload for the front page's day and night backdrops, filled with the owner's two photographs

- **Model:** Opus 5 · high
- **Branch:** `prompt-46-home-backdrop-upload`
- [ ] Sent

New table and migration 0014, its schema/repository/service, a Server Action and form in the dashboard module, a section on the index-cards screen, `HomeBackdrop` reading the upload with the shipped files as fallback. Then the two photographs in `design/home/owner-backdrop-{day,night}.*` are uploaded through the new form on a dev server and saved.

````text
0. BRANCH

Work on a new branch: prompt-46-home-backdrop-upload. Create it and switch to it before you change anything. Branch it from prompt-45-index-row-column-hover-art, which should be the checked-out branch (tip 2ee006b or later). Prompts 41 to 45 are finished but not merged into main, and this prompt builds on them. If a different branch is checked out, or the tree has tracked changes, stop and say so.

You run as root. Git works in this folder as root because it is in the global safe.directory list. Do not su to another user and do not chown anything.

Some untracked files in the working tree belong to other people or are inputs only: landing.jpg, landing_Idea.jpg, landing_night.jpg, prompts/prompt-41-42.html, prompts/prompt-43.md, prompts/prompt-44.md, prompts/prompt-45.md, prompts/prompt-46.md, uploads-docker-20260923-130019.zip, and the two owner photographs design/home/owner-backdrop-day.jpg and design/home/owner-backdrop-night.png. Do not stage, commit, move or delete any of them. The two photographs are the input for step 4.9; they become uploads, not repository files.

1. READ FIRST

AGENTS.md is about 770 KB, so do not read it whole. Run grep -n '^#\{1,3\} ' AGENTS.md, then use sed -n to read only these sections:
- "Architecture", "Verification", "Project decisions" (the top of the file, about lines 1-170), "The data layer (prompt 2)" including "The eight tables …" and "Cache tags — the complete list", and "Bans" (about line 10316).
- "The about editor and the co-founders (prompt 35)" (about lines 7473-7600). It is the exact pattern this prompt repeats: a singleton table pinned by CHECK (id = 1), a migration with no INSERT, a tolerant read schema, a strict write schema, an UPSERT repository, a cached service with one tag, a form whose shipped-file fallback is shown with ImageUploadField's fallbackPreview, and a one-tag purge in the action.
- "The front page on the photograph (prompt 41)", 41.1 only, and "A backdrop per theme, full-width index rows with the old hover, WebP in public/ (prompt 44)", 44.1 only (about lines 9741-9780). They say why HomeBackdrop renders two images, why both are preloaded and why it must stay a sibling of ColumnShell.
- "The mock's title row over five columns …(prompt 45)", the "45.3 — the generated pictures" and "The decisions" subsections only (about lines 10097-10230).

Then read the matching guides in .claude/skills/nextjs-app-architecture/references/, starting from its index: Server Actions and mutations (04), forms (07), the data layer and caching (Cache Components: 'use cache', cacheLife, cacheTag, updateTag), and next/image.

Then read these files:
- src/common/components/layout/HomeBackdrop.tsx (whole, 60 lines). NIGHT_SRC '/home/landing-night.webp' and DAY_SRC '/home/landing.webp' are constants at :36-37; both next/image elements are fill, sizes="100vw", preload, alt="".
- src/app/[locale]/(site)/page.tsx (whole, 50 lines). It reads listIndexCards(locale) and renders <HomeBackdrop /> with no props at :35.
- src/common/styles/home.css: only the backdrop block (about :38-63), which shows .home-backdrop__img--night by default and --day under html[data-theme='light']. You do not change it.
- The about singleton, all of it: src/common/services/schema.ts (the `about` table and the `indexCards` table), drizzle/0013_about.sql, src/common/schemas/about.ts, src/common/services/about-repository.ts, src/common/services/about-service.ts, src/common/services/cache-tags.ts (indexCards at :66, about at :87), src/modules/dashboard/actions/about-actions.ts, src/modules/dashboard/schemas/about-form.ts, src/modules/dashboard/components/AboutForm.tsx, src/app/(dashboard)/dashboard/(shell)/about/page.tsx, and their tests (src/common/schemas/__tests__/about.test.ts, src/modules/dashboard/__tests__/about-actions.test.ts).
- The index-cards dashboard: src/app/(dashboard)/dashboard/(shell)/index-cards/page.tsx (47 lines), src/modules/dashboard/components/IndexCardListScreen.tsx (106 lines), src/modules/dashboard/components/IndexCardForm.tsx (it uses RecordForm + ImageUploadField with fallbackPreview at about :150), src/modules/dashboard/index.ts (the barrel), src/modules/dashboard/lib/areas.ts (the index-cards entry's summary).
- src/modules/dashboard/schemas/image.ts (imagePathField, toNullablePath), src/common/schemas/image.ts (imagePath at :47), src/common/constants/uploads.ts (STORED_IMAGE_PATH_PATTERN at :173, MEDIA_URL_PREFIX and mediaUrl() at :88-91, MAX_UPLOAD_BYTES 8 MB, MAX_IMAGE_DIMENSION 12000).
- src/modules/dashboard/components/ImageUploadField.tsx (props at :70-100, fallbackPreview at :92) and RecordForm.tsx (allowPristine at :77).
- src/app/api/uploads/route.ts (raw-bytes POST, session-gated) and src/app/api/session/route.ts (POST { password } returns the session cookie). You need both for step 4.9's fallback.
- src/modules/dashboard/__tests__/schema-agreement.test.ts, to see what it asserts about every form/submission schema pair, so the new pair joins it.
- src/common/components/layout/ColumnShell.tsx:120-160, only to see how a stored upload is turned into a next/image src with mediaUrl().
- next.config.ts:30-95 (mediaRemotePatterns), so you know /api/media URLs are allowed for next/image.

2. GOAL

When this is done:

(a) There is a thirteenth table, `home_backdrop`: a singleton pinned by CHECK (id = 1), with `night_image` and `day_image` (nullable upload paths, the same column type as about.portrait_image), plus created_at / updated_at. Migration drizzle/0014_home_backdrop.sql is generated with npm run db:generate -- --name home_backdrop and is exactly one CREATE TABLE with no INSERT. No row is seeded by the migration.

(b) The front page (/en and /fa, both themes) shows the uploaded night picture in the dark theme and the uploaded day picture in the light theme. Each theme falls back INDEPENDENTLY to its shipped file (/home/landing-night.webp, /home/landing.webp) when its column is NULL, when the row does not exist, or when the stored path fails the upload path pattern. With no row the rendered HTML of the backdrop is identical to today's. Everything else HomeBackdrop does stays: two images, fill, sizes="100vw", preload on both, alt="", the same class names, rendered by the index page only as a sibling of ColumnShell.

(c) /dashboard/index-cards has a new section ABOVE the five-card list, titled "Front page background", with two ImageUploadFields — "Night picture (dark theme)" and "Day picture (light theme)" — each showing the shipped file through fallbackPreview while it is empty ("Built-in photograph — shown until you upload one", the wording prompt 35 used for the portrait), a Save button, and the usual RecordForm result region. Clearing a field and saving returns that theme to its shipped file. A save purges ONE cache tag and the front page shows the new picture on the next request.

(d) The owner's two photographs are stored as uploads in the dev upload store (UPLOAD_DIR from .env.local, i.e. ./uploads) and saved in the dev database (./kavan.db) through that new section: design/home/owner-backdrop-day.jpg (2660 × 2000 JPEG, a cloudy daytime view of the glass A-frame houses on the lake) as the DAY picture, and design/home/owner-backdrop-night.png (1184 × 864 PNG, the same scene at dusk with the houses lit) as the NIGHT picture. Opening /dashboard/index-cards afterwards shows both fields filled with those uploads, not the fallback previews.

Done properly means: app → modules → common layering as eslint.config.mjs enforces it; the dashboard reaches the new service only through common/services and its own module files through the barrel; reads parsed once in the repository; no `any`; every colour, spacing and radius through existing tokens and dashboard utilities; the client boundary only on the form leaf; no inline styles.

3. SCOPE

In scope:
- src/common/services/schema.ts (the new table), drizzle/0014_home_backdrop.sql and drizzle/meta (generated), src/common/schemas/home-backdrop.ts (+ test), src/common/services/home-backdrop-repository.ts and home-backdrop-service.ts, src/common/services/cache-tags.ts (one new tag, homeBackdrop: 'home-backdrop').
- src/common/components/layout/HomeBackdrop.tsx (takes the two srcs as props) and src/app/[locale]/(site)/page.tsx (reads the service, passes them).
- src/modules/dashboard: schemas/home-backdrop-form.ts (+ test), actions/home-backdrop-actions.ts (+ test), components/HomeBackdropForm.tsx, the barrel index.ts, the Persian dashboard catalog i18n/fa.ts for every new string (the fa-coverage test will demand it), and lib/areas.ts (the index-cards summary may mention the background; one sentence).
- src/app/(dashboard)/dashboard/(shell)/index-cards/page.tsx and IndexCardListScreen.tsx (render the new section above the list).
- The dev database ./kavan.db (migrated, after a backup) and the dev upload store ./uploads (the two uploads).
- AGENTS.md (a new prompt 46 section and the table count line).

Out of scope — do not touch, and stop and say so if one blocks you:
- The five hover pictures in public/home/hover/ and scripts/make-home-hover.mjs. They were cut from the shipped photographs (prompt 45, 45.3) and will no longer be crops of the uploaded backdrop. Do not regenerate them and do not make them dynamic; record it for the owner (step 5).
- home.css, route.css, shell.css, globals.css, shell.ts and the rail/fold motion. The wrapper .home-backdrop that shell.ts folds must keep its class and structure.
- The five index-card editors (/dashboard/index-cards/<section>), their schema, their action and their table.
- The production database data/kavan.db, the production docker volume `uploads`, the running container kavan_studio, and any build/up of production. Prompts 30 and 35 left production migrations to the owner; do the same.
- public/home/landing.webp and landing-night.webp: they stay as the fallback, byte for byte.
- No new npm dependency.

4. SPECIFICS

4.1 The table. In src/common/services/schema.ts add `homeBackdrop` = sqliteTable('home_backdrop', …) shaped exactly like `about`'s id/CHECK/timestamps, with night_image and day_image as nullable text. Run npm run db:generate -- --name home_backdrop and confirm drizzle/0014_home_backdrop.sql is one CREATE TABLE and nothing else. Back up the dev database first (cp -p kavan.db kavan.db.bak-before-prompt-46), then npm run db:migrate, and confirm __drizzle_migrations gained one row.

4.2 The contracts, src/common/schemas/home-backdrop.ts. Read: homeBackdropRowSchema with nightImage / dayImage as `imagePath` (src/common/schemas/image.ts:47 — NULL, absent and a non-upload path all read as null) and the two dates. Write: homeBackdropWriteSchema, a z.strictObject({ nightImage, dayImage }) of imagePathWrite. A locale-free mapper is enough — the picture has no alt text because it is decorative (alt="" today), so do NOT add alt columns or the requireAltWithImage rule; say why in the file header. Test: NULL, absent and junk paths read as null; the write schema refuses an unknown key and a non-upload path.

4.3 Repository and service. home-backdrop-repository.ts: get() returns the parsed row or null; upsert(input) inserts id 1 or updates it (index-card-repository's / about-repository's onConflictDoUpdate pattern), sets updatedAt, returns the parsed row. home-backdrop-service.ts: getHomeBackdrop() — 'use cache', cacheLife('max'), cacheTag(CACHE_TAGS.homeBackdrop) — returns { nightImage: string | null, dayImage: string | null } (all null with no row); getHomeBackdropRow() uncached for the dashboard; updateHomeBackdrop(input). Every file starts with import 'server-only'. Add homeBackdrop: 'home-backdrop' to cache-tags.ts with a comment in the style of its neighbours, and add it to the "Cache tags — the complete list" in AGENTS.md.

4.4 The front page. HomeBackdrop.tsx takes props { nightSrc: string; daySrc: string }. Keep NIGHT_SRC and DAY_SRC as exported fallbacks (rename to SHIPPED_NIGHT_SRC / SHIPPED_DAY_SRC if you like) and update the header comment: the source is now the upload, else the shipped file, per theme. In (site)/page.tsx call getHomeBackdrop() beside listIndexCards and pass nightSrc = backdrop.nightImage ? mediaUrl(backdrop.nightImage) : SHIPPED_NIGHT_SRC, and the same for day. Keep app/ as composition: the fallback choice can live in a tiny pure helper next to HomeBackdrop (e.g. backdropSources(backdrop)) so it is unit-testable. Verify in the browser that an uploaded /api/media src renders through next/image with preload (the head must carry two image preloads, as 44.1 measured) and that a 4:3 day picture and a 1.37:1 night picture both cover the viewport with object-fit: cover at 1280 × 720, 1440 × 900, 1920 × 1080 and 390 × 844.

4.5 The form contract, src/modules/dashboard/schemas/home-backdrop-form.ts. Form schema { nightImage: imagePathField, dayImage: imagePathField } (strings, '' for none); EMPTY values; toHomeBackdropFormValues(row) (null → ''); submission schema as a z.strictObject of the same two fields; toHomeBackdropColumns() using toNullablePath. No sectionId, no alt. Add the pair to whatever schema-agreement.test.ts enumerates. Test the round trip and that '' saves as NULL.

4.6 The action, src/modules/dashboard/actions/home-backdrop-actions.ts: 'use server'; updateHomeBackdropAction(input: unknown) — readSession() first and 401 if not valid, safeParse and 422 with z.flattenError(...).fieldErrors, toActionResult(() => updateHomeBackdrop(...)), then updateTag(CACHE_TAGS.homeBackdrop) only, and { ok: true, data: undefined }. Copy about-actions.ts's shape. Test it like about-actions.test.ts: 401 without a session, 422 on a bad path, one tag purged on success.

4.7 The form, src/modules/dashboard/components/HomeBackdropForm.tsx ('use client'): RecordForm + two ImageUploadField<HomeBackdropFormValues>, the night field first (the dark theme is the site's default), each with fallbackPreview pointing at the shipped file and the label "Built-in photograph — shown until you upload one". allowPristine when there is no row, as AboutForm does. A one-line description under the heading: "The photograph behind the front page. One for each theme; an empty field shows the built-in photograph." Every new English string gets its Persian in src/modules/dashboard/i18n/fa.ts — write it yourself and record the new strings under "New strings — authored Persian, owed a native reader" in your AGENTS.md section, as earlier prompts did. Export the form (and its props type) through src/modules/dashboard/index.ts.

4.8 The screen. In src/app/(dashboard)/dashboard/(shell)/index-cards/page.tsx read getHomeBackdropRow() beside listIndexCardRows() and pass it down. In IndexCardListScreen.tsx render, between the header and the <ul> of cards, a <section aria-labelledby=…> with an <h2> "Front page background" in the same type scale the screen's header uses one step down, then <HomeBackdropForm row={…} />. Keep the list below exactly as it is. Update the screen header's explanatory sentence only if it now says something false. Check it at 360px and 1440px in both dashboard languages (the dashboard switches to RTL in Persian).

4.9 Fill it with the owner's photographs. Start a dev server on a free port that is not 3000 or 3005 (both are taken by Docker): npx next dev --port 5630. Log in at /dashboard/login with ADMIN_PASSWORD from .env.local (read it from the file; never print it in your report or in AGENTS.md). Then, preferably with headless Chromium through Playwright (the visual-compare skill at /root/Chats/.claude/skills/visual-compare already drives one), open /dashboard/index-cards, set the Night field's file input to design/home/owner-backdrop-night.png and the Day field's to design/home/owner-backdrop-day.jpg, wait for both uploads to finish, press Save and wait for the success message. If driving the UI is impossible, say why and fall back to: POST /api/session with the password to get the cookie, POST each file's raw bytes to /api/uploads with that cookie to get each stored path, then call the action's code path with those two paths (a short tsx script using the service, run with the same env flags as npm run db:migrate) — and say in the report that the form was not used. Either way, confirm afterwards: SELECT * FROM home_backdrop in ./kavan.db shows row 1 with two paths matching STORED_IMAGE_PATH_PATTERN; both files exist under ./uploads; reloading /dashboard/index-cards shows both fields filled with the uploads; /en and /fa show the night photograph in the dark theme and the day photograph in the light theme; and nothing else changed (the five index cards' rows are untouched). Stop the dev server when done.

5. DECISIONS

Assumptions made when this prompt was written (if one is wrong, stop and say so before building):
- design/home/owner-backdrop-day.jpg is the light-theme picture and design/home/owner-backdrop-night.png the dark-theme one. This was judged from the images themselves (overcast daylight, mean RGB about 150; dusk with lit windows, mean RGB about 75), matching the existing pairing of a night picture in the dark theme and a day picture in the light theme.
- "Upload the main page background image in the index card section" means a section on the /dashboard/index-cards screen itself, not a sixth card editor and not a new dashboard area in areas.ts.
- Both files are under the upload limits (3.76 MB and 2.12 MB < 8 MB; 2660 px < 12000 px), so no resizing is needed before upload; the image optimizer serves resized copies.
- "Put those to uploaded images" means the DEV environment (./uploads, ./kavan.db). Production is not touched (see Scope).

Open decisions — do not resolve these silently; take the recommendation unless you find a reason not to, and record whichever you choose in AGENTS.md:
- The hover pictures (public/home/hover/*) are crops of the SHIPPED photographs and will not match the uploaded scene. Recommended: leave them, and tell the owner in the AGENTS.md "The owner should know" list and in your final report that re-cutting them from the new photographs is a separate request (scripts/make-home-hover.mjs would need the new files as its sources).
- A separate table vs. two columns on an existing table. Recommended: the separate singleton `home_backdrop` (the about precedent; index_cards is keyed by section and has no row for "the whole page").
- The section's position: above the five-card list (recommended — it is the largest thing on the front page), or below it.

6. ARCHITECTURE NON-NEGOTIABLES

- app → modules → common, one way; no cross-module imports; modules through their index.ts barrel only.
- src/common/services/db.ts is the only file that opens a connection; every data-layer file starts with import 'server-only'; a row is parsed in exactly one place, its repository; types come from z.infer.
- Content services use cacheLife('max') and are purged by updateTag in the action — never a timer.
- Every write goes through a Server Action that checks the session first and re-validates with a strict submission schema.
- Forms through RecordForm and the existing field primitives (ImageUploadField). No hand-rolled submit handler, no second uploader.
- Migrations are generated and committed to drizzle/. drizzle-kit push is not the deploy path.
- No `any`. No ignoreBuildErrors / ignoreDuringBuilds / --no-verify / blanket eslint-disable / .skip.
- No colour, radius, duration or z-index literal in a component; use the tokens.
- Reuse what exists; extend a primitive rather than forking it. No new dependency.
- Every link resolves to a real page.

7. VERIFICATION

npm run typecheck && npm run lint && npm run build && npm run test

All four pass, or the change is not done.

Then the manual checks of 4.4, 4.8 and 4.9, and also: with the home_backdrop row deleted from a COPY of the dev database (never the real one), the front page renders exactly the shipped files (compare the backdrop's HTML with the prompt-45 branch). Report anything you could not verify, and why.

8. THEN

1. Update AGENTS.md: a new section "The front page background, uploadable (prompt 46)" placed after prompt 45's section and before "Deviations from the architecture playbook", in the style of prompt 35's (a file table, the table and migration, the fallback rule, the decisions with the owner's words: "creating a section in dashboard to upload the main page background image in index card section in dashboard … put those to uploaded images and then fill out the image in the input"), the owner's production steps (back up data/kavan.db to data/kavan.db.bak-before-prompt-46, build and up as prompt 35 lists, then upload the two photographs through /dashboard/index-cards on the live site — production was NOT migrated or filled here), the hover-picture note, and the new Persian strings. Update the tables heading/count line and the table list with home_backdrop, and the cache-tags list.
2. Switch to Sonnet at medium effort and commit the work following the git-flow skill (.claude/skills/git-flow) — one logical change per commit (e.g. the data layer and migration; the front page reading it; the dashboard section; the AGENTS.md record), type(scope) subjects, why-first bodies. The branch is already prompt-46-home-backdrop-upload from step 0: commit onto it, and do not let git-flow create or rename a branch. Never commit to main. Do not commit kavan.db, its backup, ./uploads or the two owner photographs.

Work on a new branch: prompt-46-home-backdrop-upload. Create and switch to it before making any changes.
````

---

> Send after prompt 45 is finished and `prompt-45-index-row-column-hover-art` is checked out with a clean tracked tree; the two owner photographs must be in `design/home/`.
