# Five UI fixes: contact map grid, wider dashboard fields, phone footer, viewer sidebar logo

**Prompt 37**

Five owner-reported UI problems, fixed in one session. First, the contact page's full-width map moves into the details column, under the list, as a small three-a-row grid. Second and third, the dashboard's map-embed field and the co-founder fields get much wider. Fourth, the footer's copyright line no longer squeezes into the bottom 2px of a phone screen. Fifth, the project viewer's sidebar gets the Moslehi Fard logo in its empty top band, the band gets smaller, and the rail's theme and language switches lose their chip background and border.

---

## Prompt 37 — Contact map grid, dashboard field widths, phone footer, viewer sidebar logo

- **Model:** Opus 5 · high
- **Branch:** `prompt-37-contact-maps-forms-footer-rail`
- [ ] Sent

This covers ContactScreen and the contact CSS, RepeatableGroupField with the ContactForm and AboutForm callers, the footer bar on phones, a shared Wordmark extracted from Masthead, LightboxSide and the rail CSS, the masthead-switch variants, tests, and the AGENTS.md record. There is no migration and no new dependency.

````text
0. BRANCH

Work on a new branch: prompt-37-contact-maps-forms-footer-rail. Create and switch to it before making any changes. Branch it from prompt-36-sage-footer-map, which is the checked-out branch. The chain prompt-24 … prompt-36 is not merged into main, and each prompt branches from the one before it.

You run as root. Git works in this folder as root because it is in the global safe.directory list. Do not su to another user and do not chown anything.

The working tree has untracked files that are not yours: data-dev/, prompts/prompt-25-27.html, prompts/prompt-28-30.html, prompts/prompt-31.md, prompts/prompt-32-36.html, prompts/prompt-37.md and uploads-docker-20260923-130019.zip. Do not stage, commit, move or delete them.

1. READ FIRST

AGENTS.md is about 590 KB. Do not read it whole. Run grep -n '^#\{1,3\} ' AGENTS.md, then use sed -n to read only these sections:
- "Architecture" (line 16), "Verification" (line 29) and "Bans" (around line 7971).
- "The viewer's chrome and videos that stop (prompt 33)", around line 7136, especially "The rail's switches" (around 7199).
- "The about editor and the co-founders (prompt 35)", around line 7444, especially "The dashboard area" (around 7547).
- "Sage surfaces, the footer's copyright and the contact maps (prompt 36)", around line 7653, especially "36.2 — the footer's copyright" (around 7770) and "36.3 — the contact maps" (around 7797).

Then read the matching guides in .claude/skills/nextjs-app-architecture/references/, starting from its index. Load the responsive-contract skill (/root/Chats/.claude/skills/responsive-contract) and apply it to every width, gap and breakpoint decision below.

Then read these files:
- src/modules/contact/components/ContactScreen.tsx (whole file, 199 lines) and src/modules/contact/components/__tests__/ContactScreen.test.tsx.
- src/common/styles/route.css: the footer block (:529-563), the contact block (:1225-1310, .contact-split, .clist, .cmaps), the viewer sidebar (:1419-1500), .lbx-aside (:1501-1511), and the rail and its switches (:1603-1657). Also .wordmark__logo (:1070-1092) and its light-theme crop (:1322-1332).
- src/common/styles/shell.css:40-58 (.wordmark) and :260-276 (.footbar).
- src/app/globals.css: --fs-xs (:280), --foot-h (:315 and the phone value at :464), --map-ratio and --cmaps-gap (:373-374 and :433-448).
- src/app/[locale]/layout.tsx:72-85. The viewport export sets viewportFit: 'cover'.
- src/common/components/layout/Footbar.tsx, Copyright.tsx and Masthead.tsx (whole files).
- src/common/components/layout/ThemeSwitch.tsx, LanguageSwitch.tsx and src/common/components/variants/masthead-switch.ts.
- src/common/lib/motion/preload.ts:203-210 and src/common/lib/motion/shell.ts:115. The first runs querySelector('.wordmark') and the second runs getElementById('home'). See 4.5 for why this matters.
- src/common/components/lightbox/LightboxSide.tsx (whole file), side-context.ts, and LightboxGroup.tsx: the sideLabels prop (:288-298), followBack (:432-440) and the side context value (:470-506).
- src/common/components/variants/lightbox.ts:45 (--lbx-head) and :124 (the header row).
- src/app/[locale]/(site)/layout.tsx:45-86, where the LightboxGroup gets its sideLabels.
- src/common/components/lightbox/__tests__/lightbox.test.tsx. Read the rail tests (:445-560) and "the rail switches (prompt 33)" (:934-995).
- src/modules/dashboard/components/RepeatableGroupField.tsx (whole file), ContactForm.tsx:29-120 and AboutForm.tsx:35-44 and :150-181.
- src/common/components/variants/input.ts and textarea.ts. The controls are already 44px tall (h-control) and the textarea's minimum height is 6.5rem. The dashboard problem is width, not height.

