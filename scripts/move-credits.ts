// scripts/move-credits.ts — `npm run db:move-credits [-- --apply]`
//
// ONE-OFF (prompt 21). Moves the credits that the bulk importer used to append to a
// project's description into the project's fact rows (`projects.credits`).
//
// Before prompt 21 the importer wrote a sheet's credit lines as the LAST paragraph of
// `description_en` / `description_fa`: `Label: value` segments joined by " · "
// (`describe()` in `bulk-import/kinds/projects.ts`, before this change):
//
//   …the rest of the description…
//
//   Lead Architect: Mansoureh Moslehi · Design Team: …
//
// For each project this splits that last paragraph on each side into segments, matches
// every label exactly as the importer now does (`bulk-import/credits.ts` — English against
// a fact label's English text, Persian against its Persian text) and moves the paragraph
// into fact rows ONLY IF EVERY SEGMENT MATCHES, ON BOTH SIDES. Anything else — a paragraph
// that is ordinary prose, a label the dashboard does not have yet, a line in one language
// only, a project that already has fact rows — is reported and left exactly as it is. Add
// the missing labels under /dashboard/fact-labels and run it again; it is idempotent,
// because a moved project no longer ends in a credit paragraph and already has rows.
//
// DRY RUN BY DEFAULT: it prints each project's before and after and writes nothing.
// `--apply` writes. Take a copy of the database first:
//
//   cp kavan.db kavan.db.bak
//   npm run db:move-credits                 # read the report
//   npm run db:move-credits -- --apply      # then write
//
// It talks to the database directly (like `db:seed-contact`), so a RUNNING server keeps
// serving its cached project pages until they are purged; the end of an --apply run says
// how. It runs under `tsx --conditions=react-server` for the reason `seed-taxonomy.ts`
// gives, against TURSO_DATABASE_URL — set that variable to point it at a copy.
import { parseArgs } from 'node:util';
import * as projectRepo from '../src/common/services/project-repository';
import * as factLabelRepo from '../src/common/services/fact-label-repository';
import { CACHE_TAGS, projectTag } from '../src/common/services/cache-tags';
import { pairCredits, type CreditLine, type CreditRow } from './bulk-import/credits';

/** How `describe()` joined the parts of a description, and the credits inside the last one. */
const PARAGRAPH = '\n\n';
const SEGMENT = ' · ';

/**
 * The last paragraph as `Label: value` segments, or `null` when it is not one — any
 * segment without a label, or with an empty value. The colon rule is `spec.ts`'s: the first
 * colon, no further in than 40 characters, because a label is short.
 */
function creditSegments(paragraph: string): CreditLine[] | null {
  const segments = paragraph.split(SEGMENT);
  const lines: CreditLine[] = [];
  for (const segment of segments) {
    const colon = segment.search(/[:：]/);
    if (colon <= 0 || colon > 40) return null;
    const label = segment.slice(0, colon).trim();
    const value = segment.slice(colon + 1).trim();
    if (label === '' || value === '') return null;
    lines.push({ label, value });
  }
  return lines.length > 0 ? lines : null;
}

/** The description split into its body and its last paragraph. */
function splitLast(description: string): { body: string; last: string } {
  const paragraphs = description.split(PARAGRAPH);
  const last = paragraphs.pop() ?? '';
  return { body: paragraphs.join(PARAGRAPH), last: last.trim() };
}

type Outcome =
  | {
      kind: 'move';
      descriptionEn: string;
      descriptionFa: string;
      rows: CreditRow[];
      lastEn: string;
      lastFa: string;
    }
  | { kind: 'skip'; reasons: string[] }
  | { kind: 'none' };

