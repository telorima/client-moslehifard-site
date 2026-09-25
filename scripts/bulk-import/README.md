# Bulk importer

Creates one project on the site for each project folder, with all of that project's images.

```bash
# 1. Preview: parse every folder and write the request bodies. Nothing is uploaded or created.
npm run import:projects -- /path/to/aa --dry-run --base-url https://your-site

# 2. Import.
BULK_IMPORT_PASSWORD='…' npm run import:projects -- /path/to/aa --base-url https://your-site
```

`--base-url` sets which site the importer writes to. It can also come from
`$BULK_IMPORT_BASE_URL`, and defaults to `http://localhost:3000`. The password is the
dashboard's admin password. It is read from `--password`, then `$BULK_IMPORT_PASSWORD`, then
`$ADMIN_PASSWORD` (the npm script loads `.env.local`, so a local import needs no flag).

The target site must be running a build that includes the import endpoints
(`/api/session`, `/api/taxonomy`, `/api/filter-axes`, `/api/fact-labels`, `/api/projects`). A 404 at sign-in means that site has not
been redeployed yet.

## Folder layout

```
aa/
  لیلی مسکونی/
    مشخصات/مشخصات.docx      required: the spec sheet, English + Persian
    طراحی/*.webp             optional: renders (the first one becomes the cover)
    پلان/*.webp              optional: plans
    سایت/*.webp              optional: site
  <next project>/
    …
```

- Images are ordered طراحی → پلان → سایت, and by file name inside each folder
  (`plan-2` before `plan-10`). The first image becomes the cover and the rest become the
  gallery.
- Accepted image types: webp, jpg, png, avif and gif, up to 8 MB each.
- A missing image folder is fine. A missing `مشخصات` folder fails that project.

## The spec sheet

One line per field, in `Label: value` form. A line with no colon is the title for its
language. The English and Persian halves can come in either order, and a two-column table
works too.

| Field               | English labels                  | Persian labels                  | Notes                                                                                                      |
| ------------------- | ------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Title               | line with no colon, or `Title:` | line with no colon, or `عنوان:` | **Required in both languages**                                                                             |
| Type                | `Type:`                         | `نوع:`                          | The `type` filter. Matched against the dashboard's taxonomy. Several values allowed: `Residential, Office` |
| Status              | `Status:`                       | `وضعیت:`                        | The `status` filter. `در حال ساخت` → Under Construction, `ساخته شده` → Completed, …                        |
| Scale               | `Scale:`                        | `اندازه:`                       | The `scale` filter. Small / Medium / Large                                                                 |
| Year                | `Date:`                         | `تاریخ:`                        | The `year` filter. The English year is used first. A solar year is converted (1404 → 2025)                 |
| Area                | `Gross Floor Area:`             | `زیربنا:`                       | An **Area** fact row. Normalised to `258.90 m²`; the Persian side gets Persian digits                      |
| Location / Client   | `Location:` / `Client:`         | `محل اجرا:` / `کارفرما:`        | **Location** / **Client** fact rows, before the credits. One language is enough                            |
| Blurb / Description | `Blurb:` / `Description:`       | `خلاصه:` / `توضیحات:`           | Optional                                                                                                   |
| Slug                | `Slug:`                         |                                 | Optional. Defaults to the English title (`Leyli Residence` → `leyli-residence`)                            |
| _anything else_     | `Lead Architect:`, …            | `معمار ارشد:`, …                | Credits. Each becomes a fact row on the project page — see "Fact labels" below (`--no-credits`: none)      |

## Filters

Type, status, scale and year go into the project's **filters**, under the filter axes of the
same keys that the site has now (`/dashboard/projects` → Filters; read from `/api/filter-axes`).
Which of them are required is the site's setting, not the importer's:

- a filter that is **required** (and shown) on the site must have a line on the sheet, or a
  `--default-<name>` — otherwise the folder is not imported;
- a filter the owner **deleted** on the site stops a folder whose sheet still has a value for it;
- a required filter the owner **added** (say "Region") has no line on a sheet, so every folder
  stops until it is made optional or hidden.

## Fact labels

A credit line — `Lead Architect: Mansoureh Moslehi` in English, `معمار ارشد: منصوره مصلحی` in
Persian — becomes one row of the facts table on the project page, after the filter rows
(Type, Status, Scale, Year) and after the Location, Area and Client rows. It is not added to
the description, which holds only the sheet's prose.

The label is matched against the dashboard's **Fact labels** list (`/dashboard/fact-labels`):
the English line against a label's English text, the Persian line against its Persian text.
Case, spacing, Arabic/Persian letter variants and a trailing colon do not matter. The two
lines are paired through the label they both match, and the rows keep the English sheet's
order.

A folder is **not imported**, and the run reports why, when a credit line names a label that
is not in the list — add it under Fact labels (both languages) and re-run. The importer never
creates a label itself. The Location, Area and Client labels, and the credit labels the
existing projects use (Presentation Architect, Design Team, Construction Developer,
Supervision, Mechanical Consultant, Structure), exist after migration 0008.

A line in **one language only** is imported as a row in that language — the site shows it on
that language's page and not the other — and the run notes it so the sheet can be completed.
`--no-credits` ignores the sheet's credit lines; Location, Area and Client still become rows.

Projects imported before this change carry their credits as their whole description.
`npm run db:move-facts` moves them into fact rows; see the header of `scripts/move-facts.ts`.

Each image's alt text is built from the title and the image's folder, for example
`Leyli Residence — plan 2` / `ساختمان مسکونی لیلی — پلان ۲`.

If a sheet uses wording the importer doesn't recognise, the run reports it and lists the
accepted values. You can fix the sheet, pass `--default-status Completed` (the same works
for type and scale), or add the wording to `SYNONYMS` in `taxonomy.ts`.

## What a run does

1. **Plan.** Every folder is parsed and checked before anything is uploaded. Each request
   body is written to `aa/.bulk-import/<slug>.json` so you can review it.
2. **Import.** Projects go oldest year first. The site puts each new project at the top of
   the list, so the newest project ends up first. For each project the importer uploads its
   images (3 in parallel, set with `--concurrency`) and then creates the project.

Re-running is safe:

- A project whose slug is already on the site is skipped.
- Uploaded images are recorded in `aa/.bulk-import/state.json`, so a run that stopped
  halfway does not upload them again. If you replace an image on disk, it is uploaded again.

Other options: `--only "<folder name>"` (can be repeated) and `--stop-on-error`. Run with
`--help` to see them all.

## Adding design works or media

The shared parts (the folder scan, the .docx reader, uploads, resume and the report) do not
depend on the record type. To add another type:

1. On the server, add `POST /api/<kind>` next to `apiCreateProject` in
   `src/modules/dashboard/api/import-api.ts`, reusing that type's submission schema.
2. Add `kinds/<kind>.ts` implementing `ImportKind` (`kinds/projects.ts` is the example),
   and register it in `kinds/index.ts`.
3. Add an npm script with `--kind <kind>`.
