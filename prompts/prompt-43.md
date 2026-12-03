# The front page as the mock: one titled row, a picture card, a horizontal rail

**Prompt 43**

The owner wants the front page to look like their mock, `landing_Idea.jpg`, and wants it built against the mock with visual-compare. The five vertical columns become one horizontal row of titles joined by hairlines. Hovering a title shows a tall framed picture card at the end of the row, filled with that section's own dashboard picture, styled like the mock's panel, and it appears and changes instantly, with no fade. The brand name returns to the section pages' type. The open and close motion is rebuilt around a horizontal rail.

---

## Prompt 43 — Index row, picture card, wordmark, rail motion

- **Model:** Opus 5 · high
- **Branch:** `prompt-43-index-row-picture-card-rail`
- [ ] Sent

This covers ColumnShell, home.css, globals.css tokens, the shell transition in motion/shell.ts, i18n.css's index row direction, the backdrop's grade, the retirement of prompt 42's slice machinery (crop script, crops, generated CSS), the tests, the visual-compare jobs and the AGENTS.md record. There is no migration and no new dependency.

````text
0. BRANCH

Work on a new branch: prompt-43-index-row-picture-card-rail. Create and switch to it before making any changes. Branch it from prompt-42-home-card-reflection, which is the checked-out branch (tip 81e8ac7). Prompts 41 and 42 are finished but not merged into main, and this prompt builds on both. If the checked-out branch is not prompt-42-home-card-reflection, stop and say so.

You run as root. Git works in this folder as root because it is in the global safe.directory list. Do not su to another user and do not chown anything.

The working tree has untracked files that are not yours: landing.jpg, landing_Idea.jpg, prompts/prompt-41-42.html, prompts/prompt-43.md and uploads-docker-20260923-130019.zip. Do not stage, commit, move or delete them. The committed copy of the mock is design/home/landing-idea.jpg; use that one.

1. READ FIRST

AGENTS.md is about 700 KB. Do not read it whole. Run grep -n '^#\{1,3\} ' AGENTS.md, then use sed -n to read only these sections:
- "Architecture" (line 16), "Verification" (line 29), "Bans".
- "The art, motion and component layers (prompt 3)", the part "What changed in the shell port, and why" (shell.ts is the most delicate file in the repo).
- "The front page on the photograph (prompt 41)", around line 8849, whole.
- "The card reveal: the background's own slice with a glass sweep (prompt 42)", around line 9112, whole.

Then read the matching guides in .claude/skills/nextjs-app-architecture/references/, starting from its index (next/image and Server Components are what you need). Load the responsive-contract skill (/root/Chats/.claude/skills/responsive-contract) for the row between 861px and 1920px, and the visual-compare skill (/root/Chats/.claude/skills/visual-compare) before you build: every visual decision below is checked with it.

