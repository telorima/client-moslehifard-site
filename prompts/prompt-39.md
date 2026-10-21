# Section-page dots, borderless images, Vazirmatn for Persian text

**Prompt 39**

Three owner-reported changes, landed in one session. Every page except the index shows the six masthead dots spread across the header, the way the index showed them before prompt 38, and the current section is marked by a short bar. No photograph on the site has a hairline border or a grey ground around it. In Persian, the titles of works stay in Morabba and all other text switches to Vazirmatn.

---

## Prompt 39 — Spread masthead dots on section pages, photographs without frames, Vazirmatn for Persian body text

- **Model:** Opus 5 · high
- **Branch:** `prompt-39-section-dots-image-frames-vazirmatn`
- [ ] Sent

This covers the mark geometry in motion/marks.ts and its two drivers (MarkStepper and shell.ts), the photograph frames in panel.css and route.css, a new self-hosted Vazirmatn font in fonts.ts with the Persian font tokens in i18n.css and the [locale] layout, tests, and the AGENTS.md record. There is no migration and no new npm dependency. One font file and its licence are added under public/fonts.

````text
0. BRANCH

Work on a new branch: prompt-39-section-dots-image-frames-vazirmatn. Create and switch to it before making any changes. Branch it from prompt-38-frame-contact-palette-cofounders, which is the checked-out branch (tip c465854). Prompt 38 is finished but not merged into main, and this prompt builds on it. If the checked-out branch is not prompt-38-frame-contact-palette-cofounders, stop and say so.

You run as root. Git works in this folder as root because it is in the global safe.directory list. Do not su to another user and do not chown anything.

The working tree has untracked files that are not yours: data-dev/, prompts/prompt-25-27.html, prompts/prompt-28-30.html, prompts/prompt-31.md, prompts/prompt-32-36.html, prompts/prompt-37.md, prompts/prompt-38.md, prompts/prompt-39.md and uploads-docker-20260923-130019.zip. Do not stage, commit, move or delete them.

1. READ FIRST

AGENTS.md is about 630 KB. Do not read it whole. Run grep -n '^#\{1,3\} ' AGENTS.md, then use sed -n to read only these sections:
- "Architecture" (line 16), "Verification", "Bans" (around line 8495).
- "Type, themes and the scrollbar (prompt 17)", around line 3743.
- "Pargar's margins, two-up cards and true aspect ratios (prompt 18)", around line 3964. It explains why every plate is sized from the photograph's own ratio.
- "Index cards, Morabba, the primary grey and single-button toggles (prompt 20)", around line 4481. It brought Morabba back and hid the two outer marks at rest.
- The prompt 38 section, around line 8180, especially "38.3 — no dots on the index" (around 8274).

Then read the matching guides in .claude/skills/nextjs-app-architecture/references/, starting from its index. Load the responsive-contract skill (/root/Chats/.claude/skills/responsive-contract) for any breakpoint decision.

