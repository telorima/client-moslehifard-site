# Dynamic filters, fact rows for everything else, no hidden contact fields

**Prompt 24**

Makes the filter axes of projects, design works and media (today a fixed list: type, status, scale, year) editable rows in the dashboard. Rebuilds the three item editors in this order: slug, filters, title, blurb, description, fact rows. Moves location, area, client and the other fixed fields into fact rows, and moves every existing project description, which today holds only credit lines, into fact rows. The public facts table then shows the filter rows first and the fact rows after them. Also removes the "Not shown on /contact" section from the dashboard's contact editor.

---

## Prompt 24 — Dynamic filter axes and fact rows

- **Model:** Opus 5 · high
- **Branch:** `prompt-24-dynamic-filters-fact-rows`
- [ ] Sent

This covers a new axes table with an editor, a `filters` JSON column on three tables, a migration with a backfill, a one-off script that moves descriptions into fact rows, the three editors, the three facts tables, the rails, the importer, and the contact editor.

````text
0. BRANCH

Work on a new branch: prompt-24-dynamic-filters-fact-rows. Create and switch to it before making any changes. Branch it from prompt-23-about-team-contact, which is the checked-out branch and is not merged into main. The chain prompt-16 … prompt-23 is unmerged, and each prompt branches from the one before it.

The working tree has uncommitted local deploy tweaks in compose.yaml, package.json and package-lock.json (a published port, and the proxy network commented out), plus an untracked .env. They are not yours. Do not stage, commit, revert or "fix" them.

1. READ FIRST

Read these AGENTS.md sections before writing any code. AGENTS.md is about 390 KB, so do not read it whole: run grep -n '^#\{1,3\} ' AGENTS.md and then sed -n each section you need.
- "Architecture", "Verification", "Bans" (near the end of the file).
- "Editable taxonomies (prompt 9)", around line 1599. It covers taxonomy_terms, the three-way rail degradation, the 409-with-count delete, the two-tag purge, and the kindFor coupling.
- "Fact labels and fact rows (prompt 21)", around line 4681. It covers fact_labels, the credits column, creditsColumn / toLocaleCredits / resolveCredits, CreditRowsField, pairCredits and move-credits.
- "The team, and the contact page without pictures (prompt 23)", around line 5054. It explains how the contact editor dropped fields while keeping their columns.
- "Detail order and the viewer's sidebar (prompt 19)". ProjectFacts is rendered twice, once on the detail page and once in the lightbox sidebar.

Then read the matching guides in .claude/skills/nextjs-app-architecture/references/ (start from its index) for Server Actions, schemas, forms and the data layer. Next here is 16.3 with Cache Components on, so read node_modules/next/dist/docs/ for any API you are unsure of.

