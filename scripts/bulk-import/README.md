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
(`/api/session`, `/api/taxonomy`, `/api/fact-labels`, `/api/projects`). A 404 at sign-in means that site has not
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

| Field               | English labels                  | Persian labels                  | Notes                                                                                                 |
| ------------------- | ------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Title               | line with no colon, or `Title:` | line with no colon, or `عنوان:` | **Required in both languages**                                                                        |
| Type                | `Type:`                         | `نوع:`                          | Required. Matched against the dashboard's taxonomy. Several values allowed: `Residential, Office`     |
| Status              | `Status:`                       | `وضعیت:`                        | Required. `در حال ساخت` → Under Construction, `ساخته شده` → Completed, …                              |
| Scale               | `Scale:`                        | `اندازه:`                       | Required. Small / Medium / Large                                                                      |
| Year                | `Date:`                         | `تاریخ:`                        | Required. The English year is used first. A solar year is converted (1404 → 2025)                     |
| Area                | `Gross Floor Area:`             | `زیربنا:`                       | Normalised to `258.90 m²`                                                                             |
| Location / Client   | `Location:` / `Client:`         | `محل اجرا:` / `کارفرما:`        |                                                                                                       |
| Blurb / Description | `Blurb:` / `Description:`       | `خلاصه:` / `توضیحات:`           | Optional                                                                                              |
| Slug                | `Slug:`                         |                                 | Optional. Defaults to the English title (`Leyli Residence` → `leyli-residence`)                       |
| _anything else_     | `Lead Architect:`, …            | `معمار ارشد:`, …                | Credits. Each becomes a fact row on the project page — see "Fact labels" below (`--no-credits`: none) |

## Fact labels

A credit line — `Lead Architect: Mansoureh Moslehi` in English, `معمار ارشد: منصوره مصلحی` in
Persian — becomes one row of the facts table on the project page, under Type, Status,
Scale and the other fixed rows. It is no longer added to the description.

The label is matched against the dashboard's **Fact labels** list (`/dashboard/fact-labels`):
the English line against a label's English text, the Persian line against its Persian text.
Case, spacing, Arabic/Persian letter variants and a trailing colon do not matter. The two
lines are paired through the label they both match, and the rows keep the English sheet's
order.

A folder is **not imported**, and the run reports why, when a credit line:

- names a label that is not in the list — add it under Fact labels (both languages), or
- appears in one language only — add the missing line to the sheet.

Re-run once it is fixed. The importer never creates a label itself. Only
`Lead Architect / معمار ارشد` exists after the migration; the rest (Photographer, Structure,
Design Team, …) are added in the dashboard. `--no-credits` imports no fact rows at all.

Projects imported before this change carry their credits as the last paragraph of the
description. `npm run db:move-credits` moves them into fact rows; see the header of
`scripts/move-credits.ts`.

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
