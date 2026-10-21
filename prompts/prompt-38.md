# Six owner changes: viewer frame, contact order, no index dots, "About us", black-and-white palette, co-founders

**Prompt 38**

Six owner-reported changes, landed in one session. The image viewer gets the same frame as every other page. The contact list is regrouped. The masthead dots leave the index page. "About" becomes "About us". The prompt-36 sage tint goes, so both themes are black and white again and only the dark-theme logo stays green. The founder's profile on /about moves into a pargar-style Co-founders block.

---

## Prompt 38 — Viewer frame, contact groups, index dots, "About us", black-and-white palette, founder as co-founder

- **Model:** Opus 5 · high
- **Branch:** `prompt-38-frame-contact-palette-cofounders`
- [ ] Sent

This covers the site viewer's frame in route.css and variants/lightbox.ts, ContactScreen with a LinkedIn icon and one new catalog key, MarkStepper and the motion code that touches the marks, two catalog strings, the colour tokens in globals.css with themeColor in both layouts, the Wordmark logo crop, AboutScreen and its CSS, a dashboard heading, tests, and the AGENTS.md record. There is no migration and no new dependency.

````text
0. BRANCH

Work on a new branch: prompt-38-frame-contact-palette-cofounders. Create and switch to it before making any changes. Branch it from main, which is the checked-out branch. Every earlier prompt branch (24–37) is merged into main at 783861c, and main is not pushed.

You run as root. Git works in this folder as root because it is in the global safe.directory list. Do not su to another user and do not chown anything.

The working tree has untracked files that are not yours: data-dev/, prompts/prompt-25-27.html, prompts/prompt-28-30.html, prompts/prompt-31.md, prompts/prompt-32-36.html, prompts/prompt-37.md, prompts/prompt-38.md and uploads-docker-20260923-130019.zip. Do not stage, commit, move or delete them.

1. READ FIRST

AGENTS.md is about 600 KB. Do not read it whole. Run grep -n '^#\{1,3\} ' AGENTS.md, then use sed -n to read only these sections:
- "Architecture" (line 16), "Verification" (line 29), "Bans" (around line 8215).
- "Pargar's margins, two-up cards and true aspect ratios (prompt 18)", around line 3962. It is where --head-h, --foot-h and --stage-x come from.
- "Detail order and the viewer's sidebar (prompt 19)", around line 4225.
- "Index cards, Morabba, the primary grey and single-button toggles (prompt 20)", around line 4479. It hid the two outer masthead marks at rest.
- "The about editor and the co-founders (prompt 35)", around line 7447, especially "The Co-founders section on /about" (around 7563).
- "Sage surfaces, the footer's copyright and the contact maps (prompt 36)", around line 7656, especially "36.1 — the sage, by token" (around 7679).
- "Contact map grid, wider dashboard rows, phone footer and the viewer's logo (prompt 37)", around line 7934, especially 37.1 (around 7954) and 37.5 (around 8016).

Then read the matching guides in .claude/skills/nextjs-app-architecture/references/, starting from its index. Load the responsive-contract skill (/root/Chats/.claude/skills/responsive-contract) and apply it to every gap and breakpoint decision below.