Then read these files:
- src/common/services/schema.ts: projects :84 (types :97, status :98, scale :99, year :100, area :102, description_* :110, location_* :112, client_* :114, credits :161), design_works :172, media :219.
- src/common/schemas/taxonomy.ts: taxonomySubjectValues / taxonomyAxisValues at :31-32, SUBJECT_AXES, AXIS_TERM_GROUP, AXIS_LABEL. These constants are what this prompt makes dynamic.
- src/common/services/taxonomy-service.ts, src/common/utils/taxonomy.ts (optionsForAxis), src/modules/dashboard/lib/taxonomy-guard.ts, src/modules/dashboard/actions/taxonomy-actions.ts, src/modules/dashboard/components/TaxonomyEditor.tsx (460 lines).
- src/common/services/project-service.ts: getProjectFilters :126, which is hardcoded to types/statuses/scales/years. Also design-work-service.ts getDesignWorkFilters :67 and media-service.ts getMediaFilters :78.
- src/modules/projects/lib/filters.ts: FILTER_KEYS = ['type','status','scale','year'] at :23, and matchesFilters at :62. Also src/modules/projects/components/ProjectFilterRail.tsx, src/common/utils/facets.ts (parseFacet :27, facetHref :40), src/app/[locale]/(site)/design/page.tsx :45 and src/app/[locale]/(site)/media/page.tsx :44.
- src/modules/projects/components/ProjectFacts.tsx, src/modules/design/components/DesignFacts.tsx and src/modules/media/components/MediaFacts.tsx. These are the public facts tables.
- src/modules/dashboard/components/ProjectForm.tsx (Record section :176-228, Content :230, Facts :253), DesignWorkForm.tsx and MediaForm.tsx. Also src/modules/dashboard/schemas/{project,design-work,media}-form.ts and their *_LOCALE_FIELDS lists (project-form.ts:396, design-work-form.ts:284, media-form.ts:272).
- src/modules/dashboard/components/CreditRowsField.tsx and src/modules/dashboard/schemas/credit-form.ts. Also src/common/schemas/credit.ts.
- src/modules/dashboard/components/ProjectListScreen.tsx, ProjectListFilters.tsx and src/modules/dashboard/lib/project-list.ts. These are the dashboard list's own type/status/year columns and filters.
- src/common/services/project-repository.ts:74, which orders by desc(projects.year), then sortOrder.
- src/common/lib/art/draw.ts:943 (kindFor(seed, types)), which is reached from src/common/components/collection/CardPlate.tsx and DetailPlates.tsx.
- scripts/move-credits.ts, scripts/bulk-import/credits.ts (pairCredits :70), scripts/bulk-import/kinds/projects.ts (the fixed fields at :130-198) and scripts/bulk-import/README.md.
- src/modules/dashboard/components/ContactForm.tsx :150-196 and src/modules/dashboard/schemas/contact-form.ts (:114-150 form schema, :152 CONTACT_FORM_FIELDS, :206-245 submission side, :272 CONTACT_LOCALE_FIELDS).
- src/modules/dashboard/i18n/fa.ts. Every tr() literal has a Persian entry here, and a coverage test enforces it.

2. GOAL

When this is done, these things are true:

(a) The filter axes of each subject are rows in the database, not constants. On /dashboard/projects, /dashboard/design and /dashboard/media the owner can add an axis, rename its English/Persian label, reorder, hide, mark it required or not, and delete it, all in the same panel where they already edit an axis's terms.

(b) Every project, design and media editor reads top to bottom as: Slug, then one input per filter axis in axis order, then Title, Blurb, Description, then fact rows, then photographs. Every other descriptive field (location, area, client, scope, materials, team, outlet, author, and the free-text "Other facts") is gone from the forms and lives as fact rows.

(c) The public facts table on a detail page, and the same table in the lightbox sidebar, shows the filter rows first in axis order, then the fact rows in the record's order. It shows nothing else.

(d) The 32 existing projects have an empty description. Their credit lines, plus their location, area and client, are fact rows.

(e) The dashboard contact editor has no "Not shown on /contact" section.

Everything goes through the existing layers: app → modules → common, the zod write schemas, the Server Actions with requireSession, RecordForm, and the design-system form fields. Colours come from semantic tokens and nothing is styled inline. The public pages look exactly as they did except for the facts table order and the rails, which are now axis-driven.

3. SCOPE

In scope:
- A new filter_axes table and its migration.
- A filters JSON column on projects, design_works and media, plus the backfill.
- Seeded fact labels, plus moving the fixed fields into credits.
- A one-off script that moves project descriptions into credits.
- The taxonomy editor, extended to manage axes.
- The three item forms and their schemas, actions and guards.
- The three public facts components.
- The three public rails and their URL-state helpers.
- The dashboard project/design/media list screens, where they show or filter by the retired fields.
- kindFor's input.
- The bulk importer's projects kind.
- The contact editor.
- New Persian dashboard strings.
- Tests for all of the above.
- The AGENTS.md record.

Out of scope:
- The about page, the team area, index cards, the lightbox's layout, the studio editor, the messages inbox, fonts, themes, and the public contact page.
- Dropping the retired columns. They stay in this prompt; see decision D3.
- Any redesign of the rails' look. The rails keep their current markup and CSS and only become data-driven.
- Refactoring TaxonomyEditor or CreditRowsField beyond what this needs.