async function main(): Promise<number> {
  const { values } = parseArgs({ options: { apply: { type: 'boolean', default: false } } });
  const apply = values.apply;

  const [projects, labels] = await Promise.all([projectRepo.list(), factLabelRepo.list()]);
  const byId = new Map(labels.map(label => [label.id, label]));

  console.log(
    `${apply ? 'APPLY' : 'DRY RUN'} — ${projects.length} projects, ${labels.length} fact labels ` +
      `(${labels.map(label => `${label.labelEn} / ${label.labelFa}`).join(', ') || 'none'})\n`,
  );

  const moved: { id: number; slug: string }[] = [];
  const skipped: { slug: string; reasons: string[] }[] = [];

  for (const project of projects) {
    const en = splitLast(project.descriptionEn);
    const fa = splitLast(project.descriptionFa);
    const segmentsEn = creditSegments(en.last);
    const segmentsFa = creditSegments(fa.last);

    let outcome: Outcome;
    if (!segmentsEn && !segmentsFa) {
      outcome = { kind: 'none' };
    } else if (project.credits.length > 0) {
      outcome = { kind: 'skip', reasons: ['already has fact rows; not touched'] };
    } else if (!segmentsEn || !segmentsFa) {
      outcome = {
        kind: 'skip',
        reasons: [
          `only the ${segmentsEn ? 'English' : 'Persian'} description ends in a credit paragraph`,
        ],
      };
    } else {
      const paired = pairCredits(segmentsEn, segmentsFa, labels);
      outcome =
        paired.errors.length > 0
          ? { kind: 'skip', reasons: paired.errors }
          : {
              kind: 'move',
              descriptionEn: en.body,
              descriptionFa: fa.body,
              rows: paired.rows,
              lastEn: en.last,
              lastFa: fa.last,
            };
    }

    if (outcome.kind === 'none') continue;

    if (outcome.kind === 'skip') {
      skipped.push({ slug: project.slug, reasons: outcome.reasons });
      console.log(`✗ ${project.slug}`);
      for (const reason of outcome.reasons) console.log(`    ${reason}`);
      // The pairing's sentences speak to the importer ("…to the sheet"). Here the text is
      // already in the database, so the fix is in the dashboard.
      console.log(
        '    fix: add the missing label under /dashboard/fact-labels and run again, or edit this' +
          ' project by hand (its description and its Facts rows).',
      );
      continue;
    }

    console.log(`✓ ${project.slug}`);
    console.log(`    before (en, last paragraph): ${outcome.lastEn}`);
    console.log(`    before (fa, last paragraph): ${outcome.lastFa}`);
    for (const row of outcome.rows) {
      const label = byId.get(row.labelId);
      console.log(
        `    after  fact row: ${label?.labelEn} = ${row.valueEn}  |  ${label?.labelFa} = ${row.valueFa}`,
      );
    }
    const tail = (text: string) =>
      text.trim() === '' ? '(empty)' : `…${text.slice(-60).replace(/\n/g, ' ')}`;
    console.log(`    after  description (en): ${tail(outcome.descriptionEn)}`);
    console.log(`    after  description (fa): ${tail(outcome.descriptionFa)}`);

    if (apply) {
      await projectRepo.update(project.id, {
        descriptionEn: outcome.descriptionEn,
        descriptionFa: outcome.descriptionFa,
        credits: outcome.rows,
      });
    }
    moved.push({ id: project.id, slug: project.slug });
  }

  console.log('\n──────── Summary ────────');
  console.log(`${apply ? 'Moved' : 'Would move'}: ${moved.length}`);
  console.log(`Left untouched: ${skipped.length}`);

  if (apply && moved.length > 0) {
    console.log(
      [
        '',
        'A running server still serves the OLD pages from its cache. The tags to purge are:',
        `  ${CACHE_TAGS.projects}`,
        ...moved.map(({ slug }) => `  ${projectTag(slug)}`),
        'This script purges nothing (it is not inside the server). Either restart the server,',
        'or open any one project in /dashboard/projects and save it: a save purges',
        `"${CACHE_TAGS.projects}", which every project page is tagged with.`,
      ].join('\n'),
    );
  } else if (!apply && moved.length > 0) {
    console.log('\nNothing was written. Run again with --apply to move them.');
  }
  return 0;
}

main()
  .then(code => {
    // The libSQL client holds an open handle; without this the process hangs.
    process.exit(code);
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
