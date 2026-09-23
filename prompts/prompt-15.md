# Placeholder pictures, touch chrome and the RTL alignment holes

**Prompt 15**

Four changes in one pass: a shipped 1080×675 placeholder bitmap fills every empty image slot on the
site, the front page's five columns go back to revealing their artwork on interaction instead of
showing it permanently on small screens, the studio page's step rail stops occupying the viewport on
phones and tablets, and the two ported `text-align: left` rules that left Persian cards and tables
aligned the wrong way get logical overrides. When it lands, `/fa` reads right-to-left everywhere a
card or a row does, and no frame on the site is an empty grey box.

## Prompt 15 — Placeholder images, touch-hoverable columns, a scrolling studio rail, and RTL cards and rows

- **Model:** Opus 5 - High effort
- **Branch:** `prompt-15-placeholders-touch-and-rtl`
- [ ] Sent

Reverses prompt 14's "a record with no photograph shows no photograph" for the empty state only,
removes prompt 12's always-on column artwork, moves the route scroller below 900px, and adds the two
`text-align: start` overrides `i18n.css` never carried.

````text
0. Work on a new branch: prompt-15-placeholders-touch-and-rtl. Create and switch to it before
   making any changes.

1. READ FIRST

Read AGENTS.md and the nextjs-app-architecture skill references in
.claude/skills/nextjs-app-architecture/references/ (start from README.md) before writing any code.

Then read these files, all of which this change touches or depends on:

  src/common/components/collection/CardPlate.tsx
  src/common/components/collection/DetailPlates.tsx
  src/common/components/collection/GalleryBand.tsx
  src/common/components/collection/__tests__/plates.test.tsx
  src/common/components/layout/ColumnShell.tsx
  src/common/components/layout/Lat.tsx
  src/modules/studio/components/StudioScreen.tsx
  src/modules/contact/components/ContactScreen.tsx
  src/modules/media/components/MediaCard.tsx
  src/modules/media/components/MediaDetail.tsx
  src/common/constants/uploads.ts
  src/common/schemas/image.ts
  src/common/styles/route.css
  src/common/styles/shell.css
  src/common/styles/panel.css
  src/common/styles/i18n.css
  src/common/lib/motion/shell.ts
  src/app/[locale]/layout.tsx

In AGENTS.md, read specifically:
  - line 85 onward, the bullet "The site ships zero image files ... REVERSED IN PROMPT 14"
  - line 1885 onward, "A record with no image keeps its generated drawing — REVERSED IN PROMPT 14"
  - line 2691 onward, the note that the five index columns are chrome rather than records
  - "Galleries and required fields (prompt 14)" at line 2736

2. GOAL

When this is done:

  - Every image slot on the public site that has no uploaded photograph renders the shipped
    placeholder bitmap instead of an empty frame. No visitor sees a grey rectangle where a picture
    belongs.
  - The five front-page columns do not show their artwork at rest on a phone or a tablet. The
    artwork appears on interaction, at every width, exactly as it does with a mouse.
  - On /studio below 900px the numbered step rail scrolls away with the page instead of holding
    the top of the viewport while the content moves under it.
  - On /fa, card text and row-table text align to the right like the rest of the Persian page.

Expressed properly throughout: three-layer architecture (app -> modules -> common), modules consumed
through their index.ts barrels only, semantic design tokens with no colour literal anywhere, Server
Components by default with 'use client' only on the leaves that need it, next/image everywhere with
no hand-rolled lazy-loading, no inline <style> blocks and no !important.

3. SCOPE

In scope:
  - src/common/components/collection/ — CardPlate, DetailPlates, and their test
  - src/common/components/layout/Lat.tsx
  - src/modules/studio/components/StudioScreen.tsx
  - src/modules/contact/components/ContactScreen.tsx
  - src/modules/media/components/MediaCard.tsx and MediaDetail.tsx
  - src/common/constants/uploads.ts (one new exported constant)
  - src/common/styles/route.css (every CSS change in this prompt lands here)
  - public/placeholder.webp (git add it — it is currently untracked)
  - AGENTS.md

