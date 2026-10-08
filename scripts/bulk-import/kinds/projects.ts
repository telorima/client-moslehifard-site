// scripts/bulk-import/kinds/projects.ts
/**
 * A project folder -> the body of `POST /api/projects`.
 *
 * The body is exactly what the dashboard's project form submits
 * (`projectSubmissionSchema` in `src/modules/dashboard/schemas/project-form.ts`), so the
 * server applies the same validation it applies to a hand-entered project.
 *
 *  - Title, blurb: taken from each language's half of the sheet.
 *  - FILTERS (prompt 24): type / status / scale go under the LIVE axes of those keys
 *    (`GET /api/filter-axes`), resolved against the live taxonomy (see `../taxonomy.ts`); the
 *    year goes under the `year` axis. Year: the English "Date"; failing that the Persian
 *    "تاریخ", converted from the solar calendar when it is one (1404 -> 2025). A value for an
 *    axis the site no longer has, an unknown term, and a REQUIRED axis the sheet cannot fill
 *    all stop the folder with a report.
 *  - LOCATION, AREA, CLIENT (prompt 24): fact rows under the Location / Area / Client labels,
 *    placed BEFORE the sheet's credit rows — the columns they used to fill are retired. Area is
 *    normalised to the archive's own spelling, `258.90 m²`, and its Persian side is the same
 *    string in Persian digits. A missing label stops the folder.
 *  - Description: the sheet's description field and any prose on it — prose only, `''` when
 *    there is none. Credits are never text.
 *  - Credits (Lead Architect, Design Team, …): FACT ROWS since prompt 21, matched against
 *    the dashboard's fact labels by `../credits.ts`. An unknown label stops the folder; a
 *    one-sided one becomes a row in its one language since prompt 24 (D1), with a note.
 *    `--no-credits` ignores the sheet's credit lines (Location, Area and Client still go in).
 *  - Images: طراحی, then پلان, then سایت. The first becomes the cover and the rest the
 *    gallery — the project page shows the cover first and then the gallery, so the cover is
 *    not repeated in it. Every image needs alt text in both languages; it is written from the
 *    project's title and the folder the image came from.
 */
import type { GalleryFolder } from '../folder';
import type { SpecSheet } from '../spec';
import { describeAxis, resolveTerm, resolveTerms } from '../taxonomy';
import { labelByEnglish, pairCredits, type CreditRow } from '../credits';
import { slugify, toLatinDigits, toPersianDigits } from '../text';
import type { ImportKind, RecordPlan } from './kind';

/** Mirrors `PROJECT_SLUG_PATTERN`, `PROJECT_YEAR_MIN` and `PROJECT_YEAR_MAX`. */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const YEAR_MIN = 1900;
const YEAR_MAX = 2200;

const GALLERY_FOLDERS: readonly GalleryFolder[] = [
  { names: ['طراحی', 'design', 'renders', 'render'], labelEn: 'design', labelFa: 'طراحی' },
  { names: ['پلان', 'plan', 'plans'], labelEn: 'plan', labelFa: 'پلان' },
  { names: ['سایت', 'site', 'site plan'], labelEn: 'site', labelFa: 'سایت' },
];

/**
 * The last four-digit number on the line, so "2019–2023" reads as 2023. A solar-calendar
 * year (13xx/14xx) is shifted by 621, which lands on the Gregorian year it mostly overlaps.
 */
function parseYear(text: string | undefined): number | null {
  if (!text) return null;
  const years = (toLatinDigits(text).match(/\d{4}/g) ?? []).map(Number);
  const year = years.at(-1);
  if (year === undefined) return null;
  if (year >= 1300 && year < 1500) return year + 621;
  return year;
}

/** `258.90 m2` / `۲۵۸٫۹۰ مترمربع` -> `258.90 m²`. Anything else is kept as written. */
function parseArea(text: string | undefined): string {
  if (!text) return '';
  const latin = toLatinDigits(text);
  const number = latin.match(/\d[\d,]*(?:\.\d+)?/)?.[0];
  const squareMetres = /m\s*2|m²|sq\.?\s*m|square\s*met|متر|^[\d.,\s]+$/i.test(latin);
  return number && squareMetres ? `${number} m²` : text.trim();
}