Then read these files:
- src/common/components/layout/ColumnShell.tsx (whole). Also read main's version with git show main:src/common/components/layout/ColumnShell.tsx, lines 78-140: the uploaded picture → shipped banner branch with next/image and mediaUrl that prompt 42 removed. The new card brings that branch back in a new place.
- src/app/[locale]/(site)/page.tsx and src/common/components/layout/HomeBackdrop.tsx (whole).
- src/common/styles/home.css (whole, 382 lines), src/common/styles/home-cards.css, and src/common/styles/shell.css (whole). shell.css is a verbatim port that later prompts override and never edit. Keep that rule: override in home.css.
- src/common/styles/route.css:290-365 (the stretched hit area .col__hit::after, sized from .col's size container) and :425-440 (.col__art is display: none at max-width 860px and on hover: none).
- src/common/styles/i18n.css:120-155 (.cols row-reverse under [dir="rtl"], and the stacked override under 860px).
- src/common/lib/motion/shell.ts (whole, 731 lines): hoverIn/hoverOut/setRule (:195-215), sweep (:220-260), runOpen (:395-465), runClose (:470-520), the events (:520-610), resetColumnState and destroy. Also src/common/lib/motion/anim.ts (animate, stagger, flip, wait, EASE, reduced) and src/common/lib/motion/__tests__/shell.test.ts.
- src/common/components/layout/ShellTransition.tsx:140-155 (it renders the #wipe element).
- src/common/constants/site.ts:60-130 (NAV, each section's banner under public/banners/) and src/common/schemas/index-card.ts:55-80 (IndexCard.image is a LocaleImage or null) and mediaUrl in src/common/constants/uploads.ts:91.
- src/app/globals.css:250-330 (the --photo-* and --card-* tokens) and the reduced-motion block around :680.
- scripts/cut-home-cards.mjs, scripts/home-cards-geometry.mjs, scripts/__tests__/home-cards-geometry.test.ts, package.json (the home:cards script), visual-compare.jobs.json and .claude/visual-compare.json.
- src/common/components/layout/__tests__/home-photo.test.tsx.
- Look at design/home/landing-idea.jpg (1280 × 720) and at public/home/landing.jpg yourself before writing any CSS.

2. GOAL

When this is done, the front page (/en and /fa, both themes) looks like design/home/landing-idea.jpg. In detail:

(a) Above 860px, the five sections are ONE HORIZONTAL ROW of titles across the middle of the photograph. Each title has its numeral above it, as now, and a thin horizontal hairline joins each title to the next, as in the mock. The five vertical column rules, and the trailing one, are gone from the index. Section pages are unchanged.

(b) Hovering a title (or focusing its link with the keyboard) shows ONE tall picture card just after the row's last title, in the mock's place. The row's last hairline runs into the card. The card holds that section's own picture: the index-card picture the owner uploaded in /dashboard/index-cards, falling back to the section's shipped banner. It has the mock's double frame and a pool reflection along its bottom. The card and its picture appear, change and disappear INSTANTLY: no opacity fade, no sweep, no scale, no transition of any kind. Without a hover or focus there is no card and no frame.

(c) "MOSLEHI FARD" in the English masthead is set exactly like on the section pages: Futura, the same size and the same tracking. It keeps the photograph's light colour and the cream logo tile on the index.

(d) Opening a section from the row, and coming back, plays a NEW motion built on a horizontal rail. It replaces the vertical wipe that swept across five columns, which no longer exist. Section 4.7 specifies it.

(e) The photograph behind the index carries the mock's colour grade. Prompt 41 measured that the mock's photograph is darker and less saturated than landing.jpg and left the grade out only because prompt 42's crops had to match the backdrop's pixels exactly. Those crops are retired here.

What must NOT change:
- Every section route (/projects, /design, /media, /about, /contact and the detail pages) stays pixel-identical to prompt 42's build, in both themes, in both locales. Hide the clock when you compare.
- The masthead and footer positions on the index do not change. The --stage-x gutter stays where every page has it.
- The phone index below 860px keeps its stacked rows and their rules, which are already horizontal.
- The dashboard is not touched.

3. SCOPE

In scope:
- ColumnShell.tsx: the connector element and the picture card.
- home.css: the row, the connectors, the card, the wordmark, the rail styling, the backdrop's open state. Also delete prompt 42's slice, lift and sweep rules.
- globals.css: new --home-row-* / --home-card-* / --rail-* tokens. Delete the --card-wash and --card-sweep* tokens.
- shell.ts: the hover handling the card needs, the rail motion in runOpen/runClose, the RTL arrow keys, and the matching tests in shell.test.ts.
- i18n.css: the index row's direction on /fa.
- HomeBackdrop.tsx: the graded file and the comment.
- A new scripts/grade-landing.mjs plus its output, public/home/landing-dusk.jpg.
- Deleting scripts/cut-home-cards.mjs, scripts/home-cards-geometry.mjs, scripts/__tests__/home-cards-geometry.test.ts, public/home/card-1.jpg … card-5.jpg, src/common/styles/home-cards.css (and its import in src/app/[locale]/layout.tsx), the home:cards npm script, design/home/card-5-rest-1280x720.png, and the two home-card5-* visual-compare jobs.
- New visual-compare jobs, home-photo.test.tsx, and AGENTS.md.

Out of scope:
- shell.css. It stays verbatim; override in home.css.
- The per-glyph FLIP itself (flip() in anim.ts, GLYPH_STEP, OPEN_MS), the mark stepper (marks.ts, MarkStepper), cursor.ts, the section pages' CSS, the masthead switches, the footer, and the Marcellus titles and numerals. The numerals' contrast stays open from prompt 41.
- The phone layout below 860px, beyond keeping it working with the new markup and motion.
- The index_cards schema, the dashboard editor and the upload pipeline.
- The --stage-x gutter (see 5).
Do not refactor these in this pass. If one blocks the work, stop and say so.

4. SPECIFICS

Measurements of the mock (design/home/landing-idea.jpg, 1280 × 720), taken with sharp when this prompt was written. Re-measure them yourself before you rely on them:
- Brand name: wordmark tile at x 50.
- Titles, cap extents on the row whose caps are centred at y ≈ 363: PROJECTS x 89-162, DESIGN 296-350, MEDIA 466-513, ABOUT US 615-687, CONTACT 746-815. The numerals sit above each title's start.
- Hairlines on y = 363: 183-276, 370-445, 532-591, about 707-727 (faint over the sunset), and a short lead from CONTACT into the card that ends at x 848. Each line starts about 20px after a title and stops about 20px before the next. They are the photograph's white at the alpha prompt 41 sampled (--photo-rule, 0.3).
- Picture card: outer frame x 848-1009, y 158-598 (161 × 440). The outer and inner frame lines' alphas are in prompt 42's 42.2 (outer about 0.4, inner about 0.12, 3px inside). The card's centre is about 15px BELOW the row's centre. The picture ends at a pool edge about 81% of the way down. Below that is a mirrored, darker reflection of the picture, with streaks of warm light.

4.1 The row (home.css, desktop only: min-width 861px, both hover kinds). Reuse the existing markup. The FLIP and setTitles address .col, .col__title, .ch and .col__hit by name, so keep them all.
- Lay .cols out as one row on the index (.stage:not(.is-open) .cols). .col is container-type: size (route.css:345), so its width cannot come from its content. Give each .col an explicit width instead: a slot. Measure the slot widths from the mock: each title's start to the next title's start (89 → 296 → 466 → 611 → 746), and CONTACT's start to the card's left edge. Express them as tokens in vw, with rem floors chosen by the responsive contract. Pin the row's inline start at --stage-x plus the mock's distance from the tile's left edge to the first title (39px at 1280, about 3vw). The mock's chrome sits at 50px and ours at --stage-x (122px at 1280), so the whole row is offset by that difference. That is intended (see 5).
- Height: the row is a band, not a full-height column. Centre the titles' caps at the mock's vertical position, as a proportion of the stage. Size the band to the card's height, so each slot's stretched hit area (.col__hit::after, 100cqw × 100cqh) covers the slot's width over the card's height, and no longer the whole stage from head to foot.
- Titles: at each slot's inline start, caps centred on the band, keeping their Marcellus size and tracking and the numeral above (home.css's existing rules). Under :not(.is-open) only, so the open state's top:0/left:0 corner rule (shell.css :245) still describes the FLIP's destination.
- Hide .col__rule and .cols::after on the index. The vertical rules are gone. Their stagger in runOpen/runClose is replaced (4.7).
- RTL: on /fa the row runs RIGHT TO LEFT. Projects is at the inline start, which is the right, and the card is at the row's inline end, on the left. Today [dir="rtl"] .cols { flex-direction: row-reverse } (i18n.css:126) cancels the RTL flow. Prompt 42 measured that /fa's columns therefore sit where /en's do. Scope a home.css rule to the index row so it follows the writing direction, and use logical properties throughout. Leave the open-state rules and the 860px override in i18n.css alone. Arrow keys: in shell.ts's keydown handler (:560-575), ArrowRight and ArrowLeft move by visual direction, so swap them when isRTL().
- No overlap and no horizontal scroll from 861px to 3440px. A title may never touch its neighbour's hairline. Give each connector a minimum length (start at 1.5rem) and shrink the gaps before the titles. Report the narrowest width where the mock's proportions still hold, and what gives below it.

4.2 The connectors. Add one decorative element per column, inside .col__title after the link: <i className="col__line" aria-hidden="true" />. The title becomes a flex row of [link, line] that spans its slot (inline-size 100% of the slot, under :not(.is-open)), and the line is flex: 1 with the mock's ~20px gaps on both sides (tokens). It is 1px high on the caps' centre line in --photo-rule. It is a real element, not a pseudo-element, because the rail motion animates it with WAAPI (4.7).
- The last column's line is the lead into the card. It shows only while the card shows (4.3). The other four always show.
- Persian titles are Vazirmatn at /fa's own size. The line still centres on the glyphs' optical middle, not on the box. Measure it.
- In the open state, every .col__line is display: none. The FLIP only measures .ch, and the active title flies alone. Confirm with the screencast in 7 that hiding the line at the swap does not move a glyph.
- Below 860px the lines are display: none. The phone rows keep their .col__rule separators.

4.3 The picture card (ColumnShell + home.css).
- Markup: inside the <nav className="cols"> after the five sections, add one <div className="home-card" aria-hidden="true"> holding one <figure className="home-card__pic" data-i={i}> per NAV section, in NAV order. The picture for each is chosen the way main's ColumnShell chose it: card.image ? mediaUrl(card.image.path) : section.banner. Render it with next/image: fill, object-fit cover, alt="" (the card is aria-hidden and the title link names the section), loading="lazy", fetchPriority="low", and sizes set to the card's rendered width (it is about 12.6vw at 1280). A section with neither an upload nor a banner renders a figure with no image. Each figure holds the picture area plus the reflection (4.4).
- The card is a flex item after the five slots, so it sits at the row's inline end and mirrors on /fa. Give it the mock's size and position (161 × 440 at 1280 × 720, top edge at y 158) as tokens proportional to the stage. Keep the aspect ratio as the frame's: 161:440.
- Showing it: the card and its frame are visibility: hidden at rest. While any .col on the index has .is-hover or .is-focus, the card is visible (.cols:has(.col:is(.is-hover, .is-focus))) and only the figure with the matching data-i is visible. Use visibility, NOT display: none. A display: none <img loading="lazy"> is never fetched, so the first hover would show an empty frame. A visibility: hidden one has layout and is fetched at low priority after the page loads. No transition on visibility, opacity or anything else on the card. Switching from one title to the next swaps the picture in the same frame. .stage.is-open hides the card at once.
- Pointer over the card: today moving onto it would fire hoverOut (shell.ts :525-532), because the card is not a .col, and the card would vanish under the pointer. The mock shows the cursor on the card. In onPointerOut, when relatedTarget is inside .home-card, keep the lit column lit. When the pointer leaves the card for anything that is not a .col, hoverOut that column. A click on the card opens the lit column's section through the same open(id) path. The card is not focusable and is not a link. The title's link stays the one accessible route.
- Desktop pointers only: the card is display: none at max-width 860px and on (hover: none), next to route.css:431's .col__art rule. A phone or touch tablet fetches no card picture. Verify that with request logs.
- .col__art and .col__card are retired from the markup: remove the span and the art host. ensureArt in shell.ts finds no host and returns (:146), and drawArt is never passed. Keep data-art / data-seed only if a test or shell.ts still needs them, and say which.

4.4 The card's look, styled from the mock and the same in both themes.
- Frame: the existing prompt-42 double frame tokens (--card-frame-outer, --card-frame-inner, --card-frame-inset), now on .home-card. Outer border plus an outline pulled inside by its offset, exactly as home.css:301-310 does for .col__art::after today. Move that rule; do not copy it.
- Picture area: the top ~81% of the card (token), the picture cover-fitted. The owner's five uploads are 1200 × 3000 portraits, close to the card's own shape. Give it a light grade token (--home-card-grade, a CSS filter such as brightness/contrast/saturate) so daylight pictures sit in the dusk scene. Fit it so a picture's mean luminance inside the card lands within ±10% of the mock card's mean, measured with sharp on the five real pictures. Report the five numbers. A filter is fine here: nothing is background-attachment: fixed any more.
- Pool edge: a 1px pale line at the waterline (token colour, sampled from the mock's pool edge).
- Reflection: the bottom ~19% shows the picture's own lower band, mirrored. Use a second <Image> of the same src with scaleY(-1), positioned so the mirror line is the waterline, darker and slightly blurred (tokens: brightness about 0.55-0.65, blur about 1px). Add a gradient that darkens toward the bottom and faint horizontal streaks (a repeating-linear-gradient overlay at very low alpha) so it reads as water and not as a copy. Do not use -webkit-box-reflect: Firefox has none. The second <Image> shares the URL and costs no second download. Verify that.
- The cursor ring's magnet list (cursor.ts:18) is unchanged. The ring sits wherever the pointer is.

4.5 The wordmark (home.css:174-178). Delete the rule that sets --f-display, --photo-fs-name and --photo-tr-name on .wordmark on the English index, and delete the two tokens from globals.css. The name then takes shell.css's .wordmark (--fs-sm, --tr-mid, Futura) exactly as on /en/about. Measure the name's box and glyph extents on /en and on /en/about at 1280 × 720 and 1440 × 900: identical size and position. Only the colour and halo differ (photograph white with --photo-text-shadow). Prompt 41's "the brand name uses the serif" decision is reversed. Strike it through in AGENTS.md 41.4 with a pointer to prompt 43. Keep the cream tile.

4.6 The backdrop's grade (scripts/grade-landing.mjs → public/home/landing-dusk.jpg).
- Prompt 41 measured the mock's photograph against landing.jpg cover-fitted: per channel, mock ÷ photograph is about 0.60-0.68 in the sky, 0.63-0.69 on the mountains, 0.68-0.73 on the pool and 0.83-0.87 in the sunset. That is a curve, not a flat multiplier.
- The script reads public/home/landing.jpg and design/home/landing-idea.jpg. It cover-fits the photograph to 1280 × 720, masks out the mock's chrome (masthead, row, card, footer), and fits a per-channel tone curve (a monotone lookup table per channel, or a per-channel gamma-and-gain, whichever fits better) from photograph to mock. It applies the curve to the full-size landing.jpg and writes public/home/landing-dusk.jpg (quality 90, mozjpeg). Print the fitted parameters and record them in AGENTS.md. Keep landing.jpg as the source.
- HomeBackdrop uses landing-dusk.jpg. The `unoptimized` prop existed only so prompt 42's crops matched the backdrop byte for byte (HomeBackdrop.tsx:12-17). Remove it and rewrite that comment, so next/image serves a resized WebP/AVIF. Keep `preload`, sizes="100vw" and alt="". Check next.config for images settings that would block it, and confirm the response still carries the preload Link header.
- Measure success with the existing home-1280-background job, re-pointed at a new reference: the mock itself, masked to the photograph regions only. Report its score before and after. Prompt 41 got 99.5% against the UNGRADED cover-fit, which is the wrong reference now.

4.7 The rail motion (shell.ts). The vertical wipe that stood up at a column's edge and swept across five columns is replaced by a HORIZONTAL rail that lives on the row. It reuses the #wipe element, restyled in home.css. Override shell.css's .wipe there, unscoped, since it renders only on the index: 1px tall, spanning the stage between the --stage-x gutters, a horizontal gradient transparent → --t-hi → transparent. Before is-open it reads as the photograph's white. After, the re-pointed tokens fall back to the theme's ink, so it reads on both grounds. Only transform, opacity and clip-path are animated, as shell.css's header requires, and every step goes through anim.ts's animate/stagger with EASE curves.

Open, from the row (keep the queue, pendingNav, the FLIP and onChange timing as they are):
- t = 0: the card hides at once (hover cleared, as now). The rail stands up on the row's centre line: scaleX 0 → 1 from the active title's centre (transform-origin at that x), about 240ms, EASE.expo. At the same time, every connector retracts toward the active title: scaleX 1 → 0, with transform-origin on the end nearer the active column, about 360ms, staggered outward 40ms. The sibling titles fade out with the existing stagger and also drift a few px toward the active title (transform), so the row visibly folds into the chosen word.
- t ≈ 140ms: the photograph folds onto the rail. Animate .home-backdrop's clip-path from inset(0 0 0 0) to a zero-height band on the rail's line (inset(railY 0 calc(100% − railY) 0)), about 520ms, EASE.expo: the picture closes like a lid onto the line. Query .home-backdrop from the document; it is null off the index, so guard it. Today the backdrop fades out with a CSS opacity transition under .stage.is-open (home.css:36, :42). Remove that transition. The FLIP adds is-open at t = 300ms, so the fold must not be cut short there: carry opacity 1 in the same animation (fill until it finishes), then let the CSS open state hold it hidden. Say how you did it.
- t = 300ms: the existing swap and per-glyph FLIP run unchanged. The title flies up to the corner. While it flies, the rail RISES with it, from the row's line to the line where the section's title lands (the head row's bottom edge), about 560ms, EASE.expo. Then it lies down: scaleX 1 → 0 toward the inline start, where the title ends, about 240ms, EASE.in. Use the existing marks call (moveMarks) unchanged.
- The whole open still settles within OPEN_MS plus the existing tail. Measure it: onChange (the route push) must not be later than today's.

Close, back to the row (runClose): the reverse. The rail stands at the head line under the title. The glyphs FLIP back and the rail descends with them to the row's line. The photograph opens from the rail outward (clip-path from the band to inset(0)). The connectors draw out from their titles (scaleX 0 → 1). The sibling titles return nearest first with the existing stagger. The rail lies down into the active title's connectors.

Reduced motion: reduced() already makes sweep() return. Make the new rail, fold and connector animations return too, so the photograph and lines switch at once. The durations collapse to 1ms through the tokens anyway; check both.

Clean-up: the rail and the backdrop must end with no inline transform, opacity or clip-path left behind, and resetColumnState must clear whatever the new code wrote: the rail, every .col__line and the backdrop. The App Router keeps the index mounted and hidden across a navigation (shell.ts :640-665 explains why), so a leftover inline clip-path would leave the photograph folded when Back returns to the index. Add a shell.test.ts case for exactly that: open, destroy, then assert that no inline clip-path, transform or opacity remains on .home-backdrop, #wipe or any .col__line. Keep every existing shell.test.ts case passing, updated only where the vertical rules' stagger was asserted.

Phones (860px and below, stacked rows): the same rail and fold run from the tapped row's centre line. They work unchanged with no connectors, because the lines are display: none there.

4.8 Retire prompt 42's slice machinery. Delete everything listed under scope, and the .col__card, lift, sweep and snap rules in home.css (:206-354). Remove the home-cards.css import. Leave struck-through pointers in AGENTS.md 41.5 and 42 that name prompt 43. Do not rewrite those sections. Grep for card-src, home-img-w, card-slot, home:cards and card-sweep afterwards: none may remain outside AGENTS.md.

5. DECISIONS

Taken with the owner before this prompt was written:
- The card shows each section's OWN dashboard picture (index-card cover upload, falling back to the shipped banner), styled in CSS to the mock. These are not baked image files: changing a picture in /dashboard/index-cards changes the card.
- The card has one fixed place, at the end of the row, as in the mock. It does not follow the hovered title.
- No fade: the card appears, swaps and disappears instantly, and the glass sweep is gone.

Assumptions made when this prompt was written. If one is wrong, stop and say so before building:
- The --stage-x gutter stays. The mock's chrome is at 50px and ours at 9.5vw (122px at 1280). Matching it on the index alone would make the wordmark jump at the transition and would contradict "the name exactly as on the other pages". So the row and the card keep the mock's distances measured from the chrome, and the page-wide comparison carries a ~72px horizontal offset. If the owner wants the mock's 50px gutter, that is a site-wide change to the --stage-x token, for another prompt.
- /fa's row runs right to left, with the card at the left. A horizontal row of Persian words reads right to left, and i18n.css:125's own comment says that was always intended. If the owner wants /fa physically identical to /en, drop the RTL row rule. Nothing else depends on it.
- The mock's hamburger icon is not built (the site has no menu; the owner decided this in prompt 41), and its "2024" stays the current year.
- The owner's index-card uploads are 1200 × 3000 portraits (projects, design, media, about and contact all have one in production, alt text "."). The card is designed for that shape. A landscape upload will be cropped by cover.

Open decisions. Do not resolve these silently; record whichever you choose in AGENTS.md:
- The grade's exact form (lookup table or gamma/gain) and the card picture's grade strength. Recommended: whichever scores higher on visual-compare, with the numbers.
- Whether the card's pool-edge line and reflection height should follow each picture's own horizon. Recommended: no. One fixed waterline at 81% keeps the card stable as the pictures swap.
- If the five slot widths taken from the mock cannot hold Persian titles at /fa's size at 861-1024px: recommended, let the connectors take the slack down to their minimum, and below that drop the row to the stacked layout at a higher breakpoint. Say which width.

6. ARCHITECTURE NON-NEGOTIABLES

- app → modules → common, one way. ColumnShell and HomeBackdrop stay Server Components in common/components/layout. No 'use client' is added. The hover logic stays in shell.ts, which is already inside the client boundary through ShellTransition.
- No colour, radius, duration, size or z-index literal in a component or in home.css. Every new value is a token in src/app/globals.css, with a comment saying what it was sampled or measured from.
- shell.css stays verbatim. Override in home.css, imported after route.css and before i18n.css.
- Only transform, opacity and clip-path are animated. Nothing animates top, left, width, height or letter-spacing.
- Logical properties wherever direction matters. Physical properties only for a transform's axis, with the RTL sign handled the way home.css:343 does it today.
- next/image for every picture. No raw <img>.
- No `any`. No ignoreBuildErrors / ignoreDuringBuilds / --no-verify. No file-level or blanket eslint-disable.
- No new dependency. sharp and playwright-core usage stays in scripts and scratch.
- Reuse what exists: main's picture branch, the prompt-42 frame tokens, anim.ts's helpers.
- Every link resolves to a real page. The title links are unchanged.

7. VERIFICATION

npm run typecheck && npm run lint && npm run build && npm run test

All four pass, or the change is not done.

Then check it in a browser. Run a production build with next start on port 5624 (the port .claude/visual-compare.json uses), with TURSO_DATABASE_URL pointing at a scratch copy of data/kavan.db and UPLOAD_DIR at a scratch copy of the live uploads (docker cp kavan_studio:/data/uploads <scratch>). Never use the originals. The real index-card pictures are only in that volume, under /data/uploads/2026/10/. Use playwright-core with the cached Chromium at /root/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome. Stop servers by their own pid, never with pkill -f.

- visual-compare against design/home/landing-idea.jpg at 1280 × 720, /en, dark theme. Keep home-1280-mock (at rest) and home-title, home-wordmark, home-footer-set, home-switches and home-footer-copy. Add home-1280-mock-hover: the page with the column whose card best matches the mock's picture (the about card, the A-frame at dusk) hovered and the pointer parked at the card's centre. Add home-row: a crop of the title row with its connectors. Add home-card-frame: the card box, with the picture interior masked, because the picture is a different photograph by decision. Report every job's score before (prompt 42's build) and after, each remaining failing region with its cause, and what the masks cover. Do not edit a reference, loosen a threshold or add a mask to make a job pass. home-wordmark is now expected to differ from the mock, since the name is Futura by decision; say so.
- Geometry at 1280 × 720 against the mock's numbers in 4: every title start, every line's ends and the card's box, offset by the gutter difference. ±4px, or say why not. Then 861 × 700, 1024 × 768, 1440 × 900, 1920 × 1080 and 2560 × 1440 on /en and /fa: no overlap, no horizontal scroll, every line at least its minimum, and the card inside the stage.
- Hover: hover each title in turn. The matching picture is visible in the same frame (sample opacity and visibility within 16ms: no intermediate value). Move from a title onto the card: it stays. Leave: it disappears at once. Click the card: the lit section opens. Use the keyboard: Tab to each link and the card shows. On /fa, the arrows move by visual direction.
- Requests: desktop fetches the five card pictures at low priority after load, each URL once, with the reflection adding no request. 390 × 844 (isMobile) and 1024 × 768 (hasTouch, hover: none) fetch none.
- The wordmark on /en and /en/about: identical box and glyph extents (4.5).
- The motion: record opening Projects and About at 1440 × 900, and closing with Escape mid-way and after landing, with a CDP screencast (every compositor frame) on /en and /fa. Report the rail's y over time, the backdrop's clip edges over time, the connectors' scales, the route-push timestamp against prompt 42's, and any frame where a glyph jumps. Then go Back to the index after landing and confirm the photograph is whole, the lines are drawn, and no inline style is left (4.7). Repeat once with prefers-reduced-motion.
- Section pages: /en/projects, /en/design, /en/media, /en/about and /en/contact, and the same under /fa, in both themes, pixel-compared with prompt 42's build (clock hidden). Expect 0 differing pixels outside the Google Maps iframe.
- Both themes at 1440 × 900 on the index, at rest and with a title hovered: identical apart from the theme button.

Report anything you could not verify, and why: for example Safari, Firefox, a real pointer, DPR 2, or a GPU-composited browser.

8. THEN

1. Update AGENTS.md with a new section, "The front page as the mock: one row, a picture card and a horizontal rail (prompt 43)", after the prompt 42 section and before "Deviations from the architecture playbook". Include a file table, then 43.1 the row, 43.2 the connectors, 43.3 the card, 43.4 its look, 43.5 the wordmark, 43.6 the grade, 43.7 the rail motion and 43.8 what was retired. Give what was measured before and after for each, every decision from 5 (the three owner choices, the assumptions and how each open decision was resolved), and the visual-compare table. Add one-line struck-through pointers to prompt 43 in 41.4 (the brand name serif), 41.5 (the crop script), 42.1 to 42.5 and 41.6 (the grade), and in route.css's and ColumnShell.tsx's prompt-42 comments. Do not rewrite those sections.
2. Switch to Sonnet at medium effort and commit the work following the git-flow skill (.claude/skills/git-flow): one logical change per commit (the slice retirement, the grade, the row and connectors, the card, the wordmark, the rail motion, the visual-compare jobs, the AGENTS.md record), type(scope) subjects from feat|fix|docs|style|refactor|perf|test|chore with a scope, why-first bodies, and body lines of 100 characters or fewer. Keep the Co-Authored-By trailer on every commit. If the git-flow script drops it, amend with git commit --amend --no-edit --trailer "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>". The branch is already prompt-43-index-row-picture-card-rail from step 0: commit onto it, and do not let git-flow create or rename a branch. Do not merge, push or deploy. Never commit to main.

Work on a new branch: prompt-43-index-row-picture-card-rail. Create and switch to it before making any changes.
````

---

> Send while prompt-42-home-card-reflection (tip 81e8ac7) is checked out. It does not need to be merged.