Out of scope. Do not refactor these in this pass; if one blocks the work, stop and say so:
  - src/common/styles/shell.css, panel.css and i18n.css. All three open with "PORTED VERBATIM —
    rules unchanged" and must not be edited. i18n.css additionally states at its lines 4-10 that
    only its trailing "NOT PORTED" language-switch block was ever written; nothing else there may
    be touched. Every override in this prompt goes in route.css, which
    src/app/[locale]/layout.tsx:43-48 imports in the order base -> shell -> panel -> chrome ->
    route -> i18n. route.css is imported AFTER panel.css, so a rule at equal specificity wins on
    order with no !important.
  - src/common/lib/art/. The generated-art layer is untouched by this prompt. Do not add
    'use client' anywhere under it (AGENTS.md line 100).
  - The dashboard at src/app/(dashboard)/. It is dir="ltr" by decision, and its list tables already
    render Persian titles correctly with dir="rtl" lang="fa" on the element — see
    ProjectListScreen.tsx:165-167, MediaListScreen.tsx:113-115 and DesignWorkListScreen.tsx:124-126.
    It is not the bug in section 4.4.
  - The upload pipeline, the /api/media route, the image schemas' read/write rules, and the database.
  - RailDrawer and the narrow-screen filter bar (route.css:111-250). The studio rail is a plain
    `.route__rail > .jump`, not `.rail__wide`, so it is not the drawer.

4. THE WORK

4.1 THE PLACEHOLDER IMAGE

public/placeholder.webp already exists in the working tree. It is 1080x675 pixels — that is 8:5
(16:10), not 16:9, and stating it matters because every frame on this site is 4:3
(`.card__frame` panel.css:155, `.gband__f` route.css:499-505, `.detail__plate` panel.css:281). With
`object-fit: cover` it crops top and bottom in a 4:3 box, which is correct and is what an uploaded
photograph already does. Do not change any frame's aspect-ratio to suit it.

`git status` reports it as `??` — untracked. `public/` is not in .gitignore (only `/uploads/` at
.gitignore:43), so `git add public/placeholder.webp` as part of this work or the change ships
without its own image.

4.1.1 Add one exported constant rather than repeating the string in seven files. Put it in
src/common/constants/uploads.ts, beside `mediaUrl`, which already owns "where a picture's URL comes
from". Something like:

    export const PLACEHOLDER_IMAGE_PATH = '/placeholder.webp';

It is a same-origin static file under public/, so next/image optimises it with no `remotePatterns`
entry — next.config.ts:94-95 only gates fetching from elsewhere.

4.1.2 src/common/components/collection/CardPlate.tsx:78-83. Today the `!image` branch returns
`<span className="card__frame" />` — an empty frame. Render the placeholder inside that frame
instead, as a `next/image` with `fill`, the existing `CARD_IMAGE_SIZES` string and the existing
`card__photo` class, so a placeholder card and a photographed card are identical to the layout.

The placeholder is DECORATIVE — it describes no record — so it takes `alt=""`. Do not invent alt
text for it and do not reuse a dictionary string. The component's existing contract that
`image.alt` is never empty (its comment at :86-91, backed by `toLocaleImage` in
common/schemas/image.ts) is about REAL photographs and is unchanged.

This covers the projects, design and media grids, which are the three consumers of CardPlate.

4.1.3 src/common/components/collection/DetailPlates.tsx:88-89. Today `if (plates.length === 0)
return null` and a record with no photographs opens straight at its title. See the open decision in
section 5 before changing this — it is the one item in 4.1 whose answer is not obvious, because the
file's own header at lines 34-41 argues explicitly against three empty boxes at the top of every
project page.

4.1.4 src/modules/studio/components/StudioScreen.tsx:113-121. `.band__art` renders
`{bandImage && <Image .../>}` and is empty otherwise. Render the placeholder when `bandImage` is
null, with the existing `BAND_SIZES` and `band__photo` class. The `.band__cap` caption and the
`::after` scrim sit over either state and are untouched.

4.1.5 src/modules/studio/components/StudioScreen.tsx:164-187, the founders' `.person__plate`. This
slot currently falls back to `portrait()` — a generated SVG — not to an empty box. See the open
decision in section 5.

Note that the TEAM portraits at StudioScreen.tsx:244-250 are a different case and AGENTS.md records
why: `studio.team` is twenty-two NAMES with no image field anywhere in the schema, so a placeholder
there would be permanent rather than a "not uploaded yet". Leave the team portraits on `portrait()`.

4.1.6 src/modules/contact/components/ContactScreen.tsx:86-95 (the editorial band) and :186-195 (the
site-plan slot, `.cmap`). Both render `{x && <Image .../>}` and leave an empty frame otherwise.
Render the placeholder in both, with the `sizes` strings and the `band__photo` / `cmap__photo`
classes already there. The `.cmap__note` coordinates overlay is untouched.

