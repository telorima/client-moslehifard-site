# No masthead dots, every photograph full width at its own shape on phones

**Prompt 40**

Three owner-reported follow-ups to prompt 39, landed in one session. The section pages lose their four masthead dots, but the travelling bar and its motion stay. In production every detail page's photograph sizes are baked in as "unknown" at build time, so photographs sit in fixed 3:2 and 4:3 boxes. That gets fixed, and an unknown size no longer means a fixed box. On phones, every photograph on the site becomes the full column width at its own shape, with no crop, no bars and no background. That covers list cards, tiles, galleries, detail plates, the team and the co-founders.

---

## Prompt 40 — Hide the section dots, fix the baked-in image sizes, full-width photographs on phones

- **Model:** Opus 5 · high
- **Branch:** `prompt-40-no-dots-full-width-photos`
- [ ] Sent

This covers marks.ts and the mark CSS, the image-size caching in the content services, the size-unknown branches of CardPlate, DetailPlates, GalleryBand and AboutScreen, the phone rules for cards, tiles, plates, the gallery and the team in route.css, tests, and the AGENTS.md record. There is no migration and no new dependency.

````text
0. BRANCH

Work on a new branch: prompt-40-no-dots-full-width-photos. Create and switch to it before making any changes. Branch it from prompt-39-section-dots-image-frames-vazirmatn, which is the checked-out branch (tip 87e9938). Prompts 38 and 39 are finished but not merged into main, and this prompt builds on both. If the checked-out branch is not prompt-39-section-dots-image-frames-vazirmatn, stop and say so.

You run as root. Git works in this folder as root because it is in the global safe.directory list. Do not su to another user and do not chown anything.

The working tree has untracked files that are not yours: data-dev/, prompts/prompt-25-27.html, prompts/prompt-28-30.html, prompts/prompt-31.md, prompts/prompt-32-36.html, prompts/prompt-37.md, prompts/prompt-38.md, prompts/prompt-39.md, prompts/prompt-40.md and uploads-docker-20260923-130019.zip. Do not stage, commit, move or delete them.

1. READ FIRST

AGENTS.md is about 650 KB. Do not read it whole. Run grep -n '^#\{1,3\} ' AGENTS.md, then use sed -n to read only these sections:
- "Architecture" (line 16), "Verification", "Bans".
- "Pargar's margins, two-up cards and true aspect ratios (prompt 18)", around line 3964. It explains withImageSizes, --ar and the size-unknown fallback frames.
- "Index cards, Morabba, the primary grey and single-button toggles (prompt 20)", section 20.5 (the portrait card crop).
- "Pargar's tiles on /design and /media (prompt 25)", around line 5599 (the square tile crop).
- "The about editor and the co-founders (prompt 35)" and the prompt 38 section's 38.6 (the co-founders' 2:3 frame).
- "Section dots, frameless photographs and Vazirmatn (prompt 39)", the last prompt section: 39.1 (the dots) and 39.2 (the frames, including its list of UNMEASURED FRAMES).

Then read the matching guides in .claude/skills/nextjs-app-architecture/references/, starting from its index. Read node_modules/next/dist/docs/01-app/02-guides/how-revalidation-works.md and grep node_modules/next/dist/docs for cacheLife, to learn how this Next version treats a cacheLife call made conditionally inside a 'use cache' function. Load the responsive-contract skill (/root/Chats/.claude/skills/responsive-contract) for the phone rules.