Do not refactor any of these in this pass. If one blocks the work, stop and say so.

4. SPECIFICS

4.1 The axes table.
Add filter_axes to src/common/services/schema.ts with these columns: id, subject ('project'|'design'|'media'), key, label_en, label_fa (both NOT NULL), kind ('single'|'multi'|'year'), required (boolean), sort_order, visible, and the shared timestamps. Add UNIQUE (subject, key).

The key is the URL query parameter and the key inside a record's filters object. It matches ^[a-z][a-z0-9-]*$ and is IMMUTABLE after creation, for the same reason a taxonomy term's value is immutable. Leave it out of the update submission schema, so that strictObject refuses it.

Kinds:
- multi: several terms per record, like a project's types today. It renders as FormCheckboxGroup, and the rail matches with includes.
- single: one term, like status or scale. It renders as FormSelect.
- year: a 4-digit year, not term-backed, with options derived from the records newest first, as getProjectFilters does now at :153. Keep the importer's YEAR_MIN/YEAR_MAX bounds.

Seed in the migration with INSERT OR IGNORE, labels verbatim from src/common/i18n/messages/{en,fa}.json:
- project: type (multi, Type / نوع), status (single, Status / وضعیت), scale (single, Scale / مقیاس), year (year, Year / سال).
- design: category (single, Category, with the Persian taken from filter.category in fa.json), status (single, Status / وضعیت), year (year, Year / سال).
- media: type (single, with the English and Persian taken from filter.kind), year (year, Year / سال).

Set required = true on every seeded axis, because all of them are required today. The seeded keys equal today's URL parameters, including design's category and media's type (DESIGN_FACET / MEDIA_FACET), so every existing filtered link keeps working.

taxonomy_terms.axis stops being a z.enum. taxonomyAxisValues, SUBJECT_AXES, AXIS_TERM_GROUP and AXIS_LABEL in taxonomy.ts are replaced by reads of filter_axes. The write-time check (checkTaxonomy) validates two things: that a term's axis names an existing axis of that subject whose kind is single or multi, and that every record value names a term on its axis. Keep the rule that hidden terms and hidden axes still validate.

Keep the catalog fallback for labels (term → catalog → raw) for the seeded axes, and make the fallback work for any axis key.

4.2 Record values.
Add a filters TEXT column to projects, design_works and media holding one JSON object: { [axisKey]: string[] }. A single or year axis holds at most one entry, and a year is stored as its string.

The read MUST tolerate NULL, junk JSON, a missing key and a non-array value, and it must do so per key (see "Bans": never add a column or a JSON key without tolerating its absence). Pin that tolerance per table, by name, in a test beside common/schemas/__tests__/credit.test.ts.

The migration backfills every existing row from the old columns:
- project: type ← json(types), status ← [status], scale ← [scale], year ← [year].
- design: category, status, year.
- media: type, year.

Use SQLite's JSON functions so the backfill runs wherever the migrator runs. Compose runs migrations on deploy.

4.3 The fixed fields become fact rows.
In the same migration:
- INSERT OR IGNORE these fact labels, with labels verbatim from the spec.* catalog: Location / موقعیت, Area / مساحت, Client / کارفرما, Scope / شرح خدمات, Materials / مصالح, Outlet / منبع, Author / نویسنده.
- Also insert the credit labels the project descriptions use, which the prompt-21 dry run found: Presentation Architect / معمار ارائه, Design Team / تیم طراحی, Construction Developer / ساخت, Supervision / نظارت, Mechanical Consultant / تاسیسات مکانیکی, Structure / سازه. Lead Architect / معمار ارشد already exists (migration 0005).
- Then PREPEND credits rows to every record, in this order. Projects: Location (location_en/location_fa), Area, Client. Design works: Client, Scope, Materials, Design Team. Media: Outlet, Author. Any existing credits keep their order after these rows.
- Area has one column. valueEn is the area as stored. valueFa is the same string with Persian digits (0-9 → ۰-۹, the transform faDigits in src/common/i18n/digits.ts applies). Without that, "5000 M²" would lose its Persian digits, which the facts table shows today through num().
- Design's team is a list per locale. Join each side with the list() separator the translator uses for that locale.
- Skip a row whose values are empty on BOTH sides. One empty side is allowed; see D1.

