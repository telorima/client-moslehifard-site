# The mock's single title row, with each column's own tall picture on hover

**Prompt 45**

The owner looked at prompt 44 and wants the index back in landing_Idea.jpg's arrangement: the five titles on ONE horizontal line, joined by hairlines. They do not want prompt 43's single picture card that swaps its image. Each title is the head of its own vertical column. Hovering a column shows a tall picture filling that whole column behind its title, with no padding, using the same reveal as before (fade, double frame, one glass sweep). The hover pictures change to five new pictures made from the backdrop photograph itself, one set per theme.

---

## Prompt 45 — One title row, a full-column picture per section on hover, five pictures cut from the backdrop

- **Model:** Opus 5 · high
- **Branch:** `prompt-45-index-row-column-hover-art`
- [ ] Sent

Files touched: ColumnShell, home.css, route.css (the inset and comments only), globals.css tokens, shell.ts and its tests, home-photo.test.tsx, a new sharp script plus ten WebP files in public/home/hover/, visual-compare.jobs.json (comment only, unless step 7 says otherwise), and AGENTS.md. There is no migration and no new dependency.

````text
0. BRANCH

Work on a new branch: prompt-45-index-row-column-hover-art. Create it and switch to it before you change anything. Branch it from prompt-44-theme-backdrop-rows-webp, which should be the checked-out branch (tip d05fb8c). Prompts 41 to 44 are finished but not merged into main, and this prompt builds on all four. If a different branch is checked out, or the tree has tracked changes, stop and say so.

You run as root. Git works in this folder as root because the folder is in the global safe.directory list. Do not su to another user and do not chown anything.

Some untracked files in the working tree belong to other people: landing.jpg, landing_Idea.jpg, landing_night.jpg, prompts/prompt-41-42.html, prompts/prompt-43.md, prompts/prompt-44.md, prompts/prompt-45.md and uploads-docker-20260923-130019.zip. Do not stage, commit, move or delete any of them.

1. READ FIRST

AGENTS.md is about 700 KB, so do not read it whole. Run grep -n '^#\{1,3\} ' AGENTS.md, then use sed -n to read only these sections:
- "Architecture", "Verification" and "Bans".
- "The art, motion and component layers (prompt 3)": only the part "What changed in the shell port, and why". shell.ts is the most delicate file in the repo.
- "The card reveal: the background's own slice with a glass sweep (prompt 42)", whole. Its column hover is the "old version" the owner wants back.
- "The front page as the mock: one row, a picture card and a horizontal rail (prompt 43)": 43.1 the row, 43.2 the connectors and 43.7 the rail motion (about lines 9434-9660). The title row and its hairlines come back here in a new geometry. The card does not.
- "A backdrop per theme, full-width index rows with the old hover, WebP in public/ (prompt 44)", whole (about lines 9716-9995). Its rows are retired here. Its backdrops, its reveal and its WebP work stay.

Then read the matching guides in .claude/skills/nextjs-app-architecture/references/, starting from its index. You need next/image and Server Components. Load the responsive-contract skill (/root/Chats/.claude/skills/responsive-contract) for the row between 861px and 2560px. Load the visual-compare skill (/root/Chats/.claude/skills/visual-compare) before you build.

Then read these files:
- src/common/components/layout/ColumnShell.tsx (whole, 179 lines). .col__art at :138-151 holds one next/image .col__photo (the upload, else section.banner, :126) and the empty .col__glass span. ROW_IMAGE_SIZES at :108 is sized for prompt 44's full-width rows.
- prompt 43's markup, with git show prompt-43-index-row-picture-card-rail:src/common/components/layout/ColumnShell.tsx. Read only the .col__line connector inside .col__title. Ignore .home-card.
- src/common/styles/home.css (whole, 444 lines):
  - the backdrop per theme (:38-63), which you keep;
  - the five full-width rows (:247-270) and the title at the row's inline start (:282-291), which this prompt retires;
  - the reveal (:310-326), the frame (:336-345) and the glass sweep (:363-394), which you keep;
  - the rail (:408-416), which you keep.
