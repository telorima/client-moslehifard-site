# A backdrop per theme, the index as full-width rows, WebP in public/

**Prompt 44**

This prompt covers three changes the owner asked for after seeing prompt 43. The front page's photograph follows the theme: the night photograph in dark mode and landing.jpg in light mode. The index stops being prompt 43's single title row with a picture card at its end. It becomes five full-width cards stacked one above the other and separated by horizontal hairlines. Hovering a card shows that section's picture inside it, with the same reveal as before prompt 43. Every raster image in public/ is converted to compressed WebP.

---

## Prompt 44 — Theme backdrops, full-width index rows with the old hover, WebP public images

- **Model:** Opus 5 · high
- **Branch:** `prompt-44-theme-backdrop-rows-webp`
- [ ] Sent

Files touched: HomeBackdrop, ColumnShell, home.css, route.css (comments and the phone rule), globals.css tokens, shell.ts and its tests, i18n.css (only if needed), the visual-compare jobs, a new WebP conversion script, every reference to a public/ image, and AGENTS.md. There is no migration and no new dependency.

````text
0. BRANCH

Work on a new branch: prompt-44-theme-backdrop-rows-webp. Create it and switch to it before you change anything. Branch it from prompt-43-index-row-picture-card-rail, which should be the checked-out branch (tip b28233f). Prompts 41, 42 and 43 are finished but not merged into main, and this prompt builds on all three. If a different branch is checked out, stop and say so.

You run as root. Git works in this folder as root because the folder is in the global safe.directory list. Do not su to another user and do not chown anything.

Some untracked files in the working tree belong to other people: landing.jpg, landing_Idea.jpg, landing_night.jpg, prompts/prompt-41-42.html, prompts/prompt-43.md, prompts/prompt-44.md and uploads-docker-20260923-130019.zip. Do not stage, commit, move or delete any of them. landing_night.jpg (1280 × 720, at the repo root) is the owner's night photograph. Read it as a source in step 4.1 and leave the file where it is.

1. READ FIRST

AGENTS.md is about 700 KB, so do not read it whole. Run grep -n '^#\{1,3\} ' AGENTS.md, then use sed -n to read only these sections:
- "Architecture", "Verification" and "Bans".
- "The art, motion and component layers (prompt 3)": only the part "What changed in the shell port, and why". shell.ts is the most delicate file in the repo.
- "The front page on the photograph (prompt 41)", whole.
- "The card reveal: the background's own slice with a glass sweep (prompt 42)", whole. Its hover is the one this prompt brings back.
- "The front page as the mock: one row, a picture card and a horizontal rail (prompt 43)", whole (about lines 9400-9703). Most of it is retired here.

Then read the matching guides in .claude/skills/nextjs-app-architecture/references/, starting from its index. You need next/image and Server Components. Load the responsive-contract skill (/root/Chats/.claude/skills/responsive-contract) for the rows between 861px and 2560px. Load the visual-compare skill (/root/Chats/.claude/skills/visual-compare) before you build.