The dev database has 0 design works and 0 media, so their part of the backfill is exercised by tests, not by data.

4.4 Project descriptions become fact rows.
Every one of the 32 projects in the dev kavan.db has descriptions that are ONLY a credit paragraph: "Label: value" segments joined by " · ", in both languages, with no prose and no line break (checked when this prompt was written). Replace scripts/move-credits.ts with scripts/move-facts.ts (npm run db:move-facts; remove the db:move-credits script entry). Reuse pairCredits and matchKey from scripts/bulk-import/credits.ts rather than writing a second matcher. For each project:
- Split each side's LAST paragraph into segments and pair them by label.
- APPEND the resulting rows after the existing credits.
- Set description_en and description_fa to ''.
- Unlike move-credits, a segment present in one language only still becomes a row, with the other side ''. The data really is one-sided: Persian has ساخت ×16 against Construction Developer ×14, and نظارت ×18 against Supervision ×14. adib-apartment even has "Construction Developer: Mansoureh Moslehi" in English and "ساخت: حمیدرضا آرین" in Persian. Pair them by label as they are. Do not reconcile them, and list each such project in the report.
- The English "Statue" (one project) is a sheet typo for Structure, next to Persian سازه. Map exactly that one string to the Structure label, with a comment.
- A description that is not entirely credit segments (real prose) is left untouched and reported.

It is a DRY RUN by default and writes only with --apply. After an --apply run it prints how to purge the cache: save one project in the dashboard, or restart. It is idempotent, because a moved project's description is empty.

Run it on the dev database. First run cp kavan.db kavan.db.bak-before-prompt-24, then npm run db:migrate, then the dry run, then --apply. data/kavan.db and production belong to the owner. Write the exact commands for them into AGENTS.md.

4.5 Validation of fact rows (D1).
Relax the fact-row rule from "a label and BOTH values" to "a label and AT LEAST ONE value". This applies in src/modules/dashboard/schemas/credit-form.ts, in the submission schemas' credits rows, and in the importer.

resolveCredits already drops a row whose value is empty in the page's locale, so a one-sided row simply shows in one language. In CreditRowsField, mark a one-sided row with a short hint such as "Shown in English only" or "Shown in Persian only", with Persian for both in fa.ts. The owner can then find and fill these rows without the form refusing to save.

4.6 The item editors.
Rebuild the Record and Content sections of ProjectForm, DesignWorkForm and MediaForm in this order:
- Slug.
- A "Filters" section with one control per VISIBLE axis of the subject, in sort_order. The control depends on the kind: multi → FormCheckboxGroup, single → FormSelect, year → numeric FormInput. Also render a HIDDEN axis if the record already carries a value on it, marked "(hidden)", following CreditRowsField's rule for hidden labels, so that opening and saving a record never rewrites it. Required axes are required. Options come from withCurrentValues/axisOptions as they do now.
- Title, Blurb, Description. Projects and design works already have these three. Media has no description column: keep its Excerpt and Context as its prose fields after Blurb (see D4). Also keep media's "Related project" select, placed after the filters.
- Facts (CreditRowsField, unchanged apart from 4.5).
- Photographs.

Remove from the forms, form schemas, submission schemas and toXColumns mappers:
- projects: location, area, client, and types/status/scale/year as top-level keys.
- design: client, scope, materials, team, factsEn/factsFa ("Other facts"), and category/status/year.
- media: outlet, author, factsEn/factsFa, and type/year.

The form value becomes filters: Record<string, string[]>. The server action runs checkTaxonomy against the subject's axes: an unknown axis key is a 422 on filters, a missing required axis is a 422 naming that axis, and an unknown term is a 422. The retired columns are no longer written; see D3.