- prompt 43's row CSS, with git show prompt-43-index-row-picture-card-rail:src/common/styles/home.css. Read the row block (about :219-354): the title as an in-flow flex row of [link, hairline], the hairline's gaps, minimum and vertical offsets per locale, the hidden .col__rule and .cols::after, and the /fa direction rule. Read git show prompt-43-index-row-picture-card-rail:src/app/globals.css too, for --home-line-gap clamp(0.5rem, 1.56vw, 1.5rem) (:334), --home-line-min, --home-line-y-en 0em and --home-line-y-fa 0.1em (:339-340), and their comments.
- src/app/globals.css:315-335. These are the --card-frame-* and --card-sweep* tokens, which you keep, and --row-art-inset / --row-title-pad (:331-332), which are prompt 44's and are retired here. Read also --stage-x (:406, 8vw at :561), --head-h and --foot-h (:404-405, :559-560) and --photo-fs-title (:290).
- src/common/styles/shell.css:130-170 (.col__art: absolute, inset 0, opacity 0, the --d-md/--e-out transition) and :300-320 (the stacked rows under 860px). shell.css is a verbatim port. Never edit it; override in home.css.
- src/common/styles/route.css:
  - :328-350: .col is container-type: size, and .col__hit::after is the stretched hit area in cq units;
  - :425-440: the (max-width: 860px), (hover: none) rule that sets .col__art to display: none;
  - :488-510: .col__art { inset-inline: 5% } at :495, and the vignette's removal;
  - :915-933: .col__photo, which rests at scale(1.06) and relaxes to scale(1) under .col:hover.
- src/common/styles/i18n.css:120-155 ([dir="rtl"] .cols row-reverse, and its stacked override under 860px).
- src/common/lib/motion/shell.ts (whole, about 949 lines). Read:
  - light/hoverIn/hoverOut/setRule (:218-250);
  - rowLineY (:286) and railOriginX (:292);
  - driftRows (:330), foldBackdrop, railOpen (:372) and railClose (:419);
  - runOpen (:607) and runClose (:677);
  - the arrow keys (:795-815) and resetColumnState (:855).
  Then diff against prompt 43's version: git diff prompt-43-index-row-picture-card-rail prompt-44-theme-backdrop-rows-webp -- src/common/lib/motion/shell.ts. Prompt 43's line drift along the inline axis and its RTL arrow swap (prompt 43 :874-881) are what you partly bring back. Read src/common/lib/motion/__tests__/shell.test.ts too.
- src/common/components/layout/__tests__/home-photo.test.tsx (it asserts the upload/banner per row at :79-125).
- src/common/constants/site.ts:60-130 (NAV order and ids: projects, design, media, about, contact).
- scripts/convert-public-webp.mjs, whose sharp settings the new script reuses, and visual-compare.jobs.json.
- Look at these yourself: landing_Idea.jpg (the owner's mock, also at design/home/landing-idea.jpg), public/home/landing.webp (the light theme's photograph, 1364 × 768), public/home/landing-night.webp (the dark theme's, 1280 × 720), and the five pictures prompt 44 shows on hover today (the banners in public/banners/ and the uploads).

2. GOAL

When this is done, above 860px and at rest (.stage:not(.is-open)):

(a) The index is five equal columns side by side across the content width, between the --stage-x gutters and from the head row's bottom to the foot row's top. This is the original shell.css desktop geometry, which is also what the open-state FLIP was written against. No vertical rule is drawn anywhere: .col__rule and .cols::after are hidden at rest, as on prompt 43's row.

(b) The five titles sit on ONE horizontal line, as in the mock. Every title is at the same height: the column's vertical centre. Each title is at its column's inline start, --home-line-gap in from the column's edge. The numeral 01-05 sits above it as today. A 1px hairline in --photo-rule runs from --home-line-gap after each title's end to its own column's inline end. The next title then starts --home-line-gap after that boundary, so the gap is equal on both sides of every title. The last title (Contact) has no trailing hairline (step 5 says why). Read in order, the row looks like the mock: 01 PROJECTS ——— 02 DESIGN ——— 03 MEDIA ——— 04 ABOUT US ——— 05 CONTACT. Each hairline sits on the caps' middle, using prompt 43's per-locale offsets. /en runs left to right. /fa runs right to left, with Projects at the right, as prompt 43 did.

(c) Hovering a column, or focusing its link, shows that section's picture filling the WHOLE column box: full column width and full column height, with no inset (the owner's "remove the padding"). The title, numeral and hairline stay on top. The reveal is exactly the one in place now, from prompts 42 and 44:
- the picture fades in on shell.css's own transition (--d-md, --e-out) to full opacity;
- it rests at scale(1.06) and relaxes to scale(1);
- prompt 42's double hairline frame is drawn on the box's edges;
- ONE glass sweep crosses the box per hover, along the inline direction as prompt 42 did on its columns.
Leaving the column fades the picture out. The whole column is the hover and click target. There is no separate picture card anywhere.