Then read these files:
- src/common/lib/motion/marks.ts (whole file; markTargets returns an opacity per mark since prompt 39, :72-98), src/common/lib/motion/__tests__/marks.test.ts, src/common/components/layout/MarkStepper.tsx and its test, src/common/lib/motion/shell.ts:300-325 and :650-675, and src/common/styles/route.css:520-540 (the mark rules).
- src/common/services/image-sizes.ts (whole file), and readStoredImageSize in src/common/services/upload-store.ts:450-470.
- Every 'use cache' function that calls withImageSizes / withCoverSizes: src/common/services/project-service.ts (:75, :103, :157), design-work-service.ts, media-service.ts, team-member-service.ts and about-service.ts (:28-37).
- Dockerfile:25-50 (the build stage prerenders with UPLOAD_DIR=/data/uploads, which is empty at build time).
- src/common/components/collection/CardPlate.tsx (whole file: the tile branch at :171-195 and the split branches below it), DetailPlates.tsx (:170-285) and GalleryBand.tsx (:95-125).
- src/modules/studio/components/AboutScreen.tsx:160-240 (the team plates and the co-founder figure).
- src/common/styles/route.css: .card__frame > img and --natural / --crop (:620-675), .card (:995), .grid (:972-980), .grid--tiles and .card--tile (:1073-1125, .card__frame--square), .detail__plates / .detail__plate (:705-740), .gband__f / --natural (:766-795), .team__grid / .team__plate / --portrait (:1240-1265), .cofounders / .cofounder__figure (:1300-1335).

2. GOAL

When this is done, these things are true on /en and /fa, in both themes:

(a) No masthead dot shows on any page. The index is unchanged (no marks, prompt 38). On every section page the four inner dots that prompt 39 spread on the column rules are hidden, and the 100% mark stays hidden. The lead mark, the bar at the current column's centre, still shows. It keeps its prompt-39 position, its scale and its motion: it glides 0% → the column's centre as a section opens from the index, and moves between columns on a section change. The masthead layout does not move.

(b) A production build no longer bakes "size unknown" into the photographs. Today the live site (kavan_studio, deployed from prompt 39 on 2026-10-21) serves /en/projects/adib-apartment with <figure class="detail__plate"> and <figure class="gband__f">: no --ar and no --natural. Every detail photograph is the fill/contain fallback, in a fixed 3:2 (one plate) or 4:3 (the gallery) box. At 390 wide a 1.78 landscape sits in a 328×218 box and a portrait in the same box, pillarboxed and much narrower than the column. The cause: the Docker build stage (Dockerfile:35) prerenders with UPLOAD_DIR=/data/uploads, which holds no files at build time. So readStoredImageSize returns null, and the 'use cache' + cacheLife('max') functions keep that null with no timer, until a dashboard save purges the tag. The files are present at runtime (docker exec shows /data/uploads/2026/09/558aea00321cefaba0d1362b33f2695c.webp). After the fix, the first runtime render after a deploy measures the real files, and the frames carry --ar / --natural again.