4.7 The axis editor.
Extend TaxonomyEditor. Do not add a second editor, and do not add a settings page: the panel stays on each subject's list page, as prompt 9 decided. It lists the axes, and the terms nest under each single/multi axis as now. Per axis it offers:
- create: key, English and Persian labels, kind, required.
- edit labels and required. Key and kind are immutable after creation, because changing either would reinterpret stored values.
- visible toggle.
- drag reorder, through SortableList, the way terms reorder.
- delete. Refuse the delete with a 409 and { count } when any record of the subject carries a value on the axis. DeleteRecordDialog's resolveRefusal then points at the visible toggle, exactly as term deletes do.

Axis actions live in taxonomy-actions.ts or a sibling file under modules/dashboard/actions. Each one has requireSession, a strictObject schema, and purges BOTH the taxonomy tag and the subject's collection tag through taxonomySubjectTag(), reading the subject from the returned row. This is prompt 9's two-tag rule. A new axis defaults to required = false, so the existing records stay saveable.

4.8 The public facts tables.
ProjectFacts, DesignFacts and MediaFacts render:
- one SpecRow per VISIBLE axis in sort_order, with the axis label in the page locale and the value's term label (multi values joined with list(), years through num());
- then credits, as now.
Remove every fixed row and the free-text facts loop. The component comment at the top of each file must say this.

The detail reads (getProject, getDesignWork, getMediaEntry) must hand the component the resolved axis rows. Resolve them in the cached service next to resolveCredits, not in the component, and give that read the taxonomy tag as well (tags are not lifted from nested reads; this is the getPublicTerms lesson).

4.9 The public rails and URL state.
getProjectFilters, getDesignWorkFilters and getMediaFilters each return one group per visible axis, { key, label, options }. They keep optionsForAxis's three-way rule for term axes and the newest-first derivation for year axes.

projects/lib/filters.ts's FILTER_KEYS constant and the axis-specific matchesFilters become axis-driven: multi → includes, single/year → equality, one selected value per axis, and URL order = axis sort order. Because design and media need the same helpers and cross-module imports are banned, move these helpers into src/common/utils/ next to facets.ts. Do not copy them.

ProjectFilterRail, and design's and media's rails, render the groups they are given with the existing markup and CSS. A hidden axis's parameter still filters for someone who holds the URL. This is the same rule prompt 9 applied to terms: never a 404.

4.10 Other readers of the retired columns.
Move every reader to filters or credits. At the time of writing, rg found these:
- project-repository.ts:74, which orders by year. Order by the year axis value, then sortOrder, in the service.
- CardPlate.tsx and DetailPlates.tsx, which pass types into kindFor. Pass filters.type ?? [].
- The dashboard's ProjectListScreen / project-list.ts / ProjectListFilters, DesignWorkListScreen and MediaListScreen, which show and filter by type/status/year columns. Make those columns axis-driven.
- MediaDetail.tsx and src/app/[locale]/(site)/media/page.tsx, which read a project's .types.
- src/modules/dashboard/api/import-api.ts.

Re-run rg -n '\.(types|status|scale|year|category|area|location|client|scope|materials|outlet|author)\b' src scripts after your change. Any hit that still reads a retired column is a bug, unless it is the retired column's own schema line.

4.11 The importer.
Change scripts/bulk-import/kinds/projects.ts:
- The sheet's type/status/scale/year go into filters under those axis keys. Resolve them against the LIVE axes and terms. Fetch the axes after sign-in beside the taxonomy, through a new session-first GET /api/filter-axes that follows /api/fact-labels.
- location, client and area become credits rows under the Location/Client/Area labels, placed before the sheet's credit rows.
- describe() keeps only prose, and gives '' when there is none.
- An unknown axis key or term still stops that folder with a report.
Update scripts/bulk-import/README.md and scripts/bulk-import/__tests__/credits.test.ts.

4.12 The contact editor.
In src/modules/dashboard/components/ContactForm.tsx, delete the whole "Not shown on /contact" section (:150-196): the postcode, press, lat and lng inputs and the CONTACT_LOCALE_FIELDS loop (district, city, country, hours, careers).