4.1.7 src/modules/media/components/MediaDetail.tsx:125-130, the related-project thumbnail in
`.relate__f`. Same treatment. `.relate__f` is a fixed 8.5rem-wide box (panel.css:703, 6rem below
860px) and route.css:538-539 already gives it `position: relative` and the photo `object-fit: cover`.

4.1.8 Do NOT change GalleryBand (src/common/components/collection/GalleryBand.tsx:71). A gallery with
zero photographs is an absent SECTION, not an empty slot — rendering a band of placeholders would put
a heading and a fake picture on every detail page on the site. Leave `if (images.length === 0) return
null` exactly as it is.

4.1.9 Do NOT change ColumnShell (src/common/components/layout/ColumnShell.tsx:97-133). The five index
columns already fall back to a generated `draw()` SVG rather than to an empty frame, and AGENTS.md at
line 2691 records that as a deliberate exception ("these five are chrome rather than records"). They
have a picture in every state. Section 4.2 changes when that picture is VISIBLE, not what it is.

4.1.10 src/common/components/collection/__tests__/plates.test.tsx. Two assertions invert with this
change and must be updated rather than deleted:

  - :44-57, "renders the frame and NOTHING inside it when there is no photograph" — it asserts
    `frame?.querySelector('img')` is null. With 4.1.2 the frame now holds exactly one `<img>` whose
    `alt` is the empty string, and still no `<svg>` (the generated drawings do not come back).
  - the DetailPlates empty case, whichever way section 5's decision falls.

Rewrite the file's header too. It currently opens "A RECORD WITH NO PHOTOGRAPH SHOWS NO PHOTOGRAPH —
and nothing else either", which stops being true. Keep the record of what it replaced
(`drawing-identity.test.ts`) and why; replace the claim.

4.1.11 This partially reverses a decision AGENTS.md defends at length in two places (line 85 onward
and line 1885 onward). Be precise about what is and is not reversed, in the code comments and in
AGENTS.md: the generated per-record DRAWINGS do not come back — `drawingSet`, `kindFor` and the seed
arithmetic stay uncalled for records, and common/lib/art/ keeps its two remaining callers. What comes
back is a fallback PICTURE for an empty slot, and it is one shipped bitmap rather than art derived
from the record.

4.2 THE FRONT PAGE COLUMNS ON SMALL SCREENS

The bug, precisely: src/common/styles/route.css:339-342 is a prompt-12 block that reads

    @media (hover: none), (max-width: 900px) {
      .col__art { opacity: 0.62; }
      .col__caption { opacity: 1; transform: translate3d(-50%, 0, 0); }
    }

That pins the artwork ON at rest on every phone, tablet and narrow laptop window, which is the
background image the request wants gone, and it is also what makes the columns feel unhoverable —
there is nothing left for an interaction to reveal.

4.2.1 Delete the `.col__art { opacity: 0.62 }` rule from that block, together with the comment block
above it at route.css:322-338 that explains it (rewrite the comment to record the reversal; do not
leave a header describing a rule that is gone).

With it gone, shell.css:145-146 governs again at every width: `.col__art` rests at `opacity: 0` and
rises to 0.62 only under `.col.is-hover` or `.col.is-focus`.

4.2.2 Do NOT add a touch handler. This already works on touch and the session must verify it rather
than assume it: src/common/lib/motion/shell.ts:539-540 binds `pointerover` and `pointerout` on the
`#cols` wrapper unconditionally, and :575-576 binds `focusin` / `focusout`. A touch device fires
`pointerover` on tap, so `hoverIn` (shell.ts:206-212) runs and adds `is-hover`. There is no
`(hover: hover)` guard on the binding. If the manual check in section 7 shows the reveal never
appears on a real touch device, say so and stop rather than inventing a tap-to-reveal state machine —
that is the open decision in section 5.

4.2.3 The `.col__caption { opacity: 1 ... }` half of the same block, and the separate
`@media (max-width: 860px) { .col__caption { display: block } }` at route.css:346-348: see the open
decision in section 5. Note that `display: block` and `opacity` are independent here —
shell.css:320 sets `display: none` below 860px and shell.css:211 rests the caption at `opacity: 0`
with shell.css:217-218 revealing it on hover — so keeping the `display: block` override while
dropping the `opacity: 1` override restores the caption to the hover reveal rather than pinning it on.

4.2.4 shell.css is a verbatim port and is not edited. Everything above is a route.css change.

4.3 THE STUDIO STEP RAIL ON PHONES AND TABLETS