Then read these files:
- src/common/lib/motion/marks.ts (whole file, about 70 lines) and src/common/lib/motion/__tests__/marks.test.ts.
- src/common/components/layout/MarkStepper.tsx (whole file) and src/common/components/layout/__tests__/mark-stepper.test.tsx.
- src/common/components/layout/Stage.tsx (sectionSegment, is-open).
- src/common/lib/motion/shell.ts:256-300 (moveMarks), :400-480 (runOpen / runClose call moveMarks) and :640-652 (destroy clears the mark opacity).
- src/common/lib/motion/preload.ts:180-200 (the intro animates only the marks that rest visible).
- src/common/styles/shell.css:69-102 (.marks, .mark, the six --x positions, .mark--lead) and :305-320 (.marks is display: none at max-width 860px).
- src/common/styles/route.css:505-526 (the mark opacity transition and .stage:not(.is-open) .mark).
- src/common/styles/panel.css: .card__frame (:151), .detail__plate (:281), .person__plate (:359), .folk__plate (:378), .band (:561), .relate (:693).
- src/common/styles/route.css: .card__frame > img and the --crop / --square variants (:620-660 and around :1071), .detail__plate img (:667), .detail__plates / .detail__plate (:705-735), .gband__f and .gband__f--natural (:766-790), .person__plate img (:847), .relate__photo (:855), .team__plate and the co-founder frame (:1200-1215), .lbx-grid__cell (:1877).
- src/common/styles/fonts.ts (whole file) and src/common/styles/i18n.css:40-110.
- src/app/globals.css:258-290 (--f-sans, --f-serif) and :735-760 (the dashboard's Persian block).
- src/app/[locale]/layout.tsx:25-60 and :115-135 (the html className that carries morabba.variable on the Persian document only).
- The title elements: src/modules/projects/components/ProjectCard.tsx:54, ProjectDetail.tsx:82, archive/ProjectDetailClassic.tsx:71, src/modules/design/components/DesignCard.tsx:40 and DesignDetail.tsx:135, src/modules/media/components/MediaCard.tsx:65 and MediaDetail.tsx:215, src/common/components/lightbox/LightboxAside.tsx:80, and src/app/[locale]/(site)/not-found.tsx:27 (this one also uses detail__title, but it is NOT a work title).

2. GOAL

When this is done, these things are true on /en and /fa, in both themes:

(a) The index (/en, /fa, with no section open) still shows no masthead dots, exactly as prompt 38 left it.

(b) Every other page (/about, /contact, /projects, /design, /media, every detail page, and any section route) shows the masthead dots spread across the header on the column-rule positions, the way the index showed them before prompt 38. That means the four inner dots at 20%, 40%, 60% and 80% of the .marks box. The outer two positions (0% and 100%) stay empty, as prompt 20 decided, because those positions sit on the logo and on the theme and language switches. They no longer bunch into a centred stepper. The current section is shown by the lead mark (mark 0). It moves to the centre of the current section's column (x = (activeIndex + 0.5) / 5 of the width, mirrored in Persian) and is drawn as a short bar at full strength, between the dots. Today the lead mark sits at 0% and overlaps the logo's edge (visible as a dot just before the "M" at 1440 on /en/about); that goes away.

(c) No photograph on the site has a hairline border, a grey ground, or a strip of background around it, at any width. Today every photograph frame draws "background: var(--s-1)" plus "border: 1px solid var(--rule)", and the photograph is contained 1px inside it. On a phone at 390 wide, /en/projects/partovision-clinic-kelardasht shows the first photograph inside a visible grey frame, with the 1px hairline and a pale strip along its edges. The same frame is on every gallery photo, every project / design / media card, the team and co-founder portraits, and the viewer's grid cells. After the change the photograph's own pixels are the edge of the frame.

(d) On the Persian site (/fa/...), the titles of works are set in Morabba. That means project, design and media titles on their list cards, the big title on each detail page, and the work title in the viewer's sidebar. Every other piece of Persian text is set in Vazirmatn: descriptions, fact rows, navigation, the wordmark text, buttons, the index column titles, page titles, about, contact, the footer, and the 404 title. Latin runs inside Persian pages still fall through to Futura, as they do today. The English site is unchanged and loads no Persian font file.

Everything goes through the existing layers (app → modules → common), the existing components and their CSS. Every value is a token, every property is logical (inline/block, start/end), and there is no inline style beyond the --x and --ar custom properties that already exist.

3. SCOPE

In scope:
- src/common/lib/motion/marks.ts (the geometry), MarkStepper.tsx and shell.ts's moveMarks (the two drivers), preload.ts only if the intro needs it, the mark rules in route.css, and both mark tests.
- The photograph frames in panel.css and route.css listed in 1, plus any other frame that holds an <img> and that you find with grep.
- src/common/styles/fonts.ts (a new vazirmatn export), public/fonts (the Vazirmatn file and its OFL licence), i18n.css (the Persian font tokens and the work-title rule), src/app/[locale]/layout.tsx (the className), globals.css comments that describe the Persian stack, and the title elements only if a class has to be added.
- AGENTS.md.

Out of scope:
- The dashboard. Its Persian block (globals.css:745) and (dashboard)/layout.tsx keep Morabba exactly as they are. The owner asked about the Persian version of the site.
- The phone and tablet layout of the marks. .marks stays display: none below 860px (shell.css:316), because the columns stack there and there are no vertical rules to sit on.
- Frames that do not hold a photograph: the contact maps (.cmap, .cmaps__frame, which hold an iframe), the PDF viewer frame (.pdfv__frame), the "See more photos" button (.gband__more-btn), and the viewer's backdrop. Keep their hairlines.
- How photographs are sized and ordered (prompt 18's --ar row, the gallery columns, cover versus contain choices that already crop on purpose), the viewer's frame (prompt 38), and the image loader or upload sizes.
- The Persian type scale and line heights (i18n.css "nudge the scale up"). Only change one if Vazirmatn makes a measured line overflow or clip, and record it if you do.
- Colours, the logo, and every other prompt-38 change.
- Deploying. Do not run the edge CLI or ngitool, and do not touch the running container kavan_studio. The owner deploys after review.

Do not refactor any of these in this pass. If one blocks the work, stop and say so.

4. SPECIFICS

4.1 Section pages show the dots spread, with the section as a bar.
These are the measurements on the live site (kavan_studio already serves prompt 38) at 1440×900. On /en every mark's computed opacity is 0. On /en/about and /en/projects the stage is "stage is-open" and the marks have opacity 0.85, with the active one at 1. They are bunched into the centred stepper that markTargets (marks.ts:46-70) computes: start = (width − 18 × 4) / 2, 18px apart, the active one scaled 2.6. Mark 0 (the lead) holds x: 0, which is the .marks box's inline start and the logo's edge.

Change the geometry in ONE place, marks.ts. Both drivers read it: MarkStepper on every settled route, and shell.ts's moveMarks during the index → section transition and back. That way they cannot disagree.
- markTargets(activeIndex, width, isRTL, count) with activeIndex == null: unchanged (every mark at rest, x 0, s 1). The index hides them all through MarkStepper and route.css, as now.
- With a section open: marks 1 to count − 2 stay at rest (x 0, s 1). They are the inner column rules. Mark count − 1 (the 100% edge) is hidden. Mark 0, the lead, translates to the centre of the active column: (active + 0.5) / sections × width, where active is mirrored in RTL exactly as today (isRTL ? sections − 1 − activeIndex : activeIndex). It scales into a bar. Keep MARK_ACTIVE_SCALE and .mark--lead's shape, or pick a lead scale that reads as a bar next to 3px dots and record the number.
- Visibility is part of the geometry. Extend MarkTarget with a field the drivers apply, for example hidden: boolean, and an emphasis or opacity value, instead of each driver guessing. MarkStepper.place() and shell.ts moveMarks then set mark.style.opacity from it: '0' when hidden, '1' for the lead bar, and '' (CSS's 0.85) otherwise. On the index MarkStepper still writes '0' for every mark. Keep the route.css rule .stage:not(.is-open) .mark { opacity: 0 } so the server HTML of the index has no dot.
- Update marks.ts's header comment ("they compress into a centred stepper") and MarkStepper's header. Strike the replaced sentences through (~~…~~) rather than deleting them, with "prompt 39" beside the new wording. Rename nothing public: MARK_GAP may become unused. If it does, remove it only if nothing else imports it, and say so.
- The open and close transitions still animate, because the drivers already animate from the current transform to the target. Going index → /about, the four inner dots fade in where they already are, and the lead travels from 0% to the about column's centre. Going back, the lead returns and every dot fades out. Check preload.ts's intro on a deep link to a section route: the visible marks should pop in, and the hidden 100% mark must not flash.
- Tests: rewrite the stepper expectations in marks.test.ts for the new geometry. Cover LTR and RTL for the first and last section, inner marks at x 0, the last mark hidden, and the lead at the column centre. Extend mark-stepper.test.tsx so that on a section route marks 1–4 have opacity '', mark 5 has '0' and the lead has '1', while the index is still all '0'.

4.2 Photographs have no frame.
These are the measurements on the live site at 390×844 (isMobile). On /en/projects/partovision-clinic-kelardasht, figure.detail__plate is 327.6×184.3 with a 1px rgba(10,10,10,0.09) border and a rgb(240,240,240) background, and the contained image inside it is 325.6×182.3. The gallery's figure.gband__f--natural has the same 1px border and ground. /en/projects cards (.card__frame) and /en/about (.team__plate) have the same pair. The light frame and the background between it and the photograph are what the owner sees.

Fix:
- Remove the background and the border from every frame that holds a photograph: .card__frame (panel.css:151), .detail__plate (panel.css:281), .gband__f (route.css:766), .person__plate and .folk__plate (panel.css:359, :378), .team__plate and the co-founder frame (route.css:1200-1215), .lbx-grid__cell (route.css:1877), and the related-work art (.relate / .band) if they frame a photograph. Grep for "background: var(--s-1)" and "border: 1px solid var(--rule)" under src/common/styles and check each hit: does it hold an <img>? A frame that has no border left also has no 1px inset, so the photograph's box is the frame's box.
- Where a rule lives in panel.css (a port), override it in route.css with a short commented block instead of editing the port, if that is how the neighbouring prompt-18 rules already do it. Otherwise edit it in place and say why.
- A measured frame IS the photograph's shape (prompt 18, --ar and gband__f--natural), so once the border is gone there is nothing left to show. An unmeasured frame (no --ar, the 4/3 or 3/2 fallback with object-fit: contain) can still pillarbox. Its bars are now the page ground, not a grey box, and that is acceptable. Do NOT switch contain to cover on unmeasured frames, because that would crop a photograph the owner uploaded whole. List any unmeasured frame you find in the AGENTS.md record.
- Hover and focus feedback that relied on the frame's ground or border (for example a card's hover state, or the .lbx-grid__cell opacity) must still be visible. Check each one. If a hover changed --s-1 to --s-2 on a frame, move the feedback to the photograph (opacity or the existing filter) rather than bringing the ground back.
- A frame with no photograph yet (the generated SVG placeholder, or an image still loading) shows the drawing or nothing. It does not show a grey box. Keep the placeholder SVG's own colours.
- Keep the focus-visible outline on the lightbox trigger button (variants/lightbox.ts). It is drawn on the button, not the frame.

4.3 Persian: Morabba for work titles, Vazirmatn for the rest.
Today i18n.css:55-62 sets html.is-fa --f-sans and --f-serif to the Morabba stack, so every Persian glyph on the site is Morabba. fonts.ts:67-90 loads Morabba with next/font/local, preload: false, adjustFontFallback: false, and a unicode-range fence (U+0600-06FF, U+200C-200D, U+FB50-FDFF, U+FE70-FEFF) so that Latin falls through to Futura. [locale]/layout.tsx:131 puts morabba.variable on the Persian <html> only.

Fix:
- Add Vazirmatn, self-hosted. Vazirmatn is OFL-1.1 (https://fonts.google.com/specimen/Vazirmatn, source https://github.com/rastikerdar/vazirmatn). Download the variable woff2 from the official GitHub release, or from Google Fonts' own files, into public/fonts/Vazirmatn-Variable.woff2. Use the latest release tag at the time you run, and record the tag and the file's sha256 in AGENTS.md. Add the licence as public/fonts/Vazirmatn-OFL.txt. Do not use next/font/google: every other face here is next/font/local, and the Docker build must not need network access to Google at build time.
- fonts.ts: export const vazirmatn = localFont({ src: [{ path: '../../../public/fonts/Vazirmatn-Variable.woff2', weight: '100 900', style: 'normal' }], display: 'swap', adjustFontFallback: false, the SAME unicode-range declaration as Morabba, variable: '--f-vazirmatn' }). It is the Persian body face, so preload it: true. Morabba becomes titles-only and stays preload: false. Explain both choices in the header comment, next to Morabba's.
- [locale]/layout.tsx:131: the Persian document carries futura.variable, is-fa, vazirmatn.variable and morabba.variable. English carries futura.variable only, as now, so an English page fetches no Persian file. Update the comment above it.
- i18n.css: html.is-fa --f-sans and --f-serif become the Vazirmatn stack: var(--f-vazirmatn, "Vazirmatn"), "Vazirmatn", var(--f-futura, "Futura Bk BT"), then the existing system fallbacks. Add one Persian display token, --f-title, holding today's Morabba stack. Apply it to the work titles only: .card__title, .detail__title and .lbx-aside__title under html.is-fa. Exclude the 404's h1 (not-found.tsx:27 uses detail__title for "page not found"). Give that h1 a modifier class, for example detail__title--plain, or exclude it with a selector that names it. Pick one and record it. Keep the existing text-transform: none rule (i18n.css:73-76).
- Rewrite the comments that say Persian is Morabba: i18n.css:43-53, fonts.ts's header, globals.css:264-270, and layout.tsx's comment. Strike the old sentence through with "prompt 39" beside the new one.
- Do not touch the dashboard's Persian block (globals.css:745) or (dashboard)/layout.tsx.
- Weights: check that every font-weight the Persian site uses is inside Vazirmatn's 100–900 range, and that bold labels (for example the fact-row labels) still read as bold.
- Tests: if any test asserts the Persian font stack or the html className, update it. Add a small test that the Persian layout's className includes both font variables, if the layout is testable the way the existing tests render it. If it is not, say so and check it in the browser instead.

5. DECISIONS

Assumptions made when this prompt was written:
- "The dots … should be shown on the other pages" was put to the owner as three options. They chose: show the dots on every page except the index, spread across the header the way the index used to show them, with the current section marked as a bar. They did NOT choose to show the dots on phones. If you find a reason the spread layout cannot work (for example, the .marks box does not span the header on some route), stop and say so before building.
- "All the dots" means the four inner dots the index showed between prompt 20 and prompt 38. The 0% and 100% positions stay empty, because they sit on the logo and the switches. If the owner wanted six, that is a one-line change in marks.ts. Note it in your report.
- "The title of the projects in Morabba" was put to the owner too. They chose all work titles (projects, design works, media items) on cards, on detail pages and in the viewer's sidebar. Everything else on the Persian site, including the index column titles and page titles, is Vazirmatn.
- The image border was confirmed on the live site at 390 wide on /en and /fa partovision-clinic-kelardasht. The same frame exists at desktop widths. It is removed at every width, because the owner said "any images shouldn't have an extra space that shows background".

Open decisions. Do not resolve these silently. Record what you choose in AGENTS.md:
- The lead bar's scale and whether it sits on the column's centre or its rule. The recommendation is the centre: the dots already mark the rules.
- How the 404 title is kept out of --f-title (a modifier class or a selector).
- Whether any Persian size or line-height needs a nudge for Vazirmatn. The recommendation is none unless something clips.

6. ARCHITECTURE NON-NEGOTIABLES

- app → modules → common. Fonts and tokens live in common/styles; nothing new in app beyond the className.
- Every colour, size, gap and duration is a token. Logical properties only. No inline style beyond the existing --x and --ar custom properties.
- Server components by default. MarkStepper is already a client leaf; do not widen the client boundary.
- No any. No ignoreBuildErrors / ignoreDuringBuilds / --no-verify. No new npm dependency.
- Reuse what exists: one geometry function for both mark drivers, next/font/local for the new face.
- prefers-reduced-motion still collapses the mark transitions (they use the existing animate helper and the --d-sm token).
- Every link resolves to a real page. No link changes in this prompt.
- Comments explain why. Superseded comment sentences are struck through (~~…~~), not deleted.

7. VERIFICATION

npm run typecheck && npm run lint && npm run build && npm run test

All four pass, or the change is not done.

Then check it in a browser. Use playwright-core with the cached Chromium at /root/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome. For a dev server on real data: copy data/kavan.db to a scratch file, docker cp kavan_studio:/data/uploads to a scratch folder, and run next dev with TURSO_DATABASE_URL=file:<copy> and UPLOAD_DIR=<scratch>. Never point the dev server at data/kavan.db, kavan.db or uploads/ directly. Stop the dev server by its own pid, never with pkill -f.
- Dots, at 1440×900 and 1920×1080, /en and /fa, both themes:
  - /en and /fa: every .mark has computed opacity 0, sampled every 250 ms for 3 s from load.
  - Deep link to /en/about, /en/projects, /en/contact, /en/projects/partovision-clinic-kelardasht: four dots on the 20/40/60/80% positions, nothing at the logo or the switches, and the lead bar at the centre of the current section's column. In /fa the bar is mirrored.
  - Click from the index into About, then back to the index: the dots appear and disappear, and nothing is left behind.
  - At 390 wide: no marks on any page (unchanged).
  - Screenshot the header of /en/about and /fa/about.
- Images, at 390×844 (isMobile, deviceScaleFactor 2) and 1440×900, on /en/projects/partovision-clinic-kelardasht, /fa/projects/partovision-clinic-kelardasht, /en/projects/adib-apartment, /en/projects, /en/design, /en/design/test-test, /en/media/aaa and /en/about (open the Team and Co-founders sections):
  - For every content <img>, no ancestor within three levels has a border width above 0 or a non-transparent background, except the out-of-scope frames named in 3.
  - Each photograph's box equals its figure's box.
  - Screenshot the first photograph of partovision-clinic-kelardasht at 390, before and after.
  - Hover a card and a viewer grid cell, and tab to a lightbox trigger: the feedback is still visible.
- Fonts, on /fa, /fa/projects, /fa/projects/partovision-clinic-kelardasht, /fa/design, /fa/about and /fa/contact:
  - document.fonts shows Vazirmatn loaded. A card title's and the detail h1's computed font-family starts with the Morabba variable, and a fact row's, the description's and a nav label's starts with the Vazirmatn variable.
  - A Latin run (an email, M²) renders in Futura.
  - On /en, no request is made for a Morabba or Vazirmatn file (check the network log).
  - Screenshot /fa/projects/partovision-clinic-kelardasht at 390 and 1440.
Report anything you could not verify, and why.

8. THEN

1. Update AGENTS.md with a new section, "Section dots, frameless photographs and Vazirmatn (prompt 39)", placed after the prompt 38 section and before "Deviations from the architecture playbook". Use the same shape as prompt 38: a file table, then 39.1 dots, 39.2 frames, 39.3 fonts. Include what was measured before and after, every decision from 5, the Vazirmatn release tag and sha256, and the list of unmeasured frames. In the prompt 38 section's 38.3 and the prompt 20 Morabba section, add a one-line pointer to prompt 39 where it supersedes them. Do not rewrite them.
2. Switch to Sonnet at medium effort and commit the work following the git-flow skill (.claude/skills/git-flow): one logical change per commit (the dots, the frames, the font, the AGENTS.md record), type(scope) subjects from feat|fix|docs|style|refactor|perf|test|chore with a scope, why-first bodies, and body lines of 100 characters or fewer. Keep the Co-Authored-By trailer on every commit. If the git-flow script drops it, amend with git commit --amend --no-edit --trailer "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>". The branch is already prompt-39-section-dots-image-frames-vazirmatn from step 0: commit onto it, and do not let git-flow create or rename a branch. Do not merge, push or deploy. Never commit to main.

Work on a new branch: prompt-39-section-dots-image-frames-vazirmatn. Create and switch to it before making any changes.
````

---

> Send after prompt 38 (branch prompt-38-frame-contact-palette-cofounders, tip c465854) is checked out. It does not need to be merged.