Also remove those keys from contactFormSchema, CONTACT_FORM_FIELDS, toContactFormValues, the submission schema and toContactColumns. Do this the way prompt 23 removed cover and gallery: a save then leaves those stored columns exactly as they are, and they can come back without a migration. Say so in the schema file's header.

Delete CONTACT_LOCALE_FIELDS if nothing else uses it. Delete the now-unused tr() literals and their fa.ts entries ('Not shown on /contact' at fa.ts:297, and the ones below it) only if the fa-coverage test does not require them. Nothing on the public site reads these fields: ContactScreen stopped in prompt 23. Check scripts/seed-contact.ts still typechecks.

5. DECISIONS

Assumptions made when this prompt was written. If one is wrong, stop and say so before building.
- "Filter types" means the AXES (type, status, scale, year), and the owner edits them on each subject's own list page, where the term editor already is.
- "Description should be added as fact labels" means the existing project descriptions, which are only credit lines in every one of the 32 rows. The Description field itself stays on the form for real prose.
- Year stays a filter and a facts-table row for all three subjects.
- The dev database is the one to migrate and move. Production is the owner's to migrate. The migration runs on deploy through the compose migrator, and db:move-facts needs a manual run.

Decisions taken here, to be recorded in AGENTS.md:
- D1. A fact row needs a label and at least one value. This reverses prompt 21's "both values" rule for fact rows only, not for titles or other translated fields. The reason: the source data is one-sided (see 4.4), and the strict rule would make those projects unsaveable until someone invented a translation.
- D2. An axis key and kind are immutable. An axis in use cannot be deleted, only hidden (409 + count).
- D3. The retired columns (projects.types/status/scale/year/area/location_*/client_*; design_works.category/status/year/client_*/scope_*/materials_*/team_*/facts_*; media.type/year/outlet_*/author_*/facts_*) are NOT dropped in this prompt. They stop being read and written. Where the column is NOT NULL, give it a default in schema.ts (''/'[]'/0) so inserts succeed. drizzle-kit will generate the SQLite table rebuild; read the generated SQL before applying it and confirm the rebuild copies every row. Mark each column "retired in prompt 24, dropped in a later prompt" in schema.ts. A rollback is then a code revert, not a data restore.

Open decisions. Do not resolve these silently. Record whichever you choose in AGENTS.md.
- D4. Media prose. Recommended: keep Excerpt and Context as media's content fields after Blurb, because they are prose, not facts. The alternative is to fold Context into a new description column. Choose the recommendation unless you find that Context is rendered as a fact.
- D5. Design's and media's rails gain groups (status and year on design, year on media), because every axis is a rail group. Recommended: accept this. It is consistent with projects, and the presence rule hides groups nothing uses (the dev database has no design or media rows). The alternative is a per-axis "on the rail" flag, which is more UI for no current need.

6. ARCHITECTURE NON-NEGOTIABLES

- Layering app → modules → common, enforced by eslint.config.mjs. No cross-module imports. Modules are consumed only through their index.ts barrel. Shared helpers are promoted to common/, never copied sideways.
- Every write goes through a Server Action: requireSession first, then a zod strictObject submission schema, then the guard, then the service, then updateTag for every affected tag. Actions answer the ActionResult shapes RecordForm already binds (401/404/409/422).
- Forms go through RecordForm and the existing form-tier fields (FormInput, FormSelect, FormCheckboxGroup, CreditRowsField, SortableList). No hand-rolled submit handler.
- Public reads are 'use cache' + cacheLife('max') + cacheTag, and every composing read spells out all its tags. Dashboard reads are uncached.
- No any. No ignoreBuildErrors / ignoreDuringBuilds / --no-verify. No blanket eslint-disable. No .skip on a broken test. No new dependency.
- No colour, radius, duration or z-index literal in a component. Use semantic tokens from src/app/globals.css.
- RTL: logical properties (inline/start/end). Persian inputs use dir="rtl" lang="fa". Every new tr() literal gets a Persian entry in src/modules/dashboard/i18n/fa.ts. Persian strings quoted above are copied verbatim.
- A column or JSON key added to a table that already has rows must tolerate its absence on read, and that tolerance is pinned per table in a test.
- Reuse what exists; extend a primitive rather than forking it. Every link resolves to a real page.