The "steps" are the numbered index rail rendered at
src/modules/studio/components/StudioScreen.tsx:87-96 — eight `.jump__b` anchors, each with a
`.jump__n` numeral, inside `.route__rail > .jump`.

Why it behaves as fixed, which is the thing to fix rather than to paper over:

  - shell.css:26-33 makes `.stage` `position: fixed; inset: 0` with
    `grid-template-rows: var(--head-h) 1fr var(--foot-h)`. The whole site is a fixed viewport shell.
  - route.css:52-58 makes `.route__main` the scroller (`overflow-y: auto; overscroll-behavior:
    contain`), and route.css:34-42 gives `.route__rail` its own.
  - route.css:63-77 stacks the rail above the content below 900px, but the rail is still a grid row
    of a non-scrolling `.route`. So the eight steps hold the top of the viewport permanently and only
    the content underneath moves.

4.3.1 In route.css's existing `@media (max-width: 900px)` block (the one starting at :63), move the
scroller from `.route__main` up to `.route`: give `.route` `overflow-y: auto` and
`overscroll-behavior: contain`, and set `.route__main { overflow: visible }`. `.route__rail` already
gets `overflow: visible` at :67-70. The result is one scroll region for the whole route below 900px,
and the rail becomes an ordinary block that scrolls out of view with the page — which is what the
request asks for.

4.3.2 State the cross-route consequence in the code comment and in AGENTS.md, because it is real:
`.route` is the shared two-pane layout, so this changes scrolling below 900px on /projects, /design,
/media and /contact as well as /studio, not only on the studio page. Verify all five (section 7).

4.3.3 Nothing in JavaScript is bound to `.route__main` as a scroll host — there is no scrollspy on
the studio rail (StudioScreen.tsx:15-17 records that the anchors are plain `href="#s-..."` links and
the legacy JS scrollspy was dropped), and `useSmoothScroll` in
src/common/components/layout/SiteMotion.tsx:144-151 has no consumers anywhere in src/. Confirm both
with a grep before relying on it; if either turns out to have a consumer, stop and say so.

4.4 PERSIAN CARDS AND ROW TABLES ALIGN LEFT

Two ported rules use the physical `left` where the rest of the file uses the logical `start`, and
i18n.css never mirrored either. This is the whole of the reported bug and the sweep that found it is
complete — `grep -n "text-align" src/common/styles/*.css` returns eight hits and every other one is
already handled:

  - src/common/styles/panel.css:144 — `.card { text-align: left; }`. Every card on /fa/projects,
    /fa/design and /fa/media left-aligns its title, year, meta and note inside a right-to-left
    column.
  - src/common/styles/panel.css:437 — `.row { text-align: left; }`. Same for the row tables;
    panel.css:427 documents `.rows` as "rows — media, design, awards", and the visible case is the
    awards table on /fa/studio (StudioScreen.tsx:224-236).
  - panel.css:318 (`.spec__v`) and :453 (`.row__k`) are `text-align: right` and ARE already mirrored,
    at i18n.css:115-116. Leave both alone.
  - panel.css:539 (`.jump__b`) and :698 (`.relate`) already use `text-align: start`. That is the
    project's own answer to this problem and the reason the fix below is `start` rather than an
    `[dir="rtl"]` override.
  - chrome.css:42 is `text-align: center` and is direction-neutral.

4.4.1 Add to route.css, in a commented block of its own:

    .card { text-align: start; }
    .row  { text-align: start; }

Equal specificity to the panel.css rules, and route.css is imported after panel.css
(src/app/[locale]/layout.tsx:43-48), so these win on order. No !important, no `[dir="rtl"]` selector,
and no edit to panel.css or i18n.css. Say all of that in the comment.

4.4.2 A second, narrower instance of the same complaint, on the media card:
src/modules/media/components/MediaCard.tsx:51 wraps `entry.outlet` in `<Lat>`, and i18n.css:92-96
gives `.lat` `direction: ltr; unicode-bidi: isolate`. MediaCard's own header at :18-20 says the
outlet "is Latin in some records and Persian in others" — so a Persian outlet on a Persian card is
force-rendered left-to-right. The same wrapping is at MediaDetail.tsx:74, :84 and :93.

