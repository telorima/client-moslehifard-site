# Design and media detail pages: one content column, a cover switch, reload, PDF arrows

**Prompt 31**

Fixes four problems on the public design-work and media detail pages. First, everything under the header moves into one centred content column, 10/12 wide from 1024px. The plates, facts table, text, PDF and videos all share that column's edges, and the two-column split is rebuilt to a standard media-first proportion. Second, a per-record switch hides the cover image on the page. Third, the video and PDF viewers each get a reload button. Fourth, the PDF viewer loses its grey ground and its previous/next buttons, and gets arrow icons over the page instead.

---

## Prompt 31 — Detail content column, cover switch, reload, PDF arrows

- **Model:** Opus 5 · high
- **Branch:** `prompt-31-detail-column-viewers`
- [ ] Sent

This covers the detail CSS, DesignDetail, MediaDetail, the PDF viewer, the video player, a new `show_cover` column with migration 0012, the Page layout section of both dashboard forms, the new catalog strings, tests, and the AGENTS.md record.

````text
0. BRANCH

Work on a new branch: prompt-31-detail-column-viewers. Create and switch to it before making any changes. Branch it from prompt-30-production-deploy, which is the checked-out branch. The chain prompt-24 … prompt-30 is not merged into main, and each prompt branches from the one before it.

You run as root. Git works in this folder as root because it is in the global safe.directory list. Do not su to another user and do not chown anything.

The working tree has three untracked files that are not yours: prompts/prompt-25-27.html, prompts/prompt-28-30.html and uploads-docker-20260923-130019.zip. Do not stage, commit, move or delete them.

1. READ FIRST

AGENTS.md is about 490 KB. Do not read it whole: run grep -n '^#\{1,3\} ' AGENTS.md, then sed -n only the sections below.
- "Architecture" (line 16), "Verification" (line 29) and "Bans" (around line 6692).
- "Videos on media entries (prompt 26)", around line 5702, especially "The player: common/components/video/".
- "A PDF on design works (prompt 27)", around line 6050, especially "The viewer: common/components/pdf/".
- "Detail layouts on design and media (prompt 28)", around line 6364. It is the whole background for item 4.1: the section keys, the split, the height budgets, the sticky column.
- "PDF buttons without tracking (prompt 29)" and "Production deploy (prompt 30)".

Then read the matching guides in .claude/skills/nextjs-app-architecture/references/, starting from its index, for schemas, Server Actions and forms. Load the responsive-contract skill (/root/Chats/.claude/skills/responsive-contract) and apply it to every width decision below.

Then read these files:
- src/modules/design/components/DesignDetail.tsx (whole file, 138 lines) and src/modules/media/components/MediaDetail.tsx (whole file, 231 lines).
- src/modules/design/components/DesignPdf.tsx and src/modules/media/components/MediaVideos.tsx.
- src/common/components/pdf/PdfDocument.tsx, PdfViewer.tsx and PdfFrame.tsx.
- src/common/components/video/VideoPlayer.tsx.
- src/common/components/collection/DetailPlates.tsx. Read the header (:1-75) and the empty branch at :182, which renders the placeholder plate when there are no images.
- src/common/components/collection/BackLink.tsx:28. The site draws its icons as inline SVG there; there is no icon library.
- src/common/styles/route.css: the prompt-19 measure block (:1271-1297), "VIDEOS ON A MEDIA ENTRY" (:1555-1633), "A PDF ON A DESIGN WORK" (:1636-1720) and "DETAIL LAYOUTS ON DESIGN AND MEDIA" (:1722-1827).
- src/common/styles/panel.css:240 (.detail) and :266 (.detail__blurb).
- src/app/globals.css:318-330 (the detail budget tokens) and :387 (the phone PDF budget). Also --s-1 at :168 (dark) and :436 (light), and the *-on-image tokens around :218-226.
- src/common/services/schema.ts: design_works pdfFile :258, layout :265, sectionOrder :273; media videos :376, layout :378. Also the existing boolean column pattern, e.g. visible at :706.
- src/common/schemas/design-work.ts (row schema :79-86, locale mapper :111-114, summary Omit :124, write schema :169-173) and src/common/schemas/media.ts (row :103-104, mapper :133-134, summary Omit :144, write :199-200).
- src/common/schemas/detail-layout.ts and its test, src/common/schemas/__tests__/detail-layout.test.ts.
- src/modules/dashboard/schemas/design-work-form.ts and media-form.ts. They are the layout/sectionOrder path end to end; media-form.ts touches it at :103, :129, :152, :181, :218 and :248.
- src/modules/dashboard/components/DesignWorkForm.tsx:275-296 and MediaForm.tsx around :322 (the "Page layout" section), src/modules/dashboard/components/DetailLayoutField.tsx, and src/common/components/form/FormCheckbox.tsx.
- src/modules/dashboard/i18n/fa.ts. Every tr() literal needs a Persian entry here, and a coverage test enforces it.
- src/common/i18n/messages/en.json:181-191 and fa.json:179-191. These hold the design.pdf* and media.videos keys.
- src/modules/design/components/__tests__/DesignDetail.test.tsx and src/modules/media/components/__tests__/MediaDetail.test.tsx.