(c) Even when a size is genuinely unknown (a dev database without its upload volume, or CI's fixture), no photograph sits in a fixed box. It takes its own shape once it loads.

(d) Below 768px (the width .grid already switches to one column at, route.css:977), every content photograph on the site is the full width of its column, at its own aspect ratio. It is not cropped, letterboxed, pillarboxed or stretched, and it has no background around it. That means:
- /projects cards: the image stacks above the text (today it is a half-width thumbnail beside the text, and a portrait is cropped to 4:3 by .card__frame--crop).
- /design and /media tiles: one column, each photograph at its own shape. Today they are 2-up at 390 below 992px and cropped to squares by .card__frame--square; at 390 the frame is 328×328 around a 1.60 photograph.
- Detail plates and gallery photographs.
- The /about team: one column at its own shape. Today it is a 2-column grid of 1:1 cover crops, 158×158 at 390.
- The co-founders: their own shape, not the 2:3 cover crop.
At 768px and wider every layout and crop stays exactly as it is today.

Everything goes through the existing layers and components. Every value is a token, every property is logical, and there is no inline style beyond the existing --x and --ar custom properties.

3. SCOPE

In scope:
- marks.ts, the mark rules in route.css, and the mark tests.
- image-sizes.ts and the 'use cache' functions that call it (only the cache-life handling).
- The size-unknown branches of CardPlate, DetailPlates and GalleryBand, the team and co-founder images in AboutScreen, and their tests.
- The phone rules in route.css for .card, .card__frame and its modifiers, .grid--tiles, .card--tile, .detail__plates, .gband, .team__grid, .team__plate and .cofounders.
- AGENTS.md.

Out of scope:
- Every layout and crop at 768px and wider.
- The viewer (yet-another-react-lightbox): its slides, its thumbnail grid (.lbx-grid__cell keeps its 4:3 cover crop) and its frame.
- The masthead logo, the contact maps and the PDF viewer.
- The index page's column art (hidden below 860px already).
- The images' content. The team member "Test" (/api/media/2026/09/8333eb5d686602dfd70243d88b5935e0.png, 2940×1912) is a film still with black letterbox bars baked into the file, top and bottom. Shown whole at its own shape, those bars will show. That is the file, not a background, and it is fixed by uploading a cropped photo in the dashboard. Do not trim or crop images in code.
- Storing image sizes in the database (a migration). This prompt fixes the caching, not the storage.
- Colours, fonts and every other prompt-38/39 change.
- Deploying. Do not run the edge CLI or ngitool, and do not touch the running container kavan_studio. Do not rebuild its image. The owner deploys after review.

Do not refactor any of these in this pass. If one blocks the work, stop and say so.

4. SPECIFICS

4.1 Hide the dots, keep the bar.
On the live site at 1440, deep-linked /en/about, the marks' computed opacities are [1, 0.85, 0.85, 0.85, 0.85, 0]: the lead bar, four inner dots and the hidden 100% mark. The owner wants the four dots gone and everything else kept.
- marks.ts: with a section open, marks 1 to count − 2 get opacity '0' instead of ''. Keep their x and s exactly as prompt 39 computes them, so the geometry and the tests' positions are unchanged and a later "bring the dots back" is a one-line change. The lead keeps '1', and the 100% mark keeps '0'. The index keeps every mark at '0'.
- CSS backs it for the moments no driver has written yet (the server HTML, and shell.ts destroy() clearing the inline value at :674): .stage.is-open .mark:not(.mark--lead) { opacity: 0 }. Keep .stage.is-open .mark--lead { opacity: 0 } from prompt 39 only if the lead still needs it before hydration (route.css:537-538 explains why it is there). The inline '1' from the drivers outranks it.
- Check preload.ts's intro still skips hidden marks, so nothing flashes on a deep link.
- Update the header comments in marks.ts and MarkStepper.tsx. Strike the prompt-39 sentence about the four inner dots showing (~~…~~) and add "prompt 40: hidden; only the bar shows".
- Tests: marks.test.ts expects the inner marks' opacity '0' (positions unchanged). mark-stepper.test.tsx expects marks 1–4 to be '0' on a section route, the lead '1' and the index all '0'.

4.2 Do not cache an unknown size forever.
- withImageSizes / withCoverSizes run inside each service's 'use cache' + cacheLife('max'). When any picture that has a stored path comes back without a size, that cache entry must not live for 'max'. Recommended: return a flag (for example sizesComplete: boolean) or let the caller check the result, and in that case call cacheLife with a short profile ('minutes', or a custom revalidate of about 60 s) inside the same 'use cache' function. Confirm from node_modules/next/dist/docs how this Next version resolves two cacheLife calls in one scope (the shorter one wins, or the last one). If a conditional cacheLife is not supported, stop and say so before trying another design. Do not drop 'use cache' and do not make the pages dynamic.
- Apply it in every service that sizes images: projects (list, detail and any other caller), design, media, team and about.
- A record with no pictures, or whose files all measured, keeps cacheLife('max') and its tags exactly as today.
- Do NOT copy uploads into the Docker build, and do not change the Dockerfile to fix this. Uploads are runtime data on the volume.
- Prove it the way production hits it: run next build with UPLOAD_DIR pointing at an EMPTY scratch folder and TURSO_DATABASE_URL at a scratch copy of data/kavan.db. Then run next start with UPLOAD_DIR pointing at a scratch copy of the real uploads (docker cp kavan_studio:/data/uploads <scratch>). Within the short revalidate window, /en/projects/adib-apartment must serve <figure class="detail__plate" style="--ar:…"> and gband__f--natural figures. Record the times you measured.
- Tests: an image-sizes or service-level unit test showing that an unmeasured picture selects the short cache life and a fully measured record keeps 'max'. Mock next/cache's cacheLife.

4.3 An unknown size is not a fixed box.
Today, with no size: CardPlate's split branch renders a fixed 4:3 .card__frame with fill + contain, the tile branch a 1:1 cover, DetailPlates a 4:3 / 3:2 plate with fill + contain (:279), GalleryBand a 4:3 .gband__f with fill + contain (:119), and AboutScreen team and co-founder plates with fill + cover.
- On phones (below 768px) a photograph with an unknown size must still end up full width at its own shape. Use next/image without fill, with nominal width and height props (for example 1600 × 1200) and a class that sets width: 100%; height: auto. The browser's aspect-ratio: auto <w>/<h> uses the nominal ratio only until the file loads, then the real one. This needs no client JavaScript. Measure it to confirm, at 390, with the dev database pointed at an EMPTY UPLOAD_DIR so every size is unknown: a portrait's box ratio after load equals its natural ratio.
- Use the same unknown-size rendering at every width where the frame is meant to follow the photograph (detail plates, the gallery, the split card's --natural shape). Where the desktop layout deliberately crops (tiles, the projects --crop, the team, the co-founders at 768px and up), keep the desktop crop and change only the phone rule (4.4).
- Keep the sizes strings (the GalleryBand and DetailPlates headers derive them from the CSS), alt text, the lightbox triggers and their focus outline.

4.4 Phones: every photograph full width at its own shape.
Below 768px (one rule per frame, next to the frame's existing rules, with a comment that points at this section of AGENTS.md):
- .card (route.css:995, a two-column grid of body then frame): one column, frame first and then the body, using grid order or areas, not a source-order change. The frame is the full card width. .card__frame--crop drops the fixed 4:3 and the cover, and shows the whole photograph at its own ratio. Keep the hover transform from prompt 39 if it still makes sense; if it does not, record it.
- .grid--tiles: one column. .card__frame--square: no fixed 1:1 and no cover; the photograph shows at its own ratio. The tile title stays under it.
- .detail__plates: already stacked below 900px. Check that a single portrait plate (the min(100%, 80vh × ratio) cap at :718) is full width below 768px. It is, at 390 × 844, for ratios down to about 0.5; drop the cap on phones only if a measured portrait is narrower than the column.
- .gband: already one column below 700px. Check that it is one column at 700–767px too, or record why not.
- .team__grid: one column. .team__plate and .team__plate--portrait: no fixed ratio and no cover; the photograph shows at its own ratio. The team and co-founder images need their measured sizes (team-member-service and about-service already call withImageSizes) or the 4.3 nominal-size rendering, because fill cannot take its height from the photograph.
- .cofounders: the photograph is full width above the name and the biography.
- No frame on a phone has a background, a border, padding or a fixed aspect-ratio around a photograph. A generated placeholder SVG (a record with no photograph) keeps its own frame ratio; it is a drawing, not a photograph.
- Hover feedback on touch screens is moot, but keep the focus-visible outline on every trigger.

5. DECISIONS

Assumptions made when this prompt was written:
- The owner checked the live site, which runs prompt 39 (the container was recreated at 03:16 on 2026-10-21). "Didn't remove the dots" refers to the four inner dots prompt 39 spread on section pages. "Keep the layout and the motions" means the bar and its glide stay.
- "All the images will be full width" was put to the owner with two options, and they chose: on phones, EVERY image is full width at its own shape, including the /projects cards (stacked), the /design and /media tiles, the team and the co-founders. Desktop is unchanged.
- The "background" the owner sees on /about's team is the Test member's own letterboxed file (black bars inside the PNG), and on detail pages it is the fixed-box fallback from 4.2. If you find a real background colour on any phone frame, remove it and record it.
If an assumption is wrong, stop and say so before building.

Open decisions. Do not resolve these silently. Record what you choose in AGENTS.md:
- The short cache life for an unmeasured record (the recommendation is about 60 s; it costs one file sniff per picture per minute only while sizes are missing).
- The nominal width and height for unknown sizes (the recommendation is 1600 × 1200, the existing fallback's 4:3).
- Whether the projects card on a phone shows the frame above the body (recommended, the way pargar's stacked cards read) or below it.

6. ARCHITECTURE NON-NEGOTIABLES

- app → modules → common. Services stay in common/services, and the size reading stays in upload-store.ts.
- Server components by default; no new client component for image sizing.
- Every colour, size, gap and duration is a token. Logical properties only. No inline style beyond --x and --ar.
- No any. No ignoreBuildErrors / ignoreDuringBuilds / --no-verify. No new npm dependency.
- Reuse what exists: one size helper, one geometry function for both mark drivers, and the existing frames with phone rules added, not new components.
- Never crop or re-encode an uploaded file.
- Every link resolves to a real page. No link changes in this prompt.
- Comments explain why. Superseded comment sentences are struck through (~~…~~), not deleted.

7. VERIFICATION

npm run typecheck && npm run lint && npm run build && npm run test

All four pass, or the change is not done.

Then check it in a browser. Use playwright-core with the cached Chromium at /root/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome. Use scratch copies of data/kavan.db and of the uploads (docker cp kavan_studio:/data/uploads), never the originals. Stop servers by their own pid, never with pkill -f. Use waitUntil 'load' and fixed waits: 'networkidle' never settles on /en/projects.
- The production path from 4.2: build with an empty UPLOAD_DIR, start with the real one, and show --ar / --natural appearing on adib-apartment and partovision-clinic-kelardasht.
- Dots, at 1440 and 1920, /en and /fa, both themes: on /en/about, /en/projects and a detail page, the computed opacities are [1, 0, 0, 0, 0, 0], with the lead bar at the current column's centre. Click index → About → Projects → index: the bar glides, no dot ever shows (sample every 100 ms), and the index ends all 0.
- Phones, at 390 × 844 and 767 × 1024 (isMobile, deviceScaleFactor 2), on /en/projects, /en/design, /en/media, /en/projects/adib-apartment, /en/projects/partovision-clinic-kelardasht, /en/design/test-test, /en/media/aaa, /en/about (open both accordions) and the same pages under /fa: for every content <img>, its box width equals its column's content width (±1px), its box ratio equals its natural ratio (±0.01), object-fit leaves no bars, and no ancestor within three levels has a background, border or padding. Then screenshot /en/projects, /en/design, adib-apartment's gallery and /en/about's team.
- The same pages at 1440: the layouts and crops are unchanged from prompt 39. Compare screenshots before and after.
- Unknown sizes: the dev server with an EMPTY UPLOAD_DIR on adib-apartment at 390. Every photograph is full width at its own ratio after load.
Report anything you could not verify, and why.

8. THEN

1. Update AGENTS.md with a new section, "No section dots, measured sizes after a build, and full-width photographs on phones (prompt 40)", after the prompt 39 section and before "Deviations from the architecture playbook". Include a file table, then 40.1 dots, 40.2 cache life, 40.3 unknown sizes and 40.4 phones, with what was measured before and after and every decision from 5. Add one-line pointers to prompt 40 in 39.1, 39.2's UNMEASURED FRAMES, 20.5 and the prompt 25 tile section where this supersedes them. Do not rewrite them. Say in the record that the Test team member's file has baked-in bars.
2. Switch to Sonnet at medium effort and commit the work following the git-flow skill (.claude/skills/git-flow): one logical change per commit (the dots, the cache life, the unknown-size rendering, the phone rules, the AGENTS.md record), type(scope) subjects from feat|fix|docs|style|refactor|perf|test|chore with a scope, why-first bodies, and body lines of 100 characters or fewer. Keep the Co-Authored-By trailer on every commit. If the git-flow script drops it, amend with git commit --amend --no-edit --trailer "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>". The branch is already prompt-40-no-dots-full-width-photos from step 0: commit onto it, and do not let git-flow create or rename a branch. Do not merge, push or deploy. Never commit to main.

Work on a new branch: prompt-40-no-dots-full-width-photos. Create and switch to it before making any changes.
````

---

> Send while prompt-39-section-dots-image-frames-vazirmatn (tip 87e9938) is checked out. It does not need to be merged.