Then read these files:
- src/common/components/layout/HomeBackdrop.tsx (whole, 41 lines). It renders one next/image of '/home/landing-dusk.jpg' (:33) with preload.
- src/common/components/layout/Wordmark.tsx (whole). It renders BOTH logo images, and route.css shows one per html[data-theme]. The backdrop will use the same pattern.
- src/common/components/layout/ThemeSwitch.tsx and the THEME_SCRIPT in src/app/[locale]/layout.tsx (around :147). data-theme is written on <html> before first paint. Dark is the :root default, and light is html[data-theme='light'] (globals.css:622-650).
- src/common/components/layout/ColumnShell.tsx (whole, 187 lines). Prompt 43's .col__line and .home-card are retired here.
- main's version, with git show main:src/common/components/layout/ColumnShell.tsx, lines 78-150: the .col__art host holding the uploaded picture or the shipped banner through next/image. This prompt brings that branch back.
- src/common/styles/home.css (whole, 520 lines): the photograph (:21-48), the re-pointed tokens (:50-82), the row (:219-309), the hairlines (:310-354), the picture card (:355-472) and the rail (:473-493).
- prompt 42's hover, with git show prompt-42-home-card-reflection:src/common/styles/home.css, lines 210-360. Read the opacity rule (.stage:not(.is-open) .col.is-hover .col__art { opacity: 1 }), the double frame (.col__art::after), and the glass sweep (.col__card::after, its :dir(rtl) sign and the hovered-state transition). Also read git show prompt-42-home-card-reflection:src/app/globals.css for the --card-sweep, --card-sweep-band and --card-sweep-skew tokens and their comments.
- src/common/styles/shell.css:130-170 (.col__art: opacity 0, transition opacity var(--d-md) var(--e-out), and the 0.62 hover value) and :302-327. The second range is the stacked-rows layout under 860px: .cols is a column, .col is flex 1 1 20%, .col__rule is the row's top hairline and .cols::after the bottom one. shell.css is a verbatim port. Never edit it; override in home.css.
- src/common/styles/route.css:330-445 (the stretched hit area, .col being container-type: size, and the "(max-width: 860px), (hover: none)" rule at :405 that hides .home-card), :483-510 (.col__art { inset-inline: 5% } and the vignette's removal) and :900-930 (.col__art > .col__photo, which rests at scale(1.06) and relaxes to scale(1) under :hover).
- src/common/styles/i18n.css:120-155 ([dir="rtl"] .cols row-reverse, and its stacked override under 860px).
- src/common/lib/motion/shell.ts (whole, about 1022 lines). Read light/hoverIn/hoverOut/setRule (:215-250), ensureArt (:154), the rail (:252 onward), runOpen (:654), runClose (:725), the pointer handlers that keep the column lit over .home-card (:781-800), the arrow keys (:870-885) and resetColumnState (:925). Read src/common/lib/motion/__tests__/shell.test.ts too.
- src/common/constants/site.ts:60-130 (NAV, and each section's banner '/banners/<id>.webp') and mediaUrl in src/common/constants/uploads.ts.
- src/app/globals.css:250-370 (the --photo-*, --card-frame-*, --home-slot-*, --home-row-*, --home-line-* and --home-card-* tokens).
- src/common/components/layout/__tests__/home-photo.test.tsx. It asserts landing-dusk.jpg at :40 and the card figures.
- scripts/grade-landing.mjs, scripts/optimize-banners.mjs, package.json (home:grade), visual-compare.jobs.json and .claude/visual-compare.json.
- src/modules/studio/components/AboutScreen.tsx:60-70 and src/modules/dashboard/components/AboutForm.tsx:33 (the built-in portrait path), and src/common/components/layout/Wordmark.tsx:42 plus route.css:1296 (the logo PNG used as an <Image> and as a CSS mask).
- Look at landing_night.jpg, public/home/landing.jpg and design/home/landing-idea.jpg yourself.

2. GOAL

When this is done:

(a) The front page's photograph follows the theme. The dark theme shows the night photograph (from the root's landing_night.jpg). The light theme shows landing.jpg exactly as the owner supplied it, with no grade. The switch happens before first paint, from data-theme, so neither theme flashes the other's picture. Toggling the theme switch on the index swaps the picture at once, without a reload.

(b) Above 860px, the index is five full-width cards stacked vertically: Projects, Design, Media, About us, Contact, top to bottom. Each card spans the content width between the --stage-x gutters. Together they fill the band from the head row to the foot row, one fifth each, the same geometry shell.css already gives the phone layout under 860px. Horizontal hairlines separate them: .col__rule on each card's top edge, and .cols::after under the last card. No vertical rule remains anywhere on the index.

(c) Hovering a card, or focusing its link, shows that section's picture inside the card. The picture is the owner's index-card upload from /dashboard/index-cards, falling back to the shipped banner. The reveal is the one from before prompt 43: the picture fades in on shell.css's own transition (--d-md, --e-out) to full opacity, rests at scale(1.06) and relaxes to scale(1) (route.css:923-928), carries prompt 42's double hairline frame on the hover box, and gets ONE glass sweep across the box per hover. Leaving the card fades the picture out on the same transition. Prompt 43's single fixed picture card at the end of a row is gone.

(d) Every raster image under public/ is WebP and smaller than before. Every reference to an old file name points at the new one, and nothing in the repo still names a deleted file outside AGENTS.md's history.

What must NOT change:
- Every section route (/projects, /design, /media, /about, /contact and the detail pages) looks the same as on prompt 43's build in both themes and both locales. The only allowed difference is a WebP re-encode, measured as in step 7. Hide the clock when you compare.
- The masthead and footer on the index: positions, the Futura wordmark, the cream tile, the switches and the --photo-* chrome colours. The chrome stays the photograph's white in BOTH themes. Both photographs are dark wherever the chrome sits, so measure that (step 7).
- The phone index under 860px keeps its stacked rows and shows no hover picture.
- The open and close motion: prompt 43's rail, the photograph folding onto the rail's line, and the per-glyph FLIP. Only what depended on the row and the card is adapted (step 4.3).
- The dashboard is not touched.

3. SCOPE

In scope:
- HomeBackdrop.tsx and home.css's photograph block: two images, one per theme.
- Retire the grade: delete scripts/grade-landing.mjs, the home:grade npm script and public/home/landing-dusk.jpg, and rewrite HomeBackdrop's comment.
- ColumnShell.tsx: bring back the .col__art picture host. Remove .col__line and .home-card.
- home.css: the full-width rows, the hover reveal, the frame and the sweep. Delete prompt 43's row, slot, hairline and card rules.
- globals.css: delete the --home-slot-*, --home-row-*, --home-line-* and --home-card-* tokens. Restore the --card-sweep* tokens from prompt 42 with their comments. Keep --card-frame-*.
- route.css: the (max-width: 860px), (hover: none) rule now hides .col__art instead of .home-card. Add pointers to prompt 44 in the prompt-43 comments.
- shell.ts and shell.test.ts: whatever the rows need (4.3).
- A new scripts/convert-public-webp.mjs, the converted files, and every reference to them.
- scripts/optimize-banners.mjs: point it at the PNG sources' new home (4.4).
- visual-compare.jobs.json, home-photo.test.tsx and AGENTS.md.

Out of scope:
- shell.css. It stays verbatim.
- flip(), GLYPH_STEP, OPEN_MS, the marks, cursor.ts, the Marcellus titles and numerals, the masthead switches and the footer.
- The open-state (.stage.is-open) layout rules. Every new rule is scoped to .stage:not(.is-open), so the FLIP's destination stays exactly what it is today.
- src/app/icon.png and src/app/apple-icon.png. These are Next metadata files outside public/, and apple-touch icons must stay PNG.
- public/pdfjs/ (generated and git-ignored) and public/fonts/ (no images).
- Uploaded media under UPLOAD_DIR, the index_cards schema and the dashboard editor.

Do not refactor any of these in this pass. If one of them blocks the work, stop and say so.

4. SPECIFICS

4.1 The backdrop per theme.
- Encode landing_night.jpg from the repo root to public/home/landing-night.webp. Encode public/home/landing.jpg to public/home/landing.webp. Do both with the step 4.4 script, at the same settings as every other photograph. Delete public/home/landing.jpg and landing-dusk.jpg.
- HomeBackdrop renders two next/image elements inside the one .home-backdrop wrapper: .home-backdrop__img--night (src '/home/landing-night.webp') and .home-backdrop__img--day (src '/home/landing.webp'). Both get fill, sizes="100vw", alt="", the existing object-fit/object-position and preload. The wrapper stays the element shell.ts folds with clip-path, so the rail and the fold need no change.
- In home.css, show one image per theme, as Wordmark does: night by default (dark is the :root default), and under html[data-theme='light'] the day image shows and the night one does not. Use display: none on the hidden one, with no transition.
- Preloading both means each index response carries two preload Link headers and the hidden image is downloaded too. This prompt accepts that, because the image you see is then always the preloaded LCP element, whichever theme is active. Report both files' bytes. If an owner later wants only one fetched, the fix is a cookie-read theme on the server, which is out of scope.
- Measure the chrome's legibility on the night photograph: the mean luminance behind the wordmark, the switches, each title and the footer at 1280 × 720 and 1440 × 900. Compare it with the same numbers on landing.webp. If any region on the night picture is brighter than the brightest one on the day picture, say so. Do not change a --photo-* token to compensate unless a region actually fails, and then only that token, with the measurement in its comment.
- Rewrite HomeBackdrop's header comment: two theme photographs, no grade, no unoptimized prop. Leave a struck-through pointer in AGENTS.md 43.6 (the grade) naming prompt 44.

4.2 The index as five full-width rows (home.css, min-width 861px, under .stage:not(.is-open)).
- Lay .cols out as a column and give each .col flex 1 1 20%, mirroring shell.css:306-307. Restyle .col__rule to the row's top edge and .cols::after to the bottom edge, mirroring shell.css:309-310. Copy the values; do not import that media block. On /fa, [dir="rtl"] .cols { flex-direction: row-reverse } (i18n.css:126) must not apply on the resting index, the same way i18n.css:150 cancels it under 860px. Scope your override to .stage:not(.is-open) so the open state keeps its own direction.
- Each row's hit area is the whole row, as the full-height column's was. .col is container-type: size again (route.css:345, which prompt 43 lifted on the row), so .col__hit::after's 100cqw × 100cqh covers the row. Remove prompt 43's min-content slot override.
- The title sits at the row's inline start (left on /en, right on /fa), vertically centred in the row, with its numeral above it as today (home.css:143-170). It is offset from the row's start by the same inset the picture box uses (step 4.3), so it sits inside the frame. Keep the Marcellus size and tracking. Check the open state's top:0/left:0 corner rule (shell.css :245): the title must still fly from its row position to the same corner. Confirm it in the screencast (step 7).
- Delete .col__line from ColumnShell, and delete every --home-slot/--home-row/--home-line rule and token. Grep afterwards for home-slot, home-row, home-line, col__line, home-card and home:grade. None may remain outside AGENTS.md.
- No overlap and no scroll from 861 × 600 to 2560 × 1440. Below what row height does the numeral plus the title no longer fit? Report that height and what gives.

4.3 The hover, exactly as before prompt 43.
- ColumnShell: inside each .col, before the title, render <div className="col__art">. It holds one next/image with className "col__photo", chosen as main did: card.image ? mediaUrl(card.image.path) : section.banner. Use fill, alt="" (the title link names the section, and the picture is decorative here, as in prompt 43), loading="lazy", fetchPriority="low", and sizes equal to the box's rendered width: 0.9 × (100vw − 2 × --stage-x), about 73vw at 1280, rounded up. A section with neither an upload nor a banner renders the empty box. Do not bring back the SVG drawing branch. No data-art or data-seed: ensureArt (shell.ts:154) finds the host already filled and returns, so drawArt stays unused. Confirm that by reading the code.
- The box: .col__art is absolute inset 0 (shell.css:137) with route.css's inset-inline 5% (:491), so on a row it is the row's full height and 90% of its width. Keep that box. It is also what the frame and the sweep draw on. The picture is object-fit: cover, centred. Do not keep route.css's contain here: a portrait shown whole in a ~110px-tall band would be a sliver.
- The reveal, restored from prompt 42's home.css:
  - .stage:not(.is-open) .col:is(.is-hover, .is-focus) .col__art { opacity: 1 }. shell.css's transition (--d-md, --e-out) does the fade both ways.
  - The double frame moves back onto .col__art::after (border plus inset outline, from the --card-frame-* tokens). Move the rule from home.css's .home-card; do not copy it.
  - The glass sweep is a ::after on a span .col__glass inside .col__art. prompt 42 used .col__card, which this prompt does not bring back; name the new span and say why. Use prompt 42's band, skew, :dir(rtl) sign and hovered-state-only transition. The band crosses the box's LONG axis, the inline direction, once per hover. The overhang term was 50cqh × tan(skew) of the column. The row is still a size container, so cqh is the row's height. Check that the band leaves no visible cut at the box's top and bottom edges.
  - The picture rests at scale(1.06) and relaxes to scale(1) on hover (route.css:923-928). Nothing is background-attachment: fixed any more, so prompt 42's reason for dropping this no longer holds.
  - No colour-dodge lift and no --card-wash. The lift existed only to set a slice of the backdrop apart from itself, and the picture is now a different photograph.
- Touch and phones: .col__art is display: none under (max-width: 860px), (hover: none). Change route.css:405's selector from .home-card to .col__art. Phones and touch tablets fetch no hover picture. Verify that with request logs.
- shell.ts:
  - Delete the .home-card pointer handling (:781-800). Hover is per row again, through the existing pointerover/pointerout on .col.
  - Remove the connector retract/draw steps and the "card hides" step from runOpen/runClose, and their test assertions.
  - Make the siblings' drift run along the block axis, toward the active row.
  - The rail and the fold already run from the active row's centre line on phones (prompt 43, 4.7, "Phones"). Make that the path at every width.
  - Arrow keys: rows are vertical. ArrowDown and ArrowRight go to the next section, and ArrowUp and ArrowLeft go to the previous one, in both locales. Remove the isRTL swap at :881 and update the comment at :874.
  - setRule (:244) brightens the two hairlines around a lit row. It now works at every width, and on the photograph --rule-md is re-pointed to --photo-rule (home.css:68-76), so the lines stay the photograph's white. Leave it as it is.
  - Keep every shell.test.ts case passing. Change a case only where it asserted the row's connectors, the card or the RTL arrow swap. Add one case: hover a row, then open it; after destroy, no inline style remains on .col__art, the rail or .home-backdrop.

4.4 WebP for public/.
- Write scripts/convert-public-webp.mjs. It uses sharp, which is already in node_modules as Next's dependency, so add nothing to package.json. It finds every .jpg, .jpeg and .png under public/, skipping public/pdfjs and public/fonts. It writes a .webp beside each one with the same base name, keeping the pixel dimensions and baking any EXIF orientation with .rotate(). It prints a table of path, dimensions, old bytes, new bytes and the saving. The script takes an explicit list of extra sources, used here for the root's landing_night.jpg → public/home/landing-night.webp.
- Settings:
  - Photographs (no alpha): lossy, quality 80, effort 6, smartSubsample.
  - Images with alpha (the logos, the business cards, the mark): lossless, or near-lossless if that measures smaller with no visible change. Moslehi LOGO-2 is a CSS mask (route.css:1296) and a displayed image (Wordmark.tsx:42), so its edges must survive. Compare the rendered tile on /en/about and on the index, both themes, at DPR 1 and DPR 2, before and after. The result must be within 1 level per channel, or say why not.
  - A WebP that comes out LARGER than its source keeps the smaller encoding (try lossless for that file) and is reported.
- The files are: public/about/mansoureh-moslehi.jpg, the seven files in public/assets/ (Person.jpg is byte-identical to the portrait; convert it anyway), public/brand/moslehi-mark.png, and public/home/landing.jpg.
- The banners are different. public/banners/*.webp already exist and are the runtime files (site.ts:79-127). The five PNGs beside them (About.png … Projects.png) are only optimize-banners.mjs's sources. Move those PNGs with git mv to design/banners/, outside public/, and point the script's source folder there. Its output stays public/banners/*.webp. Do not re-encode the five existing banner WebPs: optimize-banners already fitted them to its 300 KB budget. Report their bytes unchanged.
- Delete each converted .jpg/.png from public/ once its .webp exists and every reference to it is updated. The originals stay in git history.
- References to update:
  - AboutScreen.tsx:64 and AboutForm.tsx:33 ('/about/mansoureh-moslehi.jpg'), and AboutScreen.test.tsx:189.
  - Wordmark.tsx:42 and route.css:1296 ('/assets/Moslehi%20LOGO-2.png'). Keep the %20.
  - HomeBackdrop, and home-photo.test.tsx:40.
  - The comments that name the files in globals.css:175 and :217, route.css:1255, home.css:94 and AboutScreen.tsx:10-14.
  - Then grep the repo, excluding AGENTS.md history, node_modules and prompts/, for every old path. None may remain.
  - The DB was checked when this prompt was written and holds no static /about, /assets or /banners path. Check the scratch copy again yourself.
- AboutScreen's PORTRAIT_SIZE (:66) is { width: 1537, height: 1023 }, but the file is 1023 × 1537 with EXIF orientation 1. Do not change it in this prompt. Report it as a finding, with a screenshot of /en/about showing whether the portrait's box is affected.

5. DECISIONS

These are the owner's requests, as given:
- "When the page is dark mode, landing_night is shown; when it is light mode, the landing image is shown as the background."
- The index cards span the full width of the content. Hovering a card shows its image, with the same hover as the previous versions. The difference from those versions is that the lines are horizontal, not vertical.
- Convert the images in public/ to .webp and compress them.

The owner was not available, so these interpretations were made without them. If one is plainly wrong once you see the result, stop and say so before you commit:
- "The landing image" means public/home/landing.jpg, ungraded. Prompt 43's dusk grade (landing-dusk.jpg) is retired, because neither theme shows it any more. If the owner wants the dusk grade in light mode, the fix is one src and restoring the script from git.
- "Full width and horizontal lines" means the phone's stacked-rows layout at every width: five full-width cards, one above another, divided by horizontal hairlines. It replaces prompt 43's single title row and its end card. The mock (design/home/landing-idea.jpg) is no longer the layout reference for the index.
- "The same hover as previous versions" means: shell.css's fade to full opacity, the 1.06 → 1 picture relaxation (prompts 13-40), and prompt 42's double frame and single glass sweep. The content is the section's dashboard picture (prompt 43's choice), not prompt 42's slice of the backdrop.
- WebP keeps every file's pixel dimensions. "Compress" is done by the encoder, not by resizing: every shipped photograph is already at or below 1537px, and next/image resizes per request anyway.

These are open, so do not resolve them silently. Record what you chose in AGENTS.md:
- The pictures are portraits: the uploads are 1200 × 3000 and the banners 793 × 1983. Cover-fitted into a band about 930 × 110 at 1280 × 720, each shows a thin horizontal strip of its middle. Recommended: cover with object-position center, plus a screenshot of every section's hover in the report, so the owner can decide whether to upload landscape pictures. Do not add a per-card focal point in this prompt.
- The glass sweep's duration on a band about 8× wider than it is tall. Recommended: keep prompt 42's --d-xl, and report how it reads. Say whether a longer token is needed.

6. ARCHITECTURE NON-NEGOTIABLES

- app → modules → common, one way. ColumnShell and HomeBackdrop stay Server Components in common/components/layout. Add no 'use client'.
- No colour, radius, duration, size or z-index literal in a component or in home.css. Every value is a token in src/app/globals.css, with a comment saying where it was measured or sampled from.
- shell.css stays verbatim. Override in home.css, which is imported after route.css and before i18n.css.
- Only transform, opacity and clip-path animate.
- Use logical properties wherever direction matters. The sweep's transform is the one exception, signed for RTL exactly as prompt 42 did.
- next/image for every picture. No raw <img>.
- No `any`. No ignoreBuildErrors, ignoreDuringBuilds or --no-verify. No file-level or blanket eslint-disable.
- No new dependency. sharp stays in scripts, and playwright-core in scratch.

7. VERIFICATION

npm run typecheck && npm run lint && npm run build && npm run test

All four must pass, or the change is not done.

Then check it in a browser. Run a production build with next start on port 5624, the port .claude/visual-compare.json uses. Point TURSO_DATABASE_URL at a scratch copy of data/kavan.db and UPLOAD_DIR at a scratch copy of the live uploads (docker cp kavan_studio:/data/uploads <scratch>); never use the originals. The real index-card pictures exist only in that volume, under /data/uploads/2026/10/. Use playwright-core with the cached Chromium at /root/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome. Stop servers by their own pid, never with pkill -f.

- Backdrop: on /en and /fa, in both themes, at 1280 × 720 and 1440 × 900, check which <img> is displayed and its decoded src. Reload with the theme stored as light, and record that the first paint shows the day picture (no night frame). Toggle the switch and confirm the picture swaps with no request, since both files are already loaded. Check the response headers: two preload Links. Record the chrome-luminance table from 4.1.
- Rows: at 861 × 600, 1024 × 768, 1280 × 720, 1440 × 900, 1920 × 1080 and 2560 × 1440, on /en and /fa, check that the five rows have equal heights and fill head-to-foot, that the six hairlines are horizontal, 1px and the full content width, that there is no vertical line, no overlap and no horizontal scroll, and that the titles sit at the inline start.
- Hover: hover each row. Sample .col__art's opacity over time: it rises over --d-md, not instantly. The picture's scale goes 1.06 → 1, the frame is drawn, and the sweep crosses once. Leave the row and the picture fades out. Use the keyboard: Tab to each link gives the same reveal, and the arrow keys move as in 4.3. Take one screenshot per section, hovered, at 1440 × 900 for the report.
- Requests: desktop fetches the five hover pictures at low priority after load, each URL once. 390 × 844 (isMobile) and 1024 × 768 (hasTouch, hover: none) fetch none of them.
- Motion: record opening Projects and Contact (the top and bottom rows) at 1440 × 900 with a CDP screencast of every compositor frame, on /en and /fa. Also record a close with Escape. Report any frame where a glyph jumps, the rail's start line (it must be the active row's centre), and the route-push timestamp compared with prompt 43's build. Go Back to the index: the photograph is whole, and no inline style is left anywhere (4.3). Repeat once with prefers-reduced-motion.
- Section pages: /en and /fa projects, design, media, about and contact, in both themes, pixel-compared with prompt 43's build with the clock hidden. Outside the Google Maps iframe, the only differences may be in the logo tile and the about portrait (WebP). Report the max per-channel delta there: ≤ 1 for the logo, and for the portrait, give the number.
- visual-compare: the mock is no longer the index's reference (step 5). In visual-compare.jobs.json:
  - Retire home-1280-mock, home-1280-mock-hover, home-row, home-card-frame and home-title, with a _comment naming prompt 44.
  - Move home-wordmark, home-switches, home-footer-set and home-footer-copy to the LIGHT theme. landing.webp is the ungraded photograph those jobs were first built on in prompt 41.
  - Re-point home-1280-background, in the light theme, at design/home/landing-cover-1280x720.png. That is prompt 41's own ungraded cover-fit reference, which scored 99.5%.
  - Add home-1280-background-night: the dark theme against a new design/home/landing-night-1280x720.png, written by sharp from landing_night.jpg with no change, since it is already 1280 × 720.
  - Report every job's score before (prompt 43's build) and after. Do not edit a reference, loosen a threshold or add a mask to make a job pass.
- WebP: paste the script's table. Every converted file must be smaller, or explained. The total bytes of public/ (excluding pdfjs) before and after.

Report anything you could not verify and why: for example Safari or Firefox (WebP masks, :dir()), a real pointer, a real phone, or DPR 3.

8. THEN

1. Add a new section to AGENTS.md, after the prompt 43 section and before "Deviations from the architecture playbook": "A backdrop per theme, full-width index rows with the old hover, WebP in public/ (prompt 44)". Include a file table, then 44.1 the backdrops, 44.2 the rows, 44.3 the hover, 44.4 WebP, the decisions from step 5 (the owner's words, the interpretations, and how each open decision was resolved), the visual-compare table and the WebP table. Add one-line struck-through pointers to prompt 44 in 43.1 to 43.4 (row, connectors, card, look), 43.6 (grade) and 43.8, and in the prompt-43 comments in route.css, ColumnShell.tsx and home.css. Do not rewrite those sections.
2. Switch to Sonnet at medium effort and commit the work following the git-flow skill (.claude/skills/git-flow). Make one logical change per commit: the WebP conversion and references, the backdrop per theme and the grade's retirement, the rows, the hover reveal, the shell.ts changes, the visual-compare jobs, and the AGENTS.md record. Use type(scope) subjects from feat|fix|docs|style|refactor|perf|test|chore with a scope, why-first bodies, and body lines of 100 characters or fewer. Keep the Co-Authored-By trailer on every commit. If the git-flow script drops it, amend with git commit --amend --no-edit --trailer "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>". The branch is already prompt-44-theme-backdrop-rows-webp from step 0: commit onto it, and do not let git-flow create or rename a branch. Do not merge, push or deploy. Never commit to main.

Work on a new branch: prompt-44-theme-backdrop-rows-webp. Create and switch to it before making any changes.
````

---

> Send this while prompt-43-index-row-picture-card-rail (tip b28233f) is checked out. It does not need to be merged.