7. VERIFICATION

npm run typecheck && npm run lint && npm run build && npm run test

All four pass, or the change is not done.

New tests:
- filters column tolerance per table.
- axis actions: 401, 422 on key format, a duplicate key, key/kind refused on update, 409 with count, the two-tag purge.
- checkTaxonomy with dynamic axes: an unknown axis, a missing required axis, an unknown term, a hidden axis still valid.
- the migration's backfill SQL run against an in-memory libSQL database with one row of each subject.
- move-facts pairing: one-sided rows, Statue → Structure, a prose description left alone.
- the facts components: axis rows first in axis order, then credits, with no fixed rows.
- the axis-driven filter helpers.
- the contact form schema without the removed keys.

Then, against the migrated and moved dev database, start the dev server and check in a browser at 1440 and 390 px, in /en and /fa:
- /en/projects/eyvan-residence and /fa/projects/eyvan-residence. The facts table reads Type, Status, Scale, Year, then Location, Area, Client, then Lead Architect, Design Team and Presentation Architect. The Persian page shows نوع، وضعیت، مقیاس، سال first, then موقعیت، مساحت with Persian digits, then کارفرما, then the credit rows. The description block is gone because it is empty. The lightbox sidebar at 1440 shows the same table.
- /dashboard/projects: add an axis "Region / منطقه" (single, not required), add two terms, give eyvan-residence one of them and save. The public rail then shows a Region group, the facts table shows the Region row after Year, and ?region=<value> filters. Hide the axis: the group and the row disappear, and the record still saves. Try to delete it: the delete is refused with the count. Clear the value, then delete it.
- /dashboard/projects/eyvan-residence reads Slug → Filters → Title/Blurb/Description → Facts → Photographs. There is no Location/Area/Client input.
- A project with a one-sided fact row (adib-apartment) shows the "Shown in … only" hint and saves.
- /dashboard/contact has no "Not shown on /contact" section, and saving it leaves the postcode/press/lat/lng/district/city/country/hours/careers columns unchanged. Compare the row before and after.
- Existing links /en/projects?type=Residential&status=Completed and /en/design?category=<a value> still filter.

Report anything you could not verify, and why.

8. THEN

1. Update AGENTS.md with a "Dynamic filter axes and fact rows (prompt 24)" section, in the house style of the prompt 21 and 23 sections. Cover the files, the filter_axes table, the filters column, the migration and its backfill, move-facts and the owner's exact commands for data/kavan.db and production, D1-D5 as resolved, the retired columns, the contact fields that are no longer edited, and what was verified and what was not. Mark the superseded statements REVERSED IN PROMPT 24 where they appear: prompt 9's "subject and axis are z.enums", prompt 9's "year is NOT a term" (still true, but year is now an axis of kind year), and prompt 21's "a row needs both values" and "Other facts stay". Add filter_axes to the table list under "The eight tables".
2. Switch to Sonnet at medium effort and commit the work following the git-flow skill: one logical change per commit, type(scope) subjects, why-first bodies. Suggested split: the axes table + migration + backfill; axis actions and editor; the item forms; the public facts and rails; move-facts; the importer; the contact editor; the AGENTS.md record. The branch is already prompt-24-dynamic-filters-fact-rows from step 0: commit onto it, and do not let git-flow create or rename a branch. Never commit to main. Do not commit compose.yaml, package.json, package-lock.json, .env or any kavan.db* file.

Work on a new branch: prompt-24-dynamic-filters-fact-rows. Create and switch to it before making any changes.
````

---

> Before sending: prompt 23 (branch `prompt-23-about-team-contact`) must be the checked-out branch, and nothing from this prompt may have been started by hand.