(d) The hover pictures are five NEW pictures per theme, made from the backdrop photograph itself (step 4.3). The dark theme's five come from the night photograph and the light theme's five from the day photograph. Each one is a close view of a different part of the same scene, close in colour and light to the backdrop, so hovering reads as looking closer into the photograph, not as a different photograph. Dashboard index-card uploads and the shipped banners are no longer shown on the index.

What must NOT change:
- The backdrop per theme (prompt 44), the masthead, the footer, the Marcellus titles and their size and tracking, the numerals, and the --photo-* chrome colours.
- The phone and touch index (under 860px, or hover: none): shell.css's stacked rows, centred titles and no hover picture. No hover picture is fetched there.
- Every section route (/projects, /design, /media, /about, /contact and the detail pages), in both themes and both locales. It must be pixel-identical to prompt 44's build with the clock hidden.
- The open state's layout (.stage.is-open). Every new rule is scoped to .stage:not(.is-open), so the FLIP's destination stays exactly what it is.
- The dashboard, the index_cards schema and its editor. Titles still come from listIndexCards.

3. SCOPE

In scope:
- ColumnShell.tsx:
  - the .col__line connector inside .col__title, back from prompt 43;
  - .col__art holds the generated pictures, one per theme, instead of the upload or banner;
  - the header comment and ROW_IMAGE_SIZES, renamed and re-derived for a column box.
- home.css:
  - delete prompt 44's full-width rows and its row-start title rules;
  - add the row of titles over equal columns;
  - hide the rules at rest;
  - zero the art inset at rest;
  - add one picture per theme. The reveal, frame and sweep rules stay as they are.
- globals.css:
  - delete --row-art-inset and --row-title-pad;
  - restore --home-line-gap, --home-line-min and --home-line-y-en/-fa from prompt 43, with their comments;
  - add any token the pictures need, with a comment.
- route.css: comments only (pointers to prompt 45). The 5% inset is overridden in home.css, at rest above 860px only. Leave route.css's rule as it is.
- shell.ts and shell.test.ts: whatever the columns-plus-one-line layout needs (4.4).
- A new scripts/make-home-hover.mjs and its output: public/home/hover/<section>-day.webp and <section>-night.webp, ten files.
- home-photo.test.tsx and AGENTS.md.