Then read these files:
- src/common/styles/shell.css:26-33 (.stage, its padding and --shell-x) and :63-100 (.wordmark__glyph and .mark, both drawn in --a-1).
- src/common/styles/route.css: the stage override (:450-470, where --shell-x becomes --stage-x), the logo crop (:1084-1110 and :1350-1362), the about block (:1112-1241: .about-profile, .team, .cofounders, .cofounder), the contact list (.clist, from about :1243), and the viewer (:1449-1720: .lbx-side, .lbx--aside, .lbx-side__col, .lbx-brand, .lbx-aside and the rail).
- src/app/globals.css: the @theme colour block (:40-75), the :root colour block (:169-251), the shell geometry (:306-330), the phone overrides (around :440-480, where --stage-x is 8vw), and the light block (:505-590).
- src/app/[locale]/layout.tsx:78-85 and src/app/(dashboard)/layout.tsx:60-65 (themeColor).
- src/common/components/variants/lightbox.ts (whole file, 149 lines).
- src/common/components/lightbox/LightboxGroup.tsx: :200-230 (ASIDE_CLASS) and :540-560 (the Lightbox element with styles and className). Also LightboxSide.tsx and LightboxHeader.tsx (whole files).
- src/common/components/layout/MarkStepper.tsx (whole file), Masthead.tsx and Wordmark.tsx (whole files).
- src/common/lib/motion/shell.ts:110-120, :260-310 and :640-652, and src/common/lib/motion/preload.ts:180-210. These are the places outside MarkStepper that move or reveal the marks.
- src/modules/contact/components/ContactScreen.tsx (whole file, 215 lines) and its test in __tests__.
- src/common/icons/outline/Instagram.tsx and index.ts.
- src/common/i18n/messages/en.json and fa.json: "nav" (:2-9) and "contact" (:151-162).
- src/common/constants/site.ts:108-118 (the about entry of NAV).
- src/modules/studio/components/AboutScreen.tsx (whole file, 250 lines) and __tests__/AboutScreen.test.tsx.
- src/app/[locale]/(site)/about/page.tsx (whole file).
- src/common/schemas/about.ts:88-130 (About, LocaleCofounder, toLocaleCofounder).
- src/modules/dashboard/components/AboutForm.tsx:100-145 (the Profile section) and src/modules/dashboard/i18n/fa.ts.
- /tmp/claude-0/-root-Chats/360aefa0-bbe5-4eaa-ad95-3dc05850c9be/images/1.png. This is the owner's screenshot of pargar.studio/aboutus with its Co-founders block open. If the file is gone, open https://pargar.studio/aboutus in headless Chromium, expand "Co-Founders" and screenshot it at 1440 wide.

2. GOAL

When this is done, these things are true on /en and /fa, in both themes:

(a) The site's image viewer (yet-another-react-lightbox) sits in the same frame as every page. The inline gutters are the stage's --stage-x on both sides (137px at 1440, 182px at 1920, 8vw below 992px). The top band is --head-h tall, with the logo exactly where the masthead's logo is on the index page. The bottom band is --foot-h tall. The pictures, the sidebar and the rail all live inside that rectangle. The backdrop still covers the whole viewport.

(b) /contact lists the details in three labelled groups, in this order: Address (each address), Phone (each number, then the email), Social networks (Instagram, LinkedIn and any other social). Each group has a small heading.

(c) The index page (/en, /fa, with no section open) shows no masthead dots at all. On a section page the stepper works as it does today.

(d) The About section is called "About us" (en) and "درباره ما" (fa) wherever the nav label appears: the index column, the masthead and the page title.

(e) Both themes are black and white again. The prompt-36 sage tint is gone from every surface, hairline and accent. The only green left is the logo tile in the dark theme, drawn in the business card's sage #d0d3c0. In the light theme the logo stays black.

(f) /about keeps its hero (the lead paragraph and the Disciplines / Based in aside). The separate founder block (the "About Mansoureh Moslehi Fard" heading, the large portrait and the biography) is gone. Mansoureh Moslehi Fard is now the first row of the Co-founders block, followed by the stored co-founders. The block looks like pargar's: photograph at 3 of 12 columns with the name under it, biography at 9 of 12 beside it.

Everything goes through the existing layers (app → modules → common), the existing components and their variants. Every value is a token, every property is logical (inline/block, start/end), and there is no inline style.

3. SCOPE

