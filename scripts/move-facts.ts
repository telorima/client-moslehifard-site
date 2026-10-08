// scripts/move-facts.ts — `npm run db:move-facts [-- --apply]`
//
// ONE-OFF (prompt 24). Moves every imported project's DESCRIPTION — which, for all 32 in the
// dev database, is nothing but its credit paragraph ("Lead Architect: … · Design Team: …", in
// both languages) — into the project's fact rows, and empties the description. It replaces
// `move-credits` (prompt 21), which moved a paragraph only when every segment matched on BOTH
// sides; prompt 24 allows a fact row in one language (AGENTS.md, D1), so a one-sided segment
// becomes a row here and is reported. The rules, the "Statue" typo and what is left alone are
// in `move-facts-plan.ts`, which is pure and tested.
//
// Migration 0008 must have run first: it seeds the labels the descriptions use (Presentation
// Architect, Design Team, Construction Developer, Supervision, Mechanical Consultant,
// Structure) and puts Location / Area / Client first in every project's rows; this APPENDS.
//
// DRY RUN BY DEFAULT: it prints each project's before and after and writes nothing.
// `--apply` writes. Take a copy of the database first:
//
//   cp kavan.db kavan.db.bak-before-prompt-24
//   npm run db:migrate
//   npm run db:move-facts                  # read the report
//   npm run db:move-facts -- --apply       # then write
//
// Idempotent: a moved project's description is empty, so a second run moves nothing.
//
// It talks to the database directly (like `db:seed-contact`), so a RUNNING server keeps
// serving its cached project pages until they are purged; the end of an --apply run says
// how. It runs under `tsx --conditions=react-server` for the reason `seed-taxonomy.ts` gives,
// against TURSO_DATABASE_URL — set that variable to point it at a copy.
import { parseArgs } from 'node:util';
import * as projectRepo from '../src/common/services/project-repository';
import * as factLabelRepo from '../src/common/services/fact-label-repository';
import { CACHE_TAGS, projectTag } from '../src/common/services/cache-tags';
import { planMoveFacts } from './move-facts-plan';

async function main(): Promise<number> {
  const { values } = parseArgs({ options: { apply: { type: 'boolean', default: false } } });
  const apply = values.apply;

  const [projects, labels] = await Promise.all([projectRepo.list(), factLabelRepo.list()]);
  const byId = new Map(labels.map(label => [label.id, label]));

  console.log(
    `${apply ? 'APPLY' : 'DRY RUN'} — ${projects.length} projects, ${labels.length} fact labels\n`,
  );

  const moved: string[] = [];
  const skipped: { slug: string; reasons: string[] }[] = [];
  const oneSided: { slug: string; rows: string[] }[] = [];

  for (const project of projects) {
    const plan = planMoveFacts(project, labels);
    if (plan.kind === 'none') continue;

    if (plan.kind === 'skip') {
      skipped.push({ slug: project.slug, reasons: plan.reasons });
      console.log(`✗ ${project.slug} — left untouched`);
      for (const reason of plan.reasons) console.log(`    ${reason}`);
      console.log(
        '    fix: add the missing label under /dashboard/fact-labels and run again, or edit this' +
          ' project by hand (its description and its Facts rows).',
      );
      continue;
    }

    console.log(`✓ ${project.slug}`);
    console.log(`    before (en): ${plan.lastEn}`);
    console.log(`    before (fa): ${plan.lastFa}`);
    for (const row of plan.rows) {
      const label = byId.get(row.labelId);
      console.log(
        `    after  fact row: ${label?.labelEn} = ${row.valueEn || '—'}  |  ${label?.labelFa} = ${row.valueFa || '—'}`,
      );
    }
    console.log(`    after  description: (empty) in both languages`);
    if (plan.oneSided.length > 0) {
      oneSided.push({ slug: project.slug, rows: plan.oneSided });
      for (const row of plan.oneSided) console.log(`    one-sided: ${row}`);
    }

    if (apply) {
      await projectRepo.update(project.id, {
        descriptionEn: '',
        descriptionFa: '',
        // APPENDED: migration 0008's Location / Area / Client rows stay first.
        credits: [...project.credits, ...plan.rows],
      });
    }
    moved.push(project.slug);
  }

  console.log('\n──────── Summary ────────');
  console.log(`${apply ? 'Moved' : 'Would move'}: ${moved.length}`);
  console.log(
    `Left untouched: ${skipped.length}${skipped.length ? ` (${skipped.map(s => s.slug).join(', ')})` : ''}`,
  );
  console.log(`With a one-sided row: ${oneSided.length}`);
  for (const { slug, rows } of oneSided) console.log(`  ${slug}: ${rows.join('; ')}`);

  if (apply && moved.length > 0) {
    console.log(
      [
        '',
        'A running server still serves the OLD pages from its cache. The tags to purge are:',
        `  ${CACHE_TAGS.projects}`,
        ...moved.map(slug => `  ${projectTag(slug)}`),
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