2. GOAL

When this is done, these things are true on /fa and /en, for /design/<slug> and /media/<slug>:

(a) Under the header (BackLink, title and blurb on design; BackLink, eyebrow, title and quote on media) there is ONE content column. From 1024px it is 10/12 of the article's content width, centred. Below 1024px it is the full content width. Every section inside it shares that column's inline-start and inline-end edges: the plates row, the facts table, the PDF section, the videos section, the related project and the gallery band. The prose and the note start on the same inline-start edge and keep their 68ch reading measure. The header does not move; it stays flush with the masthead, as today.

(b) The two-column ("split") layout is a standard media-first split inside that same column. The PDF or video column is the wider one. The tops of both columns sit on the same line. The media column stays sticky. Nothing in it falls below the fold at 1280×800.

(c) Each design work and media entry has a "Show the cover image on this page" switch in the dashboard. It is on by default, including for every existing row. When it is off, the page leaves the cover out of the head plates and the viewer. The card on /design and /media keeps its cover either way.

(d) The video player and the PDF viewer each have a reload button. The PDF viewer has no grey ground behind or around the page and no previous/next buttons under it. Instead, two arrow icon buttons sit over the page, absolutely positioned.

Everything goes through the existing layers: app → modules → common, the Zod write schemas, the Server Actions, RecordForm and the form primitives. Every value is a token, and every property is logical (inline/block, start/end). The only inline style allowed is the kind that already exists (the page's measured width and height in PdfDocument). There is no new dependency.

3. SCOPE

In scope:
- The detail CSS in route.css (and, only if needed, the two panel.css rules named above).
- DesignDetail.tsx, MediaDetail.tsx, DesignPdf.tsx and MediaVideos.tsx.
- DetailPlates.tsx, only to let a caller suppress the placeholder.
- Everything in common/components/pdf/ and common/components/video/.
- The show_cover column, migration 0012, the row and write schemas, both dashboard form schemas and both forms.
- New catalog keys in en.json and fa.json, new fa.ts dashboard strings, tests, and the AGENTS.md record.

Out of scope:
- ProjectDetail and /projects/<slug>. It shares .detail and DetailPlates; its rendered output must not change. Check with a screenshot before and after.
- The cards and index grids on /design and /media, the lightbox, GalleryBand's own geometry, the masthead and footer, and the dashboard's other sections.
- The prompt-28 section-order list and the side the split puts each column on. Body is at the inline start (the right on /fa), media at the inline end. Keep both.
- media-chrome's own shadow-DOM controls beyond what its custom properties and slots allow.
- Deploying. Do not run the edge CLI or touch data/kavan.db. The owner deploys after review.

Do not refactor any of these in this pass. If one blocks the work, stop and say so.

4. SPECIFICS

4.1 The content column.
Measured on the live site at 1440×900 (/fa/design/test-test, a vertical work): the article is x 137–1303. The title and prose end at 1303, and the plates and facts span 137–1303. But the PDF section is x 283–1157: route.css:1790-1796 makes .detail > .detail__pdf and .detail > .detail__videos 75% wide and centred from 1024px. So three different edges show on one page. On /fa/design/aaa (split) the PDF heading's rule, the page and the plates all start at different heights.

Fix: wrap everything after the header in one element, <div className="detail__body">, in both DesignDetail and MediaDetail. The split, the vertical sections, the related project and the gallery all go inside it. LightboxAside stays where it is.
- Give .detail__body inline-size 100% below 1024px. From 1024px give it calc(100% × 10 / 12) with margin-inline auto. Derive the fraction from the site's 12-column content width; the responsive contract's container rules say how. Put the width in one new token in globals.css (e.g. --detail-body-w), not in two selectors.
- Delete the 75% rule at route.css:1790-1796. The PDF and videos sections are now 100% of .detail__body.
- Every section inside is inline-size 100% of .detail__body. The prompt-19 68ch measure (route.css:1289-1295) stays on .prose, .detail__note and .detail__related's text. Make sure it is applied with margin-inline-start at the column's start and never centred, so its start edge is the column's edge. .detail__related's link row, the plates and .spec take the full column. The prompt-28 selectors .detail--design > .spec and .detail--media > .spec (:1766-1772) must be retargeted to the new parent (.detail__body > .spec), or the facts table goes back to 68ch. Search route.css and panel.css for every "> .prose", "> .spec", "> .detail__pdf" and "> .detail__videos" child selector under .detail and move each one to .detail__body.
- Vertical spacing between sections stays as it is today (the --sp-5 / --sp-6 margins).
- DetailPlates' sizes hint: its full-width sizes string assumes the plates span the content width. Scale it to 10/12 from 1024px, just as inSplitColumn already scales it for a half column (prompt 28, "41vw = ⌈81 / 2⌉"). Give DetailPlates a prop for the column fraction, or fold it into the existing hint. Do not change the plate geometry.
- The PDF inside the column: a LANDSCAPE page (a deck, like test-test's) fills the column's width. A PORTRAIT page stays contained in the height budget (--pdfv-max-h), so it is narrower than the column and centred in it. That is deliberate: an A4 page at 972px wide would be about 1370px tall, and its arrows would sit off-screen. The section heading and its rule span the full column, and they carry the column's edges.
- The video: .vlist__figure is min(100%, budget × 16/9). At 1440×900 the budget width (1200) is wider than the column (about 972), so the player fills the column. Keep the rule.

4.2 The split, rebuilt.
Inside .detail__body, from 1024px:
- The columns are minmax(0, 7fr) for media and minmax(0, 5fr) for body, keeping the named areas "body media" and the source order (media first). The PDF or video is the page's focus, so it gets the wider column. Equal halves left a portrait PDF with grey bars on both sides, and a 385px-wide facts table was still fine at 5fr.
- Both columns start on one line. In the split, the media column's section heading (DesignPdf's "PDF" h2, MediaVideos' "Videos" h2) is visually hidden but kept in the accessibility tree. Use the project's existing visually-hidden utility if there is one (search route.css and globals.css); otherwise add one class, once. Then the page's first pixel and the first plate share a top edge. In vertical, the heading stays visible.
- Keep the sticky rules (route.css:1823-1826) and the lowered budgets (:1814-1818). Recompute the PDF budget: the bar under the page is now one line (item 4.4) and the heading is hidden, so 10rem is too much. Measure at 1280×800 so that the page, the arrows and the one-line bar all sit inside the scroller. Put the result in the same custom property.
- Below 1024px: unchanged. The columns stack, media first, nothing is sticky, and the heading is visible again.
- The gap between the columns is the ladder step the responsive contract gives for a two-column content split at that width. Do not guess a value.

4.3 Show the cover (the feature flag).
- Column: show_cover on design_works and media: integer('show_cover', { mode: 'boolean' }).notNull().default(true), in src/common/services/schema.ts next to layout. Generate the migration with npm run db:generate -- --name show_cover. It must be drizzle/0012_show_cover.sql with exactly two ALTER TABLE … ADD statements: no table rebuild, and DEFAULT 1 NOT NULL so every existing row reads as shown.
- Row schema: the Bans rule applies. A missing or NULL value reads as true. Pin that by name in a test next to detail-layout.test.ts, for both tables. Write schema: showCover is a required boolean in both strictObjects. Leave it out of DesignWorkSummary / MediaSummary (add it to the Omit lists at design-work.ts:124 and media.ts:144), because a card never reads it.
- Dashboard: a FormCheckbox "Show the cover image on this page", in the existing "Page layout" section of DesignWorkForm (:275) and MediaForm (:322), above DetailLayoutField. Help text: "Turn this off when the PDF or the videos should be the first thing a visitor sees. The card on the list page keeps its cover either way." Thread showCover through both form schemas at every place layout is threaded today (defaults: true; row → form; form → submission), and add a case to both action tests.
- Page: when showCover is false, images = work.gallery (or entry.gallery) only; the cover is not prepended at DesignDetail.tsx:72 / MediaDetail.tsx:97. The head plates, the band split (HEAD_PLATE_COUNT) and the viewer then all follow from that one list.
  One edge case: DetailPlates renders the placeholder plate when it gets no images (:182). A record with the cover hidden and no gallery must render NO photos section at all, not the placeholder: the owner asked for the photograph to go away, not for a grey stand-in. Add a prop (e.g. placeholder={false}) that makes DetailPlates return null when it is empty, and pass it only in this case. ProjectDetail does not pass it and keeps the placeholder.
- The generateMetadata / Open Graph image of both routes is out of scope. Leave whatever it reads.

4.4 The PDF viewer.
- No ground. .pdfv__stage (route.css:1665-1669) and .pdfv__frame (:1675-1681) lose background: var(--s-1). The placeholder frame keeps its A4 shape, drawn with a 1px var(--rule) border so it does not vanish. The page itself stays paper: pdf.js paints the PDF's own white, which is the document's content, not ours.
- No bar buttons. Remove the two Buttons at PdfDocument.tsx:201-221.
- Arrows over the page. Wrap the rendered page in a position: relative box exactly the page's width and height (the width PdfDocument already computes; the height is the canvas's). Place two icon buttons in it with position: absolute, vertically centred (inset-block-start: 50%, translate), one at each inline end, inset --sp-3 from the page's edge.
  - Their order follows the page's language, as the prompt-27 header (:44-49) decides: on /fa "previous" is at the right. The stage is dir="ltr", so give the arrow box dir={isRTL ? 'rtl' : 'ltr'} or place the buttons with explicit logic, and keep the keyboard mapping at :132-140 in agreement with where the buttons are.
  - Icon: an inline SVG chevron in the BackLink.tsx:28 style (stroke currentColor, aria-hidden). It points outward, toward its own side, and is mirrored for RTL by the placement, not by a second icon.
  - Hit area at least 44×44px (the responsive contract's touch target). background var(--scrim-on-image), colour var(--t-on-image), radius var(--radius-control). These are the on-image tokens the video controls already use, because the buttons sit over paper in both themes.
  - Visible at rest (touch has no hover) at a reduced opacity token, full opacity on hover and :focus-visible. :focus-visible gets the site's outline. No transition beyond the site's existing duration token, and none at all under prefers-reduced-motion.
  - aria-label is labels.previous / labels.next (the existing design.pdfPrevious / pdfNext keys). At the first or last page the button is disabled. If it had focus, move focus to the other arrow (the DetailLayoutField pattern from prompt 28).
  - Hidden while the page count is unknown, and on the error frame.
- The bar under the page becomes one line, as wide as the page (the existing inlineSize): the counter (.pdfv__count, aria-live polite) at the inline start, then the reload button and the download link at the inline end. Keep the prompt-29 rule: no letter spacing on Persian text in anything you add.

4.5 Reload, on both viewers.
- PDF: a reload icon button (inline SVG circular arrow, aria-label from a new label, labels.reload). It remounts <Document> through a reloadKey state. That re-requests the file and clears react-pdf's error state. The current page is kept: clamp it to the new numPages in onLoadSuccess, as :171 already does. The error frame (PdfFrame) gains an optional action slot, and on error it shows the message and the same reload button. So a PDF that failed has a visible way back, and the download link stays.
- Video: a reload control in the player. Put a plain <button> in the MediaControlBar (media-chrome accepts light-DOM children there; style it through .vplayer__bar in route.css with the on-image tokens). Give it the same icon and aria-label labels.reload. It calls video.load(), restores the currentTime it had once loadedmetadata fires, and resumes playback only if the video was playing. On the <video> element's error event, show a centred overlay in the frame (media-chrome's centered-chrome slot, where MediaLoadingIndicator already sits) with labels.error and the same reload button.
- VideoPlayer takes labels: { reload, error } alongside label. MediaVideos resolves them from the catalog, as a client leaf takes no catalog (prompt 8).
- New public catalog keys, English and Persian, verbatim:
  design.pdfReload: "Reload PDF" / "بارگذاری دوبارهٔ PDF"
  media.videoReload: "Reload video" / "بارگذاری دوبارهٔ ویدیو"
  media.videoError: "The video could not be played." / "پخش ویدیو ممکن نشد."
  No { or } in any value (catalog.test.ts forbids them).

4.6 Tests.
- DesignDetail.test.tsx / MediaDetail.test.tsx: every section is inside .detail__body. With showCover false the cover is absent from the plates. With showCover false and no gallery there is no photos section and no placeholder. In the split, the media heading is still in the accessibility tree (getByRole('heading')).
- A PdfDocument test with react-pdf mocked: no "Previous page" / "Next page" text buttons in the bar, two arrow buttons with those aria-labels, disabled at the ends, focus handed over at an end, the reload remounts the Document, and the error frame shows the reload.
- A VideoPlayer test: the reload button calls load(), and the error overlay appears on the error event.
- Schema tests for show_cover as in 4.3, and the dashboard's FormCheckbox in both form tests, in Persian too.

5. DECISIONS

Assumptions made when this prompt was written. If one is wrong, stop and say so before building.
- The owner chose the column's alignment: the content under the header is a CENTRED 10/12 column from 1024px, and the header stays flush with the masthead. So the title overhangs the column by 1/12 on the inline-start side. That is intended; do not move the header into the column.
- The owner chose the flag: per record, on by default, for design works and media only.
- "The white background" is the --s-1 ground of .pdfv__stage / .pdfv__frame (#f0f0ed in the light theme, measured as rgb(240,240,237) on the live stage), not the paper of the PDF itself.
- "Card title image" means the record's cover (cover_image), which the index card and the first head plate both show.
- Production holds 2 design works (test-test vertical with a landscape PDF; aaa split with a portrait PDF and a cover) and 1 media entry (aaa, split, one video, no cover). The dev kavan.db holds none. Test in the browser against a scratch copy (see 7).

Open decisions. Do not resolve these silently. Record whichever you choose in AGENTS.md.
- The 7fr:5fr split ratio. Recommended as written. If the responsive contract's ladder names a different standard ratio for a media/content split, use the contract's and say so.
- 10/12 versus 9/12. 10/12 is recommended at every width from 1024px. If at 1920 the column's text lines or the facts table read too wide, 9/12 from 1440px is the one allowed variation. Measure before you choose it.
- Whether the PDF arrows hide on hover-capable devices until the pointer is over the page. Recommended: no, always visible at reduced opacity, for discoverability.

6. ARCHITECTURE NON-NEGOTIABLES

- app → modules → common, one way. Modules are consumed through their index.ts barrels only, as eslint.config.mjs enforces. The new pieces live where their neighbours are: the flag's column and schemas in common/, the form bits in modules/dashboard, the viewers in common/components/pdf and common/components/video. react-pdf is imported from common/components/pdf/ only, and media-chrome from common/components/video/ only.
- Server Components stay server. Only PdfDocument, PdfViewer and VideoPlayer are client leaves, and they get every string as a prop.
- No colour, radius, duration or z-index literal in a component or rule. Missing tokens are added to globals.css. Logical properties only; no left/right where direction matters.
- Never add a column without making the read tolerate its absence (Bans).
- No `any`. No ignoreBuildErrors / ignoreDuringBuilds / --no-verify / blanket eslint-disable / .skip.
- No new dependency. The icons are inline SVG.
- Reuse what exists; extend DetailPlates, PdfFrame and VideoPlayer rather than forking them.
- Every link resolves to a real page.

7. VERIFICATION

npm run typecheck && npm run lint && npm run build && npm run test

All four pass, or the change is not done.

Then check in a browser (headless Chromium: playwright-core with /root/.cache/ms-playwright/chromium-1243). Use a COPY of data/kavan.db migrated to 0012 (TURSO_DATABASE_URL=file:<copy>), because that copy holds the real records listed in 5, and a scratch UPLOAD_DIR holding copies of their files. Copy the files from the client-moslehifard-site_uploads volume with docker cp or a throwaway container. Never write to data/kavan.db, the volume or uploads/. Dev DB note: run npm run db:migrate on the dev kavan.db too, after cp kavan.db kavan.db.bak-before-prompt-31.

On /fa and /en at 390, 768, 1024, 1280 and 1920 wide:
- Vertical (design test-test; switch media aaa to vertical on the copy): the plates, the facts table, the PDF/videos section rule, the related project and the gallery all report the same getBoundingClientRect left and right. The prose's start edge equals the column's. The column is 10/12 of the article from 1024px and the full width below. There is no sideways scroll.
- Split (design aaa, media aaa): the 7:5 columns, both tops on one y, the media on the left on /fa and on the right on /en, sticky. At 1280×800 the PDF page, both arrows and the bar are fully inside the scroller.
- PDF: no ground colour on the stage (computed background transparent), arrows over the page, disabled at the ends, the keyboard arrows agreeing with the buttons, the reload re-requesting the file (see the network log), and the error frame's reload (point one record's pdf_file at a missing path on the copy).
- Video: reload restores the position, and the error overlay appears (a missing file on the copy).
- The cover switch: toggled off in the dashboard for design aaa, the cover is gone from the page and still on the /design card. Toggled off with no gallery: no photos section.
- /fa/projects/<any slug> renders exactly as before: compare screenshots with those from the branch point.
Report anything you could not verify, and why.

8. THEN

1. Update AGENTS.md with a new section, "Detail content column, cover switch, reload and PDF arrows (prompt 31)". Record the column token and fraction, the removed 75% rule, the retargeted selectors, the split ratio and the hidden heading, show_cover and migration 0012 (with the owner's commands: back up data/kavan.db, then /root/srv/nginx/edge app build client-moslehifard-site and app up, as in prompt 30), the arrows and the reload on both viewers, the new catalog strings (authored Persian, owed a native reader), every decision from 5, and what was and was not verified. Strike through the superseded lines in the prompt-27 and prompt-28 sections (~~…~~) rather than deleting them, as the file does elsewhere.
2. Switch to Sonnet at medium effort and commit the work following the git-flow skill: one logical change per commit, type(scope) subjects, why-first bodies. commitlint here allows only feat|fix|docs|style|refactor|perf|test|chore, requires a scope, and limits body lines to 100 characters. The branch is already prompt-31-detail-column-viewers from step 0: commit onto it, and do not let git-flow create or rename a branch. Do not push or merge. Never commit to main.

Work on a new branch: prompt-31-detail-column-viewers. Create and switch to it before making any changes.
````

---

> Send after prompt 30's branch (`prompt-30-production-deploy`) is checked out and clean apart from the three untracked files named in clause 0.