/**
 * The description field, then any prose on the sheet — prose only, and `''` when there is
 * none. Credits and the fixed fields are fact rows, never text.
 */
function describe(sheet: SpecSheet['en']): string {
  const parts = [sheet.fields.description ?? '', ...sheet.prose];
  return parts.filter(part => part.trim() !== '').join('\n\n');
}

export const projectsKind: ImportKind = {
  name: 'projects',
  taxonomySubject: 'project',
  specFolderNames: ['مشخصات', 'specs', 'spec', 'info'],
  galleryFolders: GALLERY_FOLDERS,

  plan({ sheet, images, terms, axes, factLabels, options }): RecordPlan {
    const { en, fa } = sheet;
    const errors: string[] = [];
    const notes: string[] = [];

    const titleEn = en.fields.title ?? en.title;
    const titleFa = fa.fields.title ?? fa.title;
    if (!titleEn) errors.push('No English title (the first English line without a colon).');
    if (!titleFa) errors.push('No Persian title (the first Persian line without a colon).');

    const slug = en.fields.slug ?? fa.fields.slug ?? slugify(titleEn);
    if (!SLUG_PATTERN.test(slug)) {
      errors.push(`Cannot make a URL slug from "${titleEn}". Add a line "Slug: some-name".`);
    }

    /* Filters (prompt 24): the sheet's four fields, under the LIVE axes of those keys. */
    const liveAxis = (key: string) => axes.find(item => item.key === key);
    /** An axis the form would demand a value on — visible and required. */
    const demanded = (key: string) => {
      const found = liveAxis(key);
      return found !== undefined && found.visible && found.required;
    };

    const axis = (
      name: 'type' | 'status' | 'scale',
      raws: (string | undefined)[],
      fallback?: string,
    ) => {
      const given = raws.filter((raw): raw is string => !!raw);
      if (!liveAxis(name)) {
        // The owner deleted the axis: a value for it has nowhere to go.
        if (given.length > 0) {
          errors.push(`The sheet has a ${name}, but the site has no "${name}" filter any more.`);
        }
        return [];
      }
      if (given.length === 0) {
        if (!fallback && !demanded(name)) return [];
        if (fallback) {
          const value = resolveTerm(terms, name, fallback);
          if (value) {
            notes.push(`${name}: not on the sheet, used --default-${name} "${value}".`);
            return [value];
          }
          errors.push(
            `--default-${name} "${fallback}" is not a ${name}. Known: ${describeAxis(terms, name)}.`,
          );
          return [];
        }
        errors.push(`No ${name} on the sheet (and no --default-${name}).`);
        return [];
      }
      const values = new Set<string>();
      const unknown: string[] = [];
      for (const raw of given) {
        const resolved = resolveTerms(terms, name, raw);
        resolved.values.forEach(value => values.add(value));
        unknown.push(...resolved.unknown);
      }
      // One language resolving is enough — "Residential" and "مسکونی" name the same term.
      if (values.size === 0) {
        errors.push(`Unknown ${name} "${given.join(' / ')}". Known: ${describeAxis(terms, name)}.`);
      } else if (unknown.length > 0) {
        notes.push(`${name}: ignored "${unknown.join('", "')}" — no such term.`);
      }
      return [...values];
    };

    const types = axis('type', [en.fields.type, fa.fields.type], options.defaults.type);
    const [status = ''] = axis(
      'status',
      [en.fields.status, fa.fields.status],
      options.defaults.status,
    );
    const [scale = ''] = axis('scale', [en.fields.scale, fa.fields.scale], options.defaults.scale);

    /* Year */
    const year = parseYear(en.fields.year) ?? parseYear(fa.fields.year);
    if (year === null) {
      if (demanded('year')) errors.push('No year: expected "Date: 2025" or "تاریخ: 1404".');
    } else if (!liveAxis('year')) {
      errors.push('The sheet has a year, but the site has no "year" filter any more.');
    } else if (year < YEAR_MIN || year > YEAR_MAX) {
      errors.push(`Year ${year} is outside ${YEAR_MIN}–${YEAR_MAX}.`);
    } else if (!parseYear(en.fields.year)) {
      notes.push(`year: ${fa.fields.year} (solar) -> ${year}.`);
    }

    // A required axis the sheet has no line for at all — one the owner added ("Region").
    for (const item of axes) {
      if (
        item.visible &&
        item.required &&
        !['type', 'status', 'scale', 'year'].includes(item.key)
      ) {
        errors.push(`"${item.labelEn}" is required on the site, and the sheet has no line for it.`);
      }
    }

    const filters: Record<string, string[]> = {};
    if (types.length > 0) filters.type = types;
    if (status) filters.status = [status];
    if (scale) filters.scale = [scale];
    if (year !== null && liveAxis('year')) filters.year = [String(year)];

    /* Location, area, client -> fact rows BEFORE the sheet's credits (prompt 24). */
    const area = parseArea(en.fields.area ?? fa.fields.area);
    const fixed: CreditRow[] = [];
    for (const [name, valueEn, valueFa] of [
      ['Location', en.fields.location ?? '', fa.fields.location ?? ''],
      ['Area', area, toPersianDigits(area)],
      ['Client', en.fields.client ?? '', fa.fields.client ?? ''],
    ] as const) {
      if (valueEn.trim() === '' && valueFa.trim() === '') continue;
      const label = labelByEnglish(factLabels, name);
      if (!label) {
        errors.push(
          `No "${name}" fact label on the site. Add it under Fact labels, then run again.`,
        );
        continue;
      }
      fixed.push({ labelId: label.id, valueEn, valueFa });
    }

    /* Credits -> fact rows (prompt 21). An unknown label stops this folder. */
    const credits = options.includeCredits
      ? pairCredits(en.credits, fa.credits, factLabels)
      : { rows: [], errors: [], oneSided: [] };
    errors.push(...credits.errors);
    for (const row of credits.oneSided) {
      notes.push(
        `fact row in ${row.side === 'en' ? 'English' : 'Persian'} only: ${row.labelEn} / ${row.labelFa}` +
          ' — imported; the other language shows no row until it is filled in.',
      );
    }
    for (const row of [...fixed, ...credits.rows]) {
      const label = factLabels.find(item => item.id === row.labelId);
      notes.push(
        `fact row: ${label?.labelEn ?? `#${row.labelId}`}: ${row.valueEn} / ${row.valueFa}`,
      );
    }
    if (!options.includeCredits && en.credits.length + fa.credits.length > 0) {
      notes.push("credits: --no-credits, so the sheet's credit lines are not imported.");
    }

    if (images.length === 0)
      notes.push('No images: the site will draw its generated artwork instead.');

    if (errors.length > 0) throw new Error(errors.map(e => `  - ${e}`).join('\n'));

    const alt = (image: (typeof images)[number]) => ({
      altEn: `${titleEn} — ${image.folder.labelEn} ${image.index}`,
      altFa: `${titleFa} — ${image.folder.labelFa} ${toPersianDigits(image.index)}`,
    });

    return {
      slug,
      sortKey: year ?? 0,
      notes,
      payload(uploaded) {
        const byRel = new Map(uploaded.map(ref => [ref.image.rel, ref.path]));
        const placed = images.map(image => ({
          path: byRel.get(image.rel) ?? `<upload ${image.rel}>`,
          ...alt(image),
        }));
        const [cover, ...gallery] = placed;

        return {
          slug,
          filters,
          titleEn,
          titleFa,
          blurbEn: en.fields.blurb ?? '',
          blurbFa: fa.fields.blurb ?? '',
          descriptionEn: describe(en),
          descriptionFa: describe(fa),
          coverImage: cover?.path ?? '',
          coverAltEn: cover?.altEn ?? '',
          coverAltFa: cover?.altFa ?? '',
          gallery,
          credits: [...fixed, ...credits.rows],
        };
      },
    };
  },

  async existingSlugs(client) {
    return new Set((await client.listProjects()).map(project => project.slug));
  },

  create(client, payload) {
    return client.createProject(payload);
  },
};