The fix that works: a `dir="auto"` attribute alone is NOT enough while the element still carries
`.lat`, because the author rule `html.is-fa .lat { direction: ltr }` beats the UA rule that `dir`
maps to. So the element must lose the `.lat` class in this mode. Give Lat
(src/common/components/layout/Lat.tsx) an `auto` prop that renders `<span dir="auto">` with no
`.lat` class — `dir="auto"` gets `unicode-bidi: plaintext` from the UA stylesheet, which isolates the
run exactly as `.lat` did, so the line-boundary scramble the component exists to prevent is still
prevented. Use it for the outlet at MediaCard.tsx:51 and MediaDetail.tsx:74, :84 and :93 only.

Leave every other `<Lat>` call on the ported LTR rule: ContactScreen.tsx:123 (phone), :134 and :139
(emails), :160 (social handles) and :198 (coordinates) are always Latin, and that is what the ported
rule is for. Update Lat's header to explain both modes and why the class must go with the attribute.

4.4.3 The dashboard is not part of this. Its document is dir="ltr" by decision
(src/app/(dashboard)/layout.tsx:69) and its Persian table cells already carry dir="rtl" lang="fa"
individually. Do not change it.

5. DECISIONS

Assumptions made when this prompt was written. If one is wrong, stop and say so before building:

  a. public/placeholder.webp is the intended file and its content is final. It is 1080x675 (8:5),
     not the 16:9 the request described. If a true 16:9 file is meant to replace it, every frame on
     the site is still 4:3 and `object-fit: cover` still crops it — the ratio of the source does not
     change any of the work above, only how much of it is visible.
  b. "any where that user didn't have upload image" means the public site's record and page slots
     (4.1.2 and 4.1.4 through 4.1.7). It does not mean the dashboard's upload widgets, which show
     their own empty state, and it does not mean the five front-page columns, which already have
     generated art (4.1.9).
  c. "put back the card hoverable" means restoring the desktop behaviour — artwork hidden at rest,
     revealed by the existing pointerover/focusin handlers — at every width, not adding a new
     tap-to-reveal interaction. See open decision (ii).
  d. "the steps of the page" on /studio means the numbered `.jump` rail, not the timeline at
     StudioScreen.tsx:212-218 and not the stats.