In scope:
- The site viewer's frame: route.css viewer rules, and variants/lightbox.ts only as far as a site-only override needs.
- ContactScreen.tsx, the .clist CSS, a new LinkedIn outline icon, the new catalog key contact.socials (en + fa), and the ContactScreen test.
- MarkStepper.tsx and the mark handling in shell.ts and preload.ts.
- nav.about in en.json and fa.json.
- The colour tokens in globals.css (both the @theme --color-* names and the raw names, in :root and the light block), themeColor in both layouts, and the dark-theme logo in route.css (with Wordmark.tsx's header comment).
- AboutScreen.tsx, the about and co-founder CSS, the AboutScreen test, and the Profile section heading in AboutForm.tsx (with its fa.ts entry).
- AGENTS.md.

Out of scope:
- The dashboard's viewer. The dashboard does not load route.css. Its viewer stays edge to edge, with --lbx-head at --sp-8.
- The viewer's behaviour: slides, keys, the rail's buttons, the fold, video pause, PDF arrows, followBack and followHome. Only its geometry changes.
- The about schema, the about table and the stored data. There is no migration, and you do not write to data/kavan.db, kavan.db or the uploads. The founder becomes a co-founder ON THE PAGE, not in the database (see 5).
- The team accordion's content and grid.
- The contact schema, the dashboard's contact form, the maps grid (prompt 37) and the contact form on the page.
- The --danger tokens, the text ramps (--t-*) unless a contrast check forces a step, and the on-image tokens other than --a-on-image.
- Deploying. Do not run the edge CLI or ngitool, and do not touch the running container kavan_studio. The owner deploys after review.

Do not refactor any of these in this pass. If one blocks the work, stop and say so.

4. SPECIFICS

4.1 The viewer sits in the page frame.
Measured on the live site (kavan_studio, which serves main) at 1440×900, /en:
- Index page: .masthead is x 137–1303, y 0–135. #home (the logo link) is at x 137, y 52, 162×32. .cols is y 135–837. The footer row is 837–900. So the frame is --stage-x = 9.5vw = 137px on each side, --head-h = 135px, --foot-h = 63px.
- Viewer on /en/projects/adib-apartment (opens on load at ≥80rem): .yarl__container is 0,0 to 1440×900. .lbx-side is x 0–357, full height, with its logo at about x 53, y 16. .lbx-head (the counter) is x 357–1376, y 0–64. The toolbar (fullscreen) is x 1376–1440, y 0–64. The current slide's image is x 373–1424, y 154–811.
- At 1920×1080: frame 182px / 162px / 76px. The viewer is again edge to edge (.lbx-side 0–456, image x 472–1904).
So the viewer runs to every edge while every page keeps 137px of side gutter. The owner wants the viewer's gaps and sizes to be the page's.

Fix, for the SITE viewer only (route.css is loaded by the site layout and not by the dashboard, so route.css rules are site-only by construction):
- The library contains the slides in its container's CONTENT box (variants/lightbox.ts:91-95). Frame that box: padding-inline var(--stage-x) on both sides (at ≥80rem with a sidebar, the inline-start padding becomes var(--stage-x) + var(--lbx-side)), padding-block-start the top band and padding-block-end var(--foot-h). Slides are then measured into the frame, and they re-measure on resize.
- The top band is --head-h tall on the site. --lbx-head is set INLINE on the viewer's root by lightboxStyles (variants/lightbox.ts:45), and an inline custom property beats any class rule. Make it overridable without touching the dashboard. For example: '--lbx-head': 'var(--lbx-head-site, var(--sp-8))' in viewerVars, with route.css setting --lbx-head-site: var(--head-h) on the viewer's root. A custom property set by a class rule on the same element is read when the inline value is computed. Check the root's class first: LightboxGroup.tsx:555 only sets lbx--aside when a sidebar is registered, so a viewer opened from /about or /contact has no class. Use the library's own root class (.yarl__root) under the site stylesheet, or add a site class through the existing className prop. Pick one and record it.
- Everything the library positions from the container's PADDING box has to move into the frame by hand, as prompt 19 already does for the sidebar. That is the toolbar (inset-inline-end: var(--stage-x), vertically centred in the top band), the header row .lbx-head (from the frame's start, or after the sidebar, up to the toolbar), and the previous/next buttons (the photograph area's middle, inside the gutters; keep the three-class specificity from route.css:1493). Nothing may paint into the gutters except the backdrop.
- At ≥80rem: .lbx-side starts at inset-inline-start var(--stage-x), not 0. It runs from the top of the band to the bottom of the frame (block 0 to 100% − --foot-h, or the full height; pick whichever puts its hairline where the index page's column rules are and record it). The rail stays at the sidebar's far inline start. The logo row (.lbx-brand) is the top band's height, so the sidebar logo lands exactly where #home is on the index page: same x (--stage-x) and the same vertical centre. Today it is about y 16; it should be about y 52 at 1440. The back link starts just under the band.
- Below 80rem (no sidebar, e.g. a phone, or a design/media/about/contact trigger at any width): the same frame with the phone values from globals.css (8vw, 10vh, 5vh with their rem floors). The counter and the X sit in the top band. The thumbnails, if a viewer shows them, sit inside the frame.
- Do not change the slide's own sizing logic, the zoom plugin, the keyboard, or the dashboard's look. The opaque .lbx-side background stays, so neighbouring slides still never show through.
- Tests: lightbox.test.tsx (or a new test) checks that viewerVars' --lbx-head still resolves to --sp-8 when nothing overrides it (the dashboard path). Geometry is checked in the browser (7).

4.2 /contact: three labelled groups.
Today ContactScreen.tsx:127-173 renders one <ul className="clist"> in the order socials, addresses, phones, email, with an icon per line and no group headings. Production data (data/kavan.db): one Instagram social, two addresses ("Architecture Studio" Tajrish with a map, and the Persian-only second label), two phones and one email.
Fix:
- Render three groups in this order, each a heading and then a list, inside the existing .contact-split__info column, above the maps (prompt 37 keeps the maps under the list):
  Address — the existing contact.address key ("Address" / "نشانی"); one line per address, with the label, the text and the map link exactly as now.
  Phone — the existing contact.telephone key ("Telephone" / "تلفن"); one line per phone, then the email line (see 5).
  Social networks — a NEW key contact.socials: en "Social networks", fa "شبکه‌های اجتماعی"; one line per social.
- A group with no lines is left out, heading and all, as the list leaves out empty groups today.
- The heading is a real heading (h2 or h3, matching the page's outline: the form column uses h2.sheet__h). Style it as the site's small group label, for example the .side__h look the about page's aside uses (small, tracked, uppercase, --t-lo), not a new look. Give each list aria-labelledby its heading.
- Keep each line's icon, the u-sr words, Lat, bdi and num() exactly as today. Add a LinkedIn outline icon (src/common/icons/outline/LinkedIn.tsx, drawn in the same 24-unit stroke style as Instagram.tsx, exported from the index). Recognise LinkedIn the way isInstagram works (linkedin.com in the url, or "linkedin" / "لینکدین" in the name). A social that is neither keeps its visible name, as now. Do not add a LinkedIn social to any data. The owner adds it in the dashboard.
- Update the header comment block at ContactScreen.tsx:16-21 ("The list, in this order") and strike through the old order (~~…~~).
- ContactScreen.test.tsx: the three headings appear in the order Address, Phone, Social networks. The email line is in the Phone group. An empty group renders no heading. A LinkedIn social renders the icon and an sr-only name. The maps section still follows the lists inside .contact-split__info.

4.3 The index page has no dots.
The yellowish dots are the masthead marks (MarkStepper.tsx:96-104; shell.css:78-88: 3px squares in --a-1). At rest, MarkStepper.tsx:76-82 hides only the two outer marks (prompt 20), so four dots stay visible on the index between the columns.
Fix:
- With no section open (activeIndex == null), every mark is hidden, not just the outer two. Change hideAtRest at MarkStepper.tsx:76 and its header comment (:19-25). Strike through the prompt-20 sentence rather than deleting it.
- The marks must not flash in on the index: check preload.ts:180-210 (it animates the marks in during the intro) and shell.ts:640-652 (it resets mark.style.opacity to '' when a shell unmounts). Both must leave the index with no visible mark, including after you go back from a section to the index.
- On a section page (/en/projects, /en/about, …) the stepper is unchanged: all six marks, the active one at full strength, and the opening transition from shell.ts:263-310 as now.
- Add or extend a MarkStepper test: on "/" every mark's opacity is "0"; on a section path no mark is hidden and the active one is "1".

4.4 "About us".
- en.json nav.about "About" → "About us". fa.json nav.about "درباره" → "درباره ما".
- That one key feeds the index column, the masthead/section label (site.ts:114) and the page title (about/page.tsx:28), so nothing else changes. Leave cap.about, design.about ("About" on a design work's detail is a different heading) and the dashboard's tr('About') alone.
- Grep the tests for the old label ("About" / "درباره" asserted through nav.about) and update them.

4.5 Black and white, with a green logo in the dark theme.
Prompt 36 (commit d320508, "feat(theme): tint the palette with the business card's sage") tinted the whole palette. The "was" value of every changed token is written beside it in globals.css. Revert to black and white:
- Dark (:root and the @theme --color-* twins): --s-0…--s-4 back to #0a0a0a, #0f0f0f, #151515, #1b1b1b, #232323. --rule / --rule-md / --rule-hi back to rgba(245, 245, 245, …), keeping --rule-hi at whatever alpha holds 3:1 on --s-0 and --s-4 (prompt 36 raised it to 0.44; check whether the neutral --s-4 still needs that).
- --a-1 / --a-2 / --a-glow become neutral greys (zero chroma) at the same lightness as today's #d0d3c0 / #969b8f (about #d1d1d1 and #979797; compute L* and use the exact neutral). An active state still reads by lightness alone, as the comments require. --a-on-image becomes the same neutral as --a-1.
- Light block: the surfaces become neutral paper with zero chroma at the pre-36 lightness: #f7f7f7, #f0f0f0, #e8e8e8, #e0e0e0, #d6d6d6. The pre-36 values #f7f7f5 … #d6d6d0 still carry a faint warm/olive cast, and the owner asked for black and white. --a-1 / --a-2 / --a-glow become the neutral inks at the same lightness as #262922 / #4a4e44 (about #272727 / #4c4c4c). The rules and --row-hover go back to rgba(10, 10, 10, …).
- Recompute every contrast ratio written beside a changed token, and fix the comments: "sage-tinted since prompt 36" becomes a struck-through history line plus "neutral again since prompt 38".
- themeColor: [locale]/layout.tsx:81-82 → '#0a0a0a' and '#f7f7f7'. (dashboard)/layout.tsx:63 → '#0a0a0a'. The comment at globals.css says --s-0 is spelled there too, so change both together.
- --sage (#d0d3c0) stays as a token, with one remaining use: the dark-theme logo. Rewrite its comment to say exactly that.
- The dark-theme logo: today .wordmark__logo--on-dark shows public/assets/Moslehi LOGO-3.png, a white "M" on a black tile (both files are pure black/white; sampled). Make the dark theme's tile sage: the light theme's file Moslehi LOGO-2.png is the same 313px tile with the "M" knocked out to transparent. Draw it as a CSS mask over a --sage fill, using the -2 crop geometry already in route.css:1359-1362 for mask-size and mask-position. The result is a sage tile with the "M" showing the black page through it. In the light theme the -2 image shows as now (black tile). This reverses the "no recolouring, no mask" line in Wordmark.tsx's header for the dark ink only; rewrite that comment and say why. Both the masthead and the viewer sidebar's logo (prompt 37) use Wordmark, so both change. Keep the Image elements, alt="" and aria-hidden.
- Search for any other colour literal prompt 36 introduced (git show d320508 -- src) and neutralise it the same way.
- The masthead switch chips (bg-s-3) and the hovered index column (--s-2) simply follow the neutral tokens. Do not restyle them.
- The ported files' own --a-1 uses (.wordmark__glyph, the cursor) follow the token. Do not edit the ported files.

4.6 /about: the founder becomes the first co-founder.
Today AboutScreen.tsx:91-99 renders the hero (.split: lead + aside), :101-124 the founder block (h2 profileHeading + .about-profile portrait + name/role/bio), :132-147 the Co-founders <details>, and :156-199 the team. Production's about row holds the founder's name, role and bio (portrait_image is null, so the shipped /about/mansoureh-moslehi.jpg is used), plus one stored co-founder named "TEST" in both languages.
pargar.studio/aboutus, from its markup: an accordion of "Co-Founders" and "Members", both closed by default. Inside Co-Founders, each row is col-md-3 (the image at its natural ratio, img-fluid, then h3.team-title with the name and h5.team-rank with the role) and col-md-9 (the description). In the owner's screenshot (1.png) the image is a portrait (about 2:3). The name sits under the image in the bright text colour, a size above the body. The description is the larger, dimmer body text with generous leading. There is a hairline above the open block and the heading "Co-Founders" in sentence case.
Fix:
- Keep the hero exactly as it is.
- Delete the founder block (:101-124) and the .about-profile CSS (route.css:1112-1130) along with PORTRAIT_SIZES, if nothing else uses them.
- Build the co-founder list as [founder, ...about.cofounders]. The founder is a LocaleCofounder made from the same field-by-field fallback the screen uses now: name storedOr(about?.name, t('about.name')), role storedOr(about?.role, t('about.role')), bio as now, and image = the portrait (the stored one, or PORTRAIT_PATH with t('about.photoAlt')). The founder therefore always exists, so the Co-founders block always renders. The "left out when empty" branch is now only for a list that is somehow empty.
- Keep the block a native <details> with the team's summary and caret, closed by default, as pargar's is and as prompt 35 built it.
- Match the open block to the screenshot and pargar's markup: the 3/9 split from 768px (already .cofounder, route.css:1226-1241). The photograph's frame is a 2:3 portrait with object-fit cover, not the team's square (a co-founder-only modifier; the team grid stays square). The name is under the photo in --t-hi at the size the screenshot shows relative to the body. The role is under it in --t-lo. The biography is in --t-md at the larger body size with the screenshot's leading, and its measure fills the 9 columns (drop the 68ch cap if the screenshot's line runs longer; it shows about 75–80 characters). Measure pargar at 1440 and 390 in headless Chromium to get the image width, font sizes, colours and gaps, and map each to the nearest existing token. Name any token you add.
- Pargar's two accordion headings share one style. If its heading (sentence case "Co-Founders", a hairline above) differs from today's .team__head (uppercase, --fs-xs, a hairline under), restyle .team__head for BOTH accordions so they stay alike, and record it. Do not restyle only one of them.
- The founder's photo is a LightboxTrigger, as the portrait was, so it still opens in the viewer.
- COFOUNDER_SIZES (:62) changes to match the new frame if the column math changes.
- The page's h2 outline: with the founder heading gone, check that the page still has a sensible heading order (the summaries are not headings; if the page now has no h2, say so in your report and do not invent one).
- The profileHeading field is no longer shown on /about. Keep the column and the dashboard field, but in AboutForm.tsx rename the section heading tr('Profile') to tr('Founder — shown first under Co-founders'). Add the field description tr('Not shown on the page since the founder moved into Co-founders.') to "Profile heading". Add both Persian strings to src/modules/dashboard/i18n/fa.ts (a coverage test enforces it).
- Update AboutScreen's header comment and AboutScreen.test.tsx. No .about-profile, no founder h2. The first .cofounder row holds the founder's name, role, bio and portrait, with the catalog fallbacks when about is null. Stored co-founders follow in order. The co-founder plate has the portrait modifier and the team plate does not.

5. DECISIONS

Assumptions made when this prompt was written. If one is wrong, stop and say so before building.
- "Same gaps and sizes as the main page" means the stage's frame: --stage-x on both sides, a --head-h top band and a --foot-h bottom band, at every width, for every viewer on the public site. It does not mean the index's five-column grid inside the viewer.
- "Yellow dots on the index page" are the masthead marks, drawn in --a-1 (#d0d3c0, which reads yellow-green on the dark canvas). The custom cursor is white (chrome.css:123-142) and is not touched. The stepper stays on section pages because the owner named the index only.
- "Logo in dark mode should be green … remove the green colour in both light and dark modes … revert to black and white" means: the palette (surfaces, rules, accents) goes back to neutral in both themes, and the dark theme's logo tile becomes the business card's sage. The light theme's logo stays black. The logo files themselves are black and white today, so this needs the mask in 4.5. If the owner meant "no green anywhere, the logo included", the mask is the one thing to drop.
- The email is not in the owner's list. It stays on the page, as the last line of the Phone group, because it is a direct contact like a number. The alternative is a fourth "Email" group; do not do that without the owner.
- "Move the founder to co-founder" is done in the rendering, not in the data. The founder's dashboard fields keep editing her, and she renders first. No migration and no data write. The stored "TEST" co-founder in production is the owner's test row; leave it.
- Pargar's Co-founders block is closed by default, so ours stays closed. The screenshot shows it open because the owner opened it.

Open decisions. Do not resolve these silently. Record whichever you choose in AGENTS.md.
- Whether .lbx-side runs the full viewport height or stops at the bottom band. Recommended: stop at the bottom band, so its hairline matches the index's column rules, which end at --foot-h.
- Whether the phone viewer (below 992px) keeps the 8vw gutter or a smaller one. Recommended: the same 8vw, because the owner asked for the exact page gaps. Report the resulting picture width at 360 and 390.
- Whether the dark-theme tile is sage with a black "M" (the mask in 4.5) or black with a sage "M". Recommended: the sage tile, because the tile is what reads as "the logo is green" at 2rem.

6. ARCHITECTURE NON-NEGOTIABLES

- app → modules → common, one way. Modules are consumed through their index.ts barrels only, as eslint.config.mjs enforces. The LinkedIn icon lives in common/icons/outline.
- Server Components stay server. ContactScreen, AboutScreen, Masthead and Wordmark remain server-safe. MarkStepper and the lightbox leaves are already client.
- No colour, radius, duration or z-index literal in a component or rule. Every colour lives in globals.css as a token under both its names (--color-* and raw). Use logical properties only; no left/right where direction matters. The logo-crop rules' physical left/top is the existing, documented exception, and the mask position follows it.
- Do not edit the ported files' rules (shell.css, panel.css, chrome.css); restate in route.css when a ported rule must change, as the file already does.
- Class rules where base.css's unlayered button reset beats utilities, as the rail already does.
- No `any`. No ignoreBuildErrors / ignoreDuringBuilds / --no-verify / blanket eslint-disable / .skip.
- No new dependency.
- Reuse what exists. Extend the viewer's variables, the co-founder markup and the contact list rather than forking them.
- Every link resolves to a real page.
- Catalog keys exist in both en.json and fa.json, and no key may hold { or }. Dashboard tr() literals need their fa.ts entry.

7. VERIFICATION

npm run typecheck && npm run lint && npm run build && npm run test

All four pass, or the change is not done.

Then check in a browser (headless Chromium: playwright-core, with the browser at /root/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome). Run next dev with TURSO_DATABASE_URL=file:<a COPY of data/kavan.db> and UPLOAD_DIR=<a scratch dir> holding a copy of the uploads (docker cp kavan_studio:/data/uploads). Never write to data/kavan.db, kavan.db, the volume or uploads/. Restart dev after editing the copy directly ('use cache'). Fill a form's first field only after networkidle. The dashboard login page has a language-switch submit button, so click "Sign in" by name. The password is ADMIN_PASSWORD in .env.local; do not print it.

- Viewer frame, at 1440×900, 1920×1080, 1280×800, 1024×768, 390×844 and 360×740, on /en and /fa, both themes: open /en/projects/adib-apartment (it opens on load at ≥1280) and an image from /en/about. Report the rects of .yarl__container's content box, .lbx-side, .lbx-brand's logo, .lbx-head, the toolbar, both nav buttons and the current slide's image, next to the index page's .masthead, #home and .cols at the same size. Expected: the logo's x and centre-y equal #home's (±2px). Nothing but the backdrop is inside the gutters. The image's box sits within [--stage-x, W − --stage-x] × [--head-h, H − --foot-h]. Swipe or arrow to the next slide and resize the window once: still inside. The dashboard's viewer (open any image preview in /dashboard/projects) is unchanged; compare with the branch point.
- /en/contact and /fa/contact at 360, 900 and 1440: the headings in the order Address, Phone (or Telephone; whatever the key says), Social networks. Lines under each, the email last under Phone, the maps still under the lists. On the DB copy add a LinkedIn social and an empty-phones case to see the icon and the omitted group.
- Index /en and /fa at 1440 and 390, both themes: no .mark has a computed opacity above 0 after the intro has finished. Click into Projects: the stepper appears as before. Go back to the index: no dot.
- "About us" / "درباره ما" on the index column, the masthead section label and the /about tab title.
- Palette: read the computed --s-0…--s-4, --a-1, --a-2 and --rule-hi in both themes and confirm zero chroma (r = g = b). Screenshot the index, a project page, /about and /contact in both themes. The masthead logo and the sidebar logo show a sage tile in the dark theme and a black tile in the light theme. Flip the theme with the switch: the logo swaps in place.
- /about at 390, 768 and 1440, /en and /fa: the hero is unchanged, there is no founder block, and Co-founders is closed. Open it: the first row is Mansoureh Moslehi Fard with the portrait (2:3), name, role and bio. The TEST row follows. Put a screenshot of the open block at 1440 beside the owner's 1.png and list every visible difference you could not close.
Report anything you could not verify, and why.

8. THEN

1. Update AGENTS.md with a new section, "The viewer's frame, contact groups, no index dots, About us, black and white, the founder as co-founder (prompt 38)". Record the frame (which tokens, the --lbx-head-site override and why the dashboard is untouched), the contact groups and the email placement, the hidden marks, the nav label, every token's old → new value with its ratio, the logo mask, the founder-as-first-co-founder rendering, the .team__head decision, every decision from 5, and what was and was not verified. Strike through the superseded lines in the prompt-20 marks note, 36.1 and the prompt-35 and prompt-37 5 sections you change (~~…~~) rather than deleting them, as the file does elsewhere.
2. Switch to Sonnet at medium effort and commit the work following the git-flow skill (.claude/skills/git-flow): one logical change per commit (roughly one per item 4.1–4.6, plus docs), type(scope) subjects, why-first bodies. commitlint here allows only feat|fix|docs|style|refactor|perf|test|chore, requires a scope, and limits body lines to 100 characters. The repo's commits carry a Co-Authored-By trailer, and the git-flow scripts strip it by default. Check git log -3 --format=%B for the form, and if a commit lacks it, add it with git commit --amend --no-edit --trailer "Co-Authored-By: …". The branch is already prompt-38-frame-contact-palette-cofounders from step 0: commit onto it, and do not let git-flow create or rename a branch. Do not push or merge. Never commit to main.

Work on a new branch: prompt-38-frame-contact-palette-cofounders. Create and switch to it before making any changes.
````

---

> Send with `main` checked out (783861c or later) and clean apart from the untracked files named in clause 0.