Out of scope:
- shell.css. It stays verbatim.
- flip(), GLYPH_STEP, OPEN_MS, ROW_FOLD_MS, the marks, cursor.ts, the backdrops, the masthead switches and the footer.
- The open-state layout rules.
- Uploaded media, the dashboard, and public/banners/*.webp. The banners stay on disk; the section pages and the dashboard may still use them. Grep before you call one unused, and do not delete any.
- Any AI or online image service. The pictures are made locally by sharp from the owner's own photographs.

Do not refactor any of these in this pass. If one of them blocks the work, stop and say so.

4. SPECIFICS

4.1 The row of titles over five columns (home.css, min-width 861px, under .stage:not(.is-open)).
- Delete prompt 44's block that turns .cols into a column and restyles .col__rule/.cols::after as horizontal lines (home.css:247-270). Delete the row-start title and hit-area rules (:282-291). shell.css's own desktop rules then give five equal columns again. Check with a screenshot that they do.
- Hide .col__rule and .cols::after at rest. On /fa, make the columns run right to left with Projects at the right. Prompt 43 did this by setting flex-direction: row at rest, which outranks i18n.css's [dir="rtl"] .cols row-reverse. Confirm on screen which rule gives Projects at the right, because prompt 42 found the two cancel. Scope the rule to .stage:not(.is-open), so the open state keeps its own direction.
- The title is .col__title, still the absolutely positioned box the per-glyph FLIP measures:
  - it is vertically centred in the column, as shell.css centres it;
  - it spans from --home-line-gap inside the column's inline start to the column's inline end;
  - it is a flex row of [link, .col__line], aligned centre;
  - .col__line is flex 1, min-inline-size --home-line-min, margin-inline-start --home-line-gap, 1px, background --photo-rule, and translateY by --home-line-y-en, or --home-line-y-fa on /fa (prompt 43's measured values).
  - The last column's .col__line is display: none.
  - .col__line is aria-hidden and display: none in the open state and under 860px.
  Before you finish, check the open state's corner rule (shell.css, top: 0; left: 0, and right: 0 on /fa). The active title must still fly from its place on the line to the same corner. Confirm it in the screencast (step 7).
- The hit area is the whole column. .col stays container-type: size (route.css:346), and .col__hit::after's 100cqw × 100cqh is walked back from the title's offset so it covers the column exactly. Measure it at three widths.
- Titles never wrap. If a title plus its gaps is ever wider than its column, the hairline shrinks to --home-line-min. If even that does not fit, the title must not overlap the next one: measure the narrowest width at which every title still fits in /en and /fa, and report it. Prompt 43 measured ABOUT US at 85px in Marcellus at 1280. The column there is about 207px.

4.2 The picture fills the column, with no padding.
- At rest above 860px, .col__art is inset 0 on all four sides of the column. This overrides route.css:495's inset-inline: 5% in home.css. The box is then exactly the column: about 207 × 562 at 1280 × 720, 233 × 702 at 1440 × 900 and 310 × 842 at 1920 × 1080. Measure these and record them.
- The frame (.col__art::after) and the sweep (.col__glass::after) draw on that box unchanged. The sweep's overhang term is 50cqh × tan(skew), and cqh is the column's height again. Check that the band leaves no visible cut at the box's top and bottom, as prompt 42 measured.
- Keep the reveal rules as they are (home.css:310-326, the open-state visibility: hidden included), the scale(1.06) → 1 relaxation, and object-fit: cover, centred.
- Two adjacent columns' boxes share an edge. Only one is lit at a time (light() in shell.ts), so only one frame shows. Confirm that while the pointer crosses a boundary.
- Touch and phones: route.css's (max-width: 860px), (hover: none) rule keeps .col__art display: none. Under 860px the stacked rows keep shell.css's geometry, and no picture is fetched.

4.3 Five pictures per theme, made from the backdrop.
- Write scripts/make-home-hover.mjs. It uses sharp, which is already in node_modules as Next's dependency, so add nothing to package.json. Its sources are public/home/landing.webp (day) and public/home/landing-night.webp (night). They are the same scene at 1364 × 768 and 1280 × 720. Its output is public/home/hover/<id>-day.webp and <id>-night.webp, where <id> is each NAV id (projects, design, media, about, contact). Use convert-public-webp.mjs's photograph settings (q80, effort 6, smartSubsample). Print a table of file, crop rectangle, zoom, output dimensions and bytes.
- Each picture is a PORTRAIT crop of its source. The crop rectangles are constants in the script, one per section per theme, picked by looking at both photographs. Each crop shows a close view of one part of the scene. Recommended subjects (choose the exact rectangles yourself, and keep the same subject in both themes):
  - projects: the lit glass living room under the roof;
  - design: the cantilevered roof's edge and the pines above it;
  - media: the terrace lantern and the lit trees beside it;
  - about: the lone pine against the mountains and the valley lights;
  - contact: the infinity pool's reflection and the horizon.
- The rules for the crops:
  - The aspect is the column box's. Take the median of the three measured boxes (about 1 : 2.7). object-fit: cover then crops almost nothing at the common sizes.
  - Zoom 1.15× to 1.5× relative to how that part appears in the cover-fitted backdrop at 1280 × 720, so the picture is visibly closer than the backdrop behind it.
  - A crop must NOT be the backdrop strip directly behind its own column at 1280 × 720 or 1440 × 900. If it were, the hover would change nothing visible. Check each one and record its overlap.
  - Never upscale past the source's own pixels. Output at the crop's native size, and report the effective resolution against the column's rendered height at DPR 1 and DPR 2.
  - Keep colour and light close to the backdrop. Allow at most a gentle exposure lift of about 6% mean luminance, the lift prompt 42 measured as reading as "lit" without looking like another photograph. No hue shift, no filter look, no flip, no blur. If no lift reads better, use none, and say which you chose.
- ColumnShell renders two next/image elements in each .col__art, before .col__glass: .col__photo.col__photo--night (src '/home/hover/<id>-night.webp') and .col__photo.col__photo--day (src '/home/hover/<id>-day.webp'). Both get fill, alt="" (decorative; the title link names the section), loading="lazy", fetchPriority="low", and a sizes value derived from the cover-fitted rendered width. Put the derivation in its comment, as ROW_IMAGE_SIZES did. home.css shows the night one by default and the day one under html[data-theme='light'], with display: none on the other and no transition, exactly as the backdrop does (home.css:52-60). A display: none lazy image is never fetched, so a desktop fetches five pictures, not ten. Verify that. Toggling the theme then fetches the other five on demand. Report what that toggle costs.
- The upload/banner choice (ColumnShell:126) and the mediaUrl import go if nothing else in the file uses them. ColumnShell still takes cards, for the titles.
- Measure title contrast while each column is lit, in both themes, with prompt 44's method (mean / brightest 5%). Prompt 44 found Projects' bright upload made its title hard to read. Report the new numbers. If a title falls below 4.5:1 at its mean, choose a different crop for that section rather than adding a scrim.

4.4 shell.ts.
- rowLineY (:286) must return the TITLE LINE's y: the active title's vertical centre, which is the same for all five columns. It must not return the column's centre. The rail stands up there and the photograph folds onto it, as on prompt 43's row. railOriginX already uses the active title's centre x.
- The sibling titles drift ROW_DRIFT along the INLINE axis toward the active column while the stagger fades them, within ROW_FOLD_MS. This is prompt 43's direction. Replace driftRows with that, keep composite: 'add', and rename it to match.
- The hairlines: do not bring back prompt 43's retract/draw steps unless they are needed. The stagger fades each .col__line with its column; check that in the screencast. If a hairline is left visibly behind at the swap, fade it with its own title in the same stagger, and say so. resetColumnState must clear any inline value you add on a .col__line.
- setRule (:244) brightens the rules around a lit column. At rest the rules are hidden, so it has no visible effect. Leave it.
- Arrow keys: the row is horizontal again. ArrowRight and ArrowLeft move by VISUAL direction, swapped when isRTL(), as prompt 43 did (prompt 43 :874-881). ArrowDown is the next section and ArrowUp the previous one, in both locales. Update the comment at :797-799.
- Keep every shell.test.ts case passing. Change a case only where it asserted the rows' block-axis drift or the unswapped arrows. Keep prompt 44's hover → open → destroy case, and extend it to every .col__line.

5. DECISIONS

These are the owner's requests, as given:
- "I want the showing cards will be the same as landing_Idea.jpg. The 5 cards will show in a single line with a horizontal line. But I don't want the hovering image to be a single section where hovering a card changes that single image. While the user hovers a single card, the hover image shows in a vertical way, as the background of the card. I want the exact hovering of the old version, but the cards' look outside hovering changes. Also remove the padding for showing the hovering image."
- "Change the index card hovering image, and generate 5 images that relate to the background, not so different from the background."

The owner was not available, so these interpretations were made without them. If one is plainly wrong once you see the result, stop and say so before you commit:
- "A single line with a horizontal line" means prompt 43's title row and connecting hairlines. "Not a single section" means no end card. "Vertical, as the background of the card" means each title owns a full-height column whose picture appears behind it. The columns are five EQUAL fifths of the content width, not the mock's uneven slots (prompt 43's --home-slot-1..5): an uneven slot would make Contact's picture 102px wide. Equal columns are also the geometry the open FLIP was written for. So titles land at x = gutter + gap + k × column width, not at the mock's measured x. Report both sets of numbers at 1280.
- The mock's hairline after CONTACT led into the picture card. With no card it would lead nowhere, so it is dropped. If the owner wants it, it is one display rule.
- "The exact hovering in the old version" means the reveal now in place: shell.css's fade to full opacity, the 1.06 → 1 relaxation, prompt 42's double frame and one glass sweep, on the full column as in prompt 42. There is no colour-dodge lift on the box, because the picture is a new image, not the backdrop's own slice.
- "Remove the padding" means route.css's 5% inline inset (and any block inset) is zero at rest, so the picture is the column edge to edge.
- "Generate 5 images" means five per theme, ten files. The night backdrop would make a day crop look like a different photograph, which the owner said not to do. They are made from the owner's own photographs by sharp, with no AI service. "Not so different from the background" means a closer crop of the same scene with at most a gentle lift.
- The dashboard's index-card uploads and the banners stop appearing on the index. The editor still saves them, and nothing is deleted. Record this in AGENTS.md as something the owner should know: the dashboard's picture field no longer affects the front page.

These are open, so do not resolve them silently. Record what you chose in AGENTS.md:
- The exact crop rectangle for each section. Put screenshots of all five hovered columns, both themes, at 1440 × 900, in the report, so the owner can ask for different subjects.
- Whether a lift is applied, and how much.

6. ARCHITECTURE NON-NEGOTIABLES

- app → modules → common, one way. ColumnShell stays a Server Component in common/components/layout. Add no 'use client'.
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

Then check it in a browser:
- Run a production build with next start on port 5624, the port .claude/visual-compare.json uses.
- Point TURSO_DATABASE_URL at a scratch copy of data/kavan.db and UPLOAD_DIR at a scratch copy of the live uploads (docker cp kavan_studio:/data/uploads <scratch>). Never use the originals.
- Use playwright-core with the cached Chromium at /root/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome.
- Build prompt 44's build from a worktree at d05fb8c on port 5625, for the comparisons. A worktree needs cp -al of node_modules; Turbopack rejects a symlink out of root.
- Stop servers by their own pid, never with pkill -f.

Check these:
- Row: at 861 × 600, 1024 × 768, 1280 × 720, 1440 × 900, 1920 × 1080 and 2560 × 1440, on /en and /fa, in both themes, check that:
  - the five columns are equal and contiguous, and fill gutter to gutter and head to foot;
  - the five titles share one baseline (max Δy ≤ 1px);
  - there are four hairlines, each 1px on the caps' middle, with equal gaps each side of every title;
  - there is no vertical line, no overlap and no horizontal scroll;
  - /fa runs right to left.
  Report the titles' x at 1280 against the mock's (89/296/466/615/746 + the gutter offset prompt 43 used).
- Hover: hover each column, in both themes. Check that:
  - .col__art's box equals the column's box exactly (0px inset);
  - its opacity rises over --d-md;
  - the picture's scale goes 1.06 → 1, and the frame sits on the column's edges;
  - the sweep crosses once with no cut at the top or bottom;
  - leaving fades it out, and crossing a boundary lights exactly one column.
  Then use the keyboard: Tab to each link gives the same reveal, and the arrow keys move as in 4.4 on /en and /fa. Take one screenshot per section per theme, hovered, at 1440 × 900.
- Requests: on a desktop, five hover pictures are fetched at low priority, each once, and only the active theme's. A theme toggle fetches the other five. 390 × 844 (isMobile) and 1024 × 768 (hasTouch, hover: none) fetch none.
- Motion: record opening Projects and Contact (the two ends of the row) at 1440 × 900 with a CDP screencast of every compositor frame, on /en and /fa. Report:
  - any frame where a glyph jumps;
  - the rail's start line, which must be the title line's y;
  - the siblings' drift direction;
  - whether any hairline is left behind at the swap;
  - the route-push timestamp, against prompt 44's build.
  Go Back to the index: the photograph is whole and no inline style is left anywhere. Repeat once with prefers-reduced-motion.
- Section pages: /en and /fa projects, design, media, about and contact, in both themes, pixel-compared with prompt 44's build with the clock hidden. 0 pixels may differ outside the Google Maps iframe.
- visual-compare: run the six current jobs with --workers 1 on both builds and report before/after. The background jobs hide the chrome and must not move. The chrome jobs may move only where a title or hairline enters their crop; explain any change. Do not edit a reference, loosen a threshold or add a mask. Do not restore prompt 43's home-row or home-title jobs: equal columns deliberately leave the mock's slot positions (step 5). Add a line to the jobs file's _comment saying so.
- The picture script: paste its table and the crop-overlap check from 4.3.

Report anything you could not verify and why: for example Safari or Firefox (:dir(), tan() in calc), a real pointer, a real phone, or DPR 3.

8. THEN

1. Add a new section to AGENTS.md, after the prompt 44 section and before "Deviations from the architecture playbook": "The mock's title row over five columns, each with its own tall picture from the backdrop (prompt 45)". Include:
   - a file table;
   - 45.1 the row;
   - 45.2 the full-column picture;
   - 45.3 the generated pictures, with the script's table, the crop rectangles, the lift and the overlap check;
   - 45.4 the motion;
   - the decisions from step 5 (the owner's words, the interpretations, and how each open decision was resolved);
   - the visual-compare table;
   - "Verified, and what could not be".
   Add one-line struck-through pointers to prompt 45 in 44.2 (the rows) and 44.3 (the picture's source and inset), and in the prompt-44 comments in ColumnShell.tsx, home.css, route.css and globals.css. Do not rewrite those sections.
2. Switch to Sonnet at medium effort and commit the work following the git-flow skill (.claude/skills/git-flow). Make one logical change per commit:
   - the hover pictures and their script;
   - the row and the columns (ColumnShell, home.css, tokens);
   - the full-column picture;
   - the shell.ts changes and their tests;
   - the jobs comment;
   - the AGENTS.md record.
   Use type(scope) subjects from feat|fix|docs|style|refactor|perf|test|chore with a scope, why-first bodies, and body lines of 100 characters or fewer. Keep the Co-Authored-By trailer on every commit. If the git-flow script drops it, amend with git commit --amend --no-edit --trailer "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>". The branch is already prompt-45-index-row-column-hover-art from step 0: commit onto it, and do not let git-flow create or rename a branch. Do not merge, push or deploy. Never commit to main.

Work on a new branch: prompt-45-index-row-column-hover-art. Create and switch to it before making any changes.
````

---

> Send this while prompt-44-theme-backdrop-rows-webp (tip d05fb8c) is checked out. It does not need to be merged.