Open decisions — do not resolve these silently. Record whichever you choose in AGENTS.md:

  i.   DetailPlates with no photographs (4.1.3). Options: render nothing, as today; render ONE
       placeholder plate at `data-count={1}`; or render three. Recommended: ONE. It gives the detail
       page a picture at its head instead of opening at a title, and it avoids the exact failure the
       file's header at :34-41 names — "three empty boxes at the top of every one of 76 project
       pages" — arriving again as three identical placeholders. Three copies of the same bitmap in a
       2fr/1fr grid reads as a broken page, not a finished one.

  ii.  Whether a touch device actually reveals the column artwork after 4.2.1 (4.2.2). Verify on a
       real touch device or in a device-emulated browser. If `pointerover` does fire on tap and the
       reveal is simply too brief to see before navigation, the options are to accept it, or to make
       the first tap reveal and the second navigate. Recommended: ACCEPT IT for now and report what
       you observed. The second option changes what a tap on the front page means, which is a
       navigation-semantics decision this prompt has no mandate to make.

  iii. The caption's two overrides (4.2.3). Recommended: drop the `opacity: 1` half along with the
       artwork rule, and KEEP `@media (max-width: 860px) { .col__caption { display: block } }`. That
       returns the caption to the same hover-revealed state it has on a wide screen instead of
       pinning it on, and it leaves it reachable below 860px where shell.css:320 would otherwise
       hide it outright. Choosing to drop the `display: block` override too is defensible — say so
       if you do.

  iv.  The founders' portraits (4.1.5). Options: keep `portrait()`, or swap to the placeholder.
       Recommended: SWAP TO THE PLACEHOLDER. A founder has a real image field in the schema and a
       real upload control in the dashboard, so an empty one means "not uploaded yet" and the
       placeholder says that honestly; a generated portrait says the studio chose a drawing. The
       team's twenty-two names have no image field at all and keep `portrait()` either way (4.1.5).

  v.   Whether `.card { text-align: start }` should instead be scoped `[dir="rtl"] .card
       { text-align: right }`. Recommended: `start`, unscoped. It is what panel.css:539 and :698
       already do, it is what both stylesheet headers instruct ("Direction-sensitive rules use
       logical properties ... because RTL is a first-class mode, not a variant"), and it is a no-op
       in English.

This change alters no user-visible copy — no dictionary string, no record text. If that turns out to
be wrong for anything you touch, then per AGENTS.md's content-fidelity policy record each copy
decision in AGENTS.md rather than silently changing text.

6. ARCHITECTURE NON-NEGOTIABLES

  - shell.css, panel.css and i18n.css are verbatim ports. Do not edit them, do not add !important,
    do not move a rule into an inline <style>. Every CSS change here goes in route.css, which is
    imported after panel.css and before i18n.css.
  - No colour literal outside src/app/globals.css. Add a semantic token if one is genuinely missing;
    do not inline a hex.
  - Reuse what exists: CardPlate, DetailPlates, GalleryBand, Lat, the ds/ primitives. Extend them
    rather than forking. A second placeholder component is a bug — CardPlate already owns "the
    picture on a card" for all three grids.
  - Only transform, opacity and clip-path are ever animated. Nothing animates top, left, width,
    height or letter-spacing.
  - Direction-sensitive CSS uses logical properties — margin-inline, padding-inline, start/end —
    never left/right where direction matters. That rule is the subject of section 4.4; do not
    violate it while fixing it.
  - next/image everywhere, with a `sizes` string derived from the real layout rather than guessed.
    Every frame this prompt touches already has one — reuse it, and if you add one, show the
    arithmetic in a comment the way CardPlate.tsx:53-66 and GalleryBand.tsx:31-42 do.
  - Server Components by default. Nothing in this prompt needs 'use client'; if you think something
    does, stop and say why.
  - Never add 'use client' under src/common/lib/art/ (AGENTS.md line 100).
  - No `any`. No ignoreBuildErrors, no ignoreDuringBuilds, no --no-verify.
  - Fonts stay on next/font; do not add CDN font CSS.

7. VERIFICATION

npm run typecheck && npm run lint && npm run build && npm run test

All four pass, or the change is not done. `plates.test.tsx` will fail until 4.1.10 is done — that is
the test doing its job, not a reason to skip it.

Then run the dev server and check all of the following, in BOTH locales:

  - /en/projects and /fa/projects, /en/design, /en/media — a card with no photograph shows the
    placeholder, a card with one shows the photograph, and the two measure identically in the grid.
    There are 76 projects, 9 design works and 14 media entries and only a couple of real photographs,
    so most cards are the empty case.
  - A project, design and media detail page for a record with no photographs — whichever way open
    decision (i) fell.
  - /en/studio and /en/contact — the editorial bands, the site-plan slot beside the contact address,
    and the founders' plates.
  - /fa/projects and /fa/media at any width: card title, year, meta and note align RIGHT. /fa/studio:
    the awards table's columns align right, and `.row__k` still aligns to the opposite edge as
    i18n.css:116 intends.
  - /fa/media: a card whose outlet is Persian reads right-to-left; a card whose outlet is Latin (the
    seed data keeps "ArchDaily") still reads left-to-right and does not scramble at a line break.
  - / (the index) at 375px, 768px, 1024px and 1440px, in both locales: the five columns show NO
    artwork at rest, and show it on hover/tap/keyboard focus. Check the RTL column order at /fa is
    still reversed above 860px and stacked below it (i18n.css:104 and :128-130).
  - /studio at 375px and 768px: the numbered rail scrolls away with the page. Then /projects,
    /design, /media and /contact at the same widths — one scroller, no double scrollbar, no
    horizontal overflow, and the filter drawer on /projects still opens and closes.
  - No horizontal overflow anywhere, at any of those widths, in either locale.

Report anything you could not verify, and why. Open decision (ii) in particular needs a real
observation, not an inference.

8. THEN

  1. Update AGENTS.md: what changed, every decision from section 5 recorded with the reasoning,
     the partial reversal of prompt 14's empty-state rule stated as plainly as prompt 14 stated it
     (including what did NOT come back — the per-record generated drawings), the reversal of prompt
     12's always-on column artwork, and the cross-route scrolling consequence from 4.3.2. Correct the
     two AGENTS.md passages that will no longer be true: the bullet at line 85 onward and the section
     at line 1885 onward.
  2. Switch to Sonnet at medium effort and commit the work following the git-commit-flow skill — one
     logical change per commit, type(scope) subjects, why-first bodies. The four changes in section 4
     are four logical changes. Never commit directly to main. Include public/placeholder.webp in the
     commit that starts using it.

Work on a new branch: prompt-15-placeholders-touch-and-rtl. Create and switch to it before making any
changes.
````

---

> Send this prompt to a fresh session. `public/placeholder.webp` must still be present in the working
> tree when it runs — it is untracked today, and the prompt tells the session to `git add` it.