2. GOAL

When this is done, these things are true on /fa and /en, and in the dashboard:

(a) /contact: no full-width map section remains under the split. The maps are in the details column (the list's column: the left on /en, the right on /fa), directly under the list. They form a grid with three small maps per row, each captioned with its address's label.

(b) Dashboard → Contact: the "Map embed" field (and the "Google Maps link" field) of every address row is as wide as the form allows, and the embed field is tall enough to show a pasted <iframe> snippet whole. Dashboard → About → Co-founders: every co-founder field is as wide as the form allows, and the biography box is a real paragraph box.

(c) The footer on a phone (320–767px): the city and clock and the copyright are two calm lines, both inside the bar, with breathing room above the screen edge and above the iPhone home indicator. Nothing sits 2px from the bottom of the screen. From 768px the bar is exactly as it is today.

(d) The project viewer at ≥1280px (80rem), with the sidebar: the sidebar's top band holds the site's logo tile and the "MOSLEHI FARD" / "مصلحی فرد" wordmark, as the index page's masthead shows them. The band is no taller than the viewer's own header row. The back link, title, facts and description start much higher than they do now. In the rail, the theme and language switches look like the Details and All photographs icons: no background, no border, and the same rest, hover and focus colours.

Everything goes through the existing layers (app → modules → common), the existing components and their variants. Every value is a token, every property is logical (inline/block, start/end), and there is no inline style.

3. SCOPE

In scope:
- ContactScreen.tsx and the contact CSS in route.css, plus its test.
- RepeatableGroupField.tsx (two new optional column options), the ADDRESS_COLUMNS and COFOUNDER_COLUMNS arrays, and the wrappers around those two pairs of lists in ContactForm.tsx and AboutForm.tsx.
- The footer CSS (route.css footer block, plus the phone --foot-h in globals.css if needed).
- A Wordmark component extracted from Masthead.tsx into common/components/layout, used by Masthead and by LightboxSide.
- LightboxSide.tsx, side-context.ts, LightboxGroup.tsx (only to thread the new labels), the site layout's sideLabels, the sidebar and rail CSS, and masthead-switch.ts.
- Tests and the AGENTS.md record.

Out of scope:
- The masthead's own switches. They keep their sage chip on every page. Only the rail's copies change.
- The viewer below 80rem (it has no sidebar) and the dashboard's viewer (no sidebar, no switches).
- The other RepeatableGroupField callers: StudioForm, ProjectForm, DesignWorkForm, MediaForm and every other repeatable list. Their rendered output must not change, so the new column options default to today's behaviour.
- The contact schemas, the map-link validation and mapEmbedSrc (prompt 36). The data stays as it is, and only where and how big the maps render changes.
- The copyright sentence, its cached year, and Footbar's structure. This is a layout fix, not a copy change.
- Deploying. Do not run the edge CLI, and do not touch data/kavan.db or the uploads volume. The owner deploys after review.

Do not refactor any of these in this pass. If one blocks the work, stop and say so.

4. SPECIFICS

4.1 Contact: the maps move into the details column, three per row.
Measured on the live site at 1440×900 (/en/contact): the list is the column x 137–~620. Under the whole split, a "Map" section spans x 137–1303 with one 4:3 map 1166px wide and about 555px tall (route.css:1285-1308; ContactScreen.tsx:173-194). Production has one address with a map (the Architecture Studio), so today that single map takes a full screen.

Fix:
- In ContactScreen.tsx, wrap the <ul className="clist"> and the maps in one column element (for example <div className="contact-split__info">). It becomes the split's first child, so the grid's two children are still the details column and the form column, in that order. The maps section, with its existing heading (contact.map) and its existing <figure> / <iframe> / <figcaption> markup and attributes (title, loading="lazy", referrerPolicy, allowFullScreen), moves inside that column under the list. Delete the old section after the split, and keep the rule "no address with a map → no section".
- .cmaps: margin-block-start becomes a step that separates it from the list the way the form's heading is separated from its intro. Take the step from the ladder, not a guess. Its heading is the existing .sheet__h, so it matches the form column's "WRITE TO US".
- .cmaps__grid: repeat(3, minmax(0, 1fr)) at every width from 480px. Below 480px use repeat(2, minmax(0, 1fr)), because a ~90px-wide map cannot show a street (assumption, see 5). One map still takes one cell (a third of the column), not the full row. Delete the --two modifier (route.css:1291-1293 and ContactScreen.tsx:178), because the count no longer changes the columns. The gap is --cmaps-gap, but re-pick its ladder values for a three-up grid of small items inside a column, not the page-level 16/24/32/40. Make the frames square (1/1) instead of --map-ratio 4/3, because at ~150px wide a 4:3 frame is a strip. Put the ratio in the existing --map-ratio token, not a literal.
- The caption stays as it is (.cmaps__cap). It may wrap to two lines in a cell, and it must not overflow it (min-inline-size: 0 and overflow-wrap).
- Because the address text already links to Google Maps in a new tab (prompt 36), the small map does not need a link of its own. Do not add one.
- Update ContactScreen.test.tsx. The split still has exactly two children. The first holds .clist and then section.cmaps (when an address has a map). No section.cmaps exists outside .contact-split. No --two class remains.

4.2 Dashboard: wider fields in a repeatable row.
Why they are small, worked from the markup (not measured; there are no dashboard screenshots): the form is max-w-[64rem]. ContactForm.tsx:88 and AboutForm.tsx:157 put the English and Persian lists side by side (md:grid-cols-2, gap-4), so each list is about 504px. Each row is then a sm:grid-cols-2 grid (RepeatableGroupField.tsx:148) inside p-3 and a border, so every field, the embed and the biography included, is about 235px wide. The embed is a 2-row Textarea (:191) at that width.

Fix:
- RepeatableGroupColumn gets two optional keys. wide?: boolean makes the field span both columns of the row (sm:col-span-2). rows?: number sets the Textarea's rows. When neither is set, the field renders exactly as today, so the other callers do not change. The ImageAltColumn already spans both (:273), so follow that pattern.
- ADDRESS_COLUMNS: mapUrl → wide. embed → wide, rows 6. label and text stay half-width.
- COFOUNDER_COLUMNS: name and role stay side by side. bio → wide, rows 8. imageAlt already spans both through ImageAltColumn.
- Stack the two lists in each pair instead of putting them side by side: the English addresses above the Persian addresses, and the English co-founders above the Persian co-founders. Do this by removing the md:grid-cols-2 from those two wrappers only (ContactForm.tsx:88, AboutForm.tsx:157) and keeping a vertical gap. Each list is then the full 64rem form width, so a wide field is about 960px, four times today's width. The Persian lists keep dir="rtl" lang="fa", and the embed and map link stay dir="ltr" (they are Latin URLs).
- Each form's own other sections (phones, email, socials, the about text pairs) keep their layout.
- Tests: in the ContactForm and AboutForm component tests (or a RepeatableGroupField test if one exists), check that the embed and bio controls carry the span class and the rows, that a column without the new keys renders unchanged, and that both lists in each pair are stacked (not md:grid-cols-2).

4.3 The footer on phones.
Measured on the live site (headless Chromium):
- At 360×740 on /en, the bar is y 700–740 (40px, --foot-h = max(5vh, 2.5rem)). Line 1 is "TEHRAN 21:06 IRST" at the inline start. Line 2 is the copyright at the inline END, ending at y 737–738. That is 2px above the bottom of the screen.
- At 320×640 on /en it is the same, ending at y 637.
- On /fa at 360 it is the same, mirrored.
The text is 9.5px (--fs-xs at that width). The two lines sit on opposite ends, so they read as two misaligned scraps rather than one footer. src/app/[locale]/layout.tsx:84 sets viewportFit: 'cover', and nothing in src uses env(safe-area-inset-bottom). So on an iPhone without a toolbar, the second line sits under the home indicator.

Fix, below 768px only:
- The bar is a column of two centred lines: .footbar__set (city and clock) first, then .footbar__copy, with text-align center and no margin-inline-start: auto. The row gap is the ladder's small step.
- The bar's height holds both lines plus breathing room. Raise --foot-h in the phone media query so that two lines at --fs-xs, the gap and a padding-block of one small step fit. Add env(safe-area-inset-bottom) to the bar's padding-block-end and to --foot-h. --foot-h feeds the stage's grid row (shell.css: grid-template-rows var(--head-h) 1fr var(--foot-h)) and --detail-view-h (globals.css:352), so check that the route's scroller and the detail budgets still fit. Measure the result; do not guess it.
- Do not shrink the copyright below --fs-xs, and do not hide any part of it.
- From 768px, the bar is unchanged: one row, clock at the inline start and copyright at the inline end. Rewrite the prompt-36 comment above .footbar (route.css:532-546) to describe the new phone behaviour, and strike through the old wrap explanation in AGENTS.md 36.2 (~~…~~) rather than deleting it.
- Update the footbar test if it asserts the wrap behaviour.

4.4 The rail's switches: plain, like the rail's icons.
Today (measured at 1440×900, /en/projects/adib-apartment with the viewer open): the Details and All photographs icons are bare (.lbx-rail__btn: --t-lo, hover --t-hi, pressed --a-1). The theme and language switches under the hairline are 28px sage chips with a border (.lbx-rail__switch over mastheadSwitchVariants' rounded-control border border-rule bg-s-3, hover border-a-1 / text-a-1).
Fix:
- Give mastheadSwitchVariants a variant, for example surface: { chip (default, today's classes), plain }. plain has no border, no background and no radius, colour --t-lo, and hover --t-hi with no border colour. ThemeSwitch and LanguageSwitch each take an optional prop that selects it (default chip). The masthead does not pass it, so the masthead's chips do not change. LightboxSide passes plain for both.
- Keep .lbx-rail__switch's size and its 44px invisible ::after hit area (route.css:1646-1657). Keep the focus ring from mastheadSwitchControlVariants, so a keyboard user still sees which control has focus.
- The language switch's "FA" / "EN" text stays text, at its current size, in --t-lo.
- Do not fork either component. This is a variant, so that "extend a primitive rather than forking it" holds.
- lightbox.test.tsx: the rail's switches render with the plain variant's classes and without bg-s-3 / border-rule. A masthead render (Masthead or the switch with no prop) still has them.

4.5 The viewer sidebar's top band: the logo, and a smaller band.
Today (measured): at 1440×900 the sidebar (.lbx-side, x 0–357) has nothing in its top 138px. .lbx-aside's padding-block-start is var(--head-h) (route.css:1506), and the back link starts at y 138. At 1920×1080 on /fa it is 165px. The viewer's own header row (the "1 of 11 - Adib Apartment - design 1" counter and the fullscreen button) is --lbx-head (variants/lightbox.ts:45, var(--sp-8)) tall at the top of the stage.
Fix:
- Extract the masthead's logo link into a shared component, common/components/layout/Wordmark.tsx. It renders the Link with the two logo-tile spans (LOGO_ON_DARK / LOGO_ON_LIGHT, the same unoptimized next/image files and the same .wordmark__logo crop classes) and the brand name. Props: href, name, label (the aria-label), and a className. The id="home" and the class "wordmark" must NOT be baked in. Masthead passes className="wordmark magnet" and id="home" itself, so the masthead's DOM stays byte-for-byte what it is today. The reason: shell.ts:115 looks up #home and preload.ts:205 animates the first .wordmark. A second #home is invalid HTML, and a second .wordmark would be a target for that motion code. Wordmark has no hooks and no server-only imports, so the client LightboxSide can render it. Export it from the layout index.
- Thread the words to the client leaf, which reads no catalog. Add brand?: { name: string; label: string; href: string } to SideSwitchLabels in side-context.ts. Pass it through LightboxGroup's sideLabels and memo, as theme and languages are. In the site layout ((site)/layout.tsx), pass name t('brand.name'), label `${t('brand.name')} — ${t('ui.home')}` (Masthead's aria-label) and href localeHref(locale). The dashboard passes none, and then no logo renders.
- In LightboxSide, render the Wordmark at the top of the sidebar's text column, OUTSIDE the section that is keyed on the view. That way switching between Details and All photographs does not remount the images, and the logo does not scroll away with the facts. Restructure as needed: for example, .lbx-side's text column becomes a flex column with a brand row (flex: none) and then the scrolling .lbx-aside (flex: 1, overflow-y: auto). Move the column's border-inline-end hairline to the column so it still runs full height. The rail stays where it is, full height, at the far inline start.
- The brand row is --lbx-head tall, with the logo vertically centred in it, so the logo, the counter and the fullscreen button share one horizontal line. Its inline padding is the same 0.9vw as the column (route.css:1506), so the logo's start edge lines up with the back link's.
- Give it its own class (e.g. lbx-brand) for colour and size: --t-md, hover --t-hi, the same --fs-sm, letter spacing and uppercase as .wordmark (shell.css:45-58), and the same 2rem tile. Copy those values through the same tokens; do not reuse the .wordmark class (see above).
- .lbx-aside's padding-block-start drops from var(--head-h) to one ladder step under the brand row (the responsive contract's section-internal step at that width), so the back link starts just under the logo. Keep padding-block-end var(--foot-h) and the inline 0.9vw.
- Clicking the logo goes to the home page and closes the viewer. Add a handler next to followBack in LightboxGroup (e.g. followHome) that calls close() and lets the navigation proceed. Modified clicks (meta, ctrl, shift, alt, or a non-zero button) pass through untouched, exactly as followBack's guard does. Pass it in the side context.
- The logo follows the theme like the masthead's: in the light theme it shows -2, in the dark theme -3, through the existing html[data-theme] rules. Flip the theme with the rail switch while the viewer is open and confirm the logo swaps in place.
- lightbox.test.tsx: the sidebar renders a link with the brand's aria-label and href. It is outside the keyed panel, so it is the same node after switching to the grid view. Pressing it calls close. With no brand label, no logo renders. The masthead still has exactly one #home and one .wordmark (render Masthead).

5. DECISIONS

Assumptions made when this prompt was written. If one is wrong, stop and say so before building.
- "The left sidebar … under the user informations" is the details column (the list of Instagram, addresses, phones and email). It is on the left on /en and on the right on /fa, because the split follows the document's direction (prompt 23). The maps go there on both locales; the column is not forced to the physical left on /fa.
- "Each line shows 3 embedded maps" applies from 480px. Below 480px it is two per row (one per row would be a full-width map again, and three is ~90px each). Production has one map today, so the grid will show one small square until the owner adds more.
- "Much more bigger" in the dashboard means wider. The controls are already 44px tall. Stacking the English and Persian lists is what makes them wide, and it applies to the addresses and the co-founders only.
- "The left side has a much empty space" is the sidebar's top band (the --head-h padding above the back link), measured at 138px at 1440 and 165px at 1920. It is not the rail or the space under the description.
- "The same as the grid and description buttons" means the rail's Details and All photographs icon buttons, which have no background and no border.

Open decisions. Do not resolve these silently. Record whichever you choose in AGENTS.md.
- Whether the brand row shows the full wordmark (tile + name) or only the tile when the sidebar is at its narrowest (--lbx-aside clamps from 18rem). Recommended: the full wordmark. It is about 162px wide and fits 18rem with room to spare. Measure at 1280.
- Whether each small map gets a click-to-enlarge. Recommended: no, because the address text already opens Google Maps in a new tab.

6. ARCHITECTURE NON-NEGOTIABLES

- app → modules → common, one way. Modules are consumed through their index.ts barrels only, as eslint.config.mjs enforces. Wordmark lives in common/components/layout. The form changes stay in modules/dashboard, and the contact page stays in modules/contact.
- Server Components stay server. ContactScreen, Masthead and Footbar remain server. LightboxSide is already a client leaf and gets every string as a prop or through the side context.
- No colour, radius, duration or z-index literal in a component or rule. Missing tokens are added to globals.css. Use logical properties only; no left/right where direction matters. The logo-crop rules' physical left is the existing, documented exception.
- Class rules where base.css's unlayered button reset beats utilities, as the rail already does.
- No `any`. No ignoreBuildErrors / ignoreDuringBuilds / --no-verify / blanket eslint-disable / .skip.
- No new dependency.
- Reuse what exists. Extend RepeatableGroupField, mastheadSwitchVariants and the side context rather than forking them.
- Every link resolves to a real page. The sidebar logo links to the locale's home.
- Dashboard strings: if you add any tr() literal, add its Persian to src/modules/dashboard/i18n/fa.ts (a coverage test enforces it). No catalog key may hold { or }.

7. VERIFICATION

npm run typecheck && npm run lint && npm run build && npm run test

All four pass, or the change is not done.

Then check in a browser (headless Chromium: playwright-core, with the browser at /root/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome). Run next dev with TURSO_DATABASE_URL=file:<a COPY of data/kavan.db> and UPLOAD_DIR=<a scratch dir> holding a copy of the uploads (docker cp kavan_studio:/data/uploads). Never write to data/kavan.db, the volume or uploads/. Fill a form's first field only after networkidle, because hydration resets it. The dashboard login page has a language-switch submit button, so click "Sign in" by name. The password is ADMIN_PASSWORD in .env.local; do not print it.

- /en/contact and /fa/contact at 360, 480, 768, 900, 1280 and 1440: the maps are inside the details column under the list. At ≥480 three cells share one row (equal widths, same top y). Below 480 there are two. Each frame is square, and there is no map section under the split. On the copy, give the second address an embed (and add a third and fourth address) to see a full row and a wrap. There is no sideways scroll.
- Dashboard → Contact and → About at 1280 and 1440: report getBoundingClientRect().width of an embed Textarea and a bio Textarea (expected ~960px, was ~235px), and of a name Input. The English list is above the Persian one. Paste Google's whole "Share → Embed a map" snippet, save, and confirm /contact still renders that map (the prompt-36 transform still runs). Dashboard → Studio renders as before: compare screenshots with the branch point.
- Footer at 320×640, 360×740, 390×844 and 767×1024, on /en, /fa, /fa/contact and a project page: both lines are inside the bar, centred, and the copyright's bottom is at least one small step above the viewport's bottom. Emulate a safe-area inset if your tooling allows it; otherwise say it was not verified. At 768 and 1440 the bar matches the branch point's screenshots.
- Viewer at 1280×800, 1440×900 and 1920×1080, /en and /fa (/en/projects/adib-apartment opens its viewer on load at ≥80rem): the logo is in the sidebar's top band, centred on the same y as the header row's counter (±2px). Its start edge equals the back link's start edge. The back link's top is now about --lbx-head plus one step, not 138/165px. Switching Details ↔ All photographs keeps the same logo node. Flipping the theme swaps the logo ink. The rail's two switches have a transparent computed background and a 0px border, and they colour like the icons on hover. Tab through the rail: each control shows its focus ring. Clicking the logo lands on /en (or /fa) with no viewer open. The masthead's switches are still sage chips on every page.
Report anything you could not verify, and why.

8. THEN

1. Update AGENTS.md with a new section, "Contact map grid, wider dashboard rows, phone footer and the viewer's logo (prompt 37)". Record: the maps' move into the details column and the grid columns per width, the square ratio, the removed --two modifier, the new RepeatableGroupColumn keys (wide, rows) and the stacked pairs, the phone footer (the measured --foot-h, the safe-area inset), the plain switch variant, the extracted Wordmark and why #home and .wordmark stay masthead-only, the brand label in sideLabels, followHome, every decision from 5, and what was and was not verified. Strike through the superseded lines in the prompt-33 "The rail's switches" and the prompt-36 36.2 and 36.3 sections (~~…~~) rather than deleting them, as the file does elsewhere.
2. Switch to Sonnet at medium effort and commit the work following the git-flow skill (.claude/skills/git-flow): one logical change per commit, type(scope) subjects, why-first bodies. commitlint here allows only feat|fix|docs|style|refactor|perf|test|chore, requires a scope, and limits body lines to 100 characters. The repo's commits carry a Co-Authored-By trailer, and the git-flow scripts strip it by default. Check git log -3 --format=%B for the form, and if a commit lacks it, add it with git commit --amend --no-edit --trailer "Co-Authored-By: …". The branch is already prompt-37-contact-maps-forms-footer-rail from step 0: commit onto it, and do not let git-flow create or rename a branch. Do not push or merge. Never commit to main.

Work on a new branch: prompt-37-contact-maps-forms-footer-rail. Create and switch to it before making any changes.
````

---

> Send after prompt 36's branch (`prompt-36-sage-footer-map`) is checked out and clean apart from the untracked files named in clause 0.
