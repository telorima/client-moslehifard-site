// scripts/bulk-import/index.ts
/**
 * Bulk importer: every record folder inside ROOT -> one record on the site, with its images.
 *
 *   npm run import:projects -- <ROOT> [options]
 *
 * ROOT holds one folder per project (e.g. `ROOT/لیلی مسکونی/`), and each of those holds
 * `مشخصات/*.docx` (required) plus any of `طراحی/`, `پلان/`, `سایت/` with images in them.
 *
 * Two phases, so a bad sheet is reported before anything is uploaded:
 *
 *   1. PLAN — every folder is scanned and its sheet parsed and resolved against the live
 *      taxonomy. The request body is written to `ROOT/.bulk-import/<slug>.json` for review.
 *   2. IMPORT — oldest first (each new project goes to the top of the list, so the newest
 *      ends up first): upload the images, then create the record. A slug already on the
 *      server is skipped, and uploads are remembered in `ROOT/.bulk-import/state.json`, so a
 *      re-run after a failure picks up where it stopped.
 *
 * See `README.md` in this folder for the options and the expected sheet format.
 */
import { readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { ApiClient, ApiError, type FilterAxis, type TaxonomyTerm } from './api-client';
import { readDocxLines } from './docx';
import { scanFolder, type LocalImage } from './folder';
import { KINDS } from './kinds';
import type { RecordPlan, UploadedRef } from './kinds/kind';
import { parseSpec } from './spec';
import { ImportState } from './state';
import { SEEDED_AXES, SEEDED_TERMS } from './taxonomy';
import { SEEDED_FACT_LABELS, type FactLabel } from './credits';
import { naturalCompare } from './text';

/**
 * Printed first on every run, so it is obvious which copy of the script is running. Bump it
 * whenever the script changes: a stale copy on another computer is otherwise invisible.
 */
const VERSION = '2026-09-25.1';

/** Mirrors `MAX_UPLOAD_BYTES` in `src/common/constants/uploads.ts`. */
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

const USAGE = `
Usage: npm run import:projects -- <ROOT> [options]

  <ROOT>                    Folder holding one sub-folder per project.

  --base-url <url>          Site to import into. Default: $BULK_IMPORT_BASE_URL or http://localhost:3000
  --password <pw>           Admin password. Default: $BULK_IMPORT_PASSWORD, then $ADMIN_PASSWORD
  --kind <name>             What the folders hold. Default: projects (available: ${Object.keys(KINDS).join(', ')})
  --only <folder>           Import only this folder (repeatable).
  --dry-run                 Parse and preview only: nothing is uploaded or created.
  --concurrency <n>         Parallel image uploads per project. Default: 3
  --no-credits              Import no fact rows: ignore the sheet's credit lines (Lead Architect, …).
  --default-type <t>        Used when a sheet has no type.   (e.g. Residential)
  --default-status <s>      Used when a sheet has no status. (e.g. Completed)
  --default-scale <s>       Used when a sheet has no scale.  (e.g. Medium)
  --stop-on-error           Stop at the first failed project instead of continuing.
  -h, --help                Show this help.
`;

const mb = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

async function pool<T>(items: readonly T[], size: number, fn: (item: T) => Promise<void>) {
  const errors: unknown[] = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const item = items[next++] as T;
      try {
        await fn(item);
      } catch (error) {
        errors.push(error);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(size, items.length)) }, worker));
  if (errors.length > 0) throw errors[0];
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

interface Planned {
  folder: string;
  plan: RecordPlan;
  images: LocalImage[];
}

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      'base-url': { type: 'string' },
      password: { type: 'string' },
      kind: { type: 'string', default: 'projects' },
      only: { type: 'string', multiple: true },
      'dry-run': { type: 'boolean', default: false },
      concurrency: { type: 'string', default: '3' },
      'no-credits': { type: 'boolean', default: false },
      'default-type': { type: 'string' },
      'default-status': { type: 'string' },
      'default-scale': { type: 'string' },
      'stop-on-error': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help || positionals.length !== 1) {
    console.log(USAGE);
    return values.help ? 0 : 1;
  }

  const kind = KINDS[values.kind];
  if (!kind) {
    console.error(`Unknown --kind "${values.kind}". Available: ${Object.keys(KINDS).join(', ')}.`);
    return 1;
  }

  const root = resolve(positionals[0] as string);
  const outDir = join(root, '.bulk-import');
  const baseUrl = values['base-url'] ?? process.env.BULK_IMPORT_BASE_URL ?? 'http://localhost:3000';
  const password =
    values.password ?? process.env.BULK_IMPORT_PASSWORD ?? process.env.ADMIN_PASSWORD;
  const dryRun = values['dry-run'];
  const concurrency = Math.max(1, Number(values.concurrency) || 3);

  /* ── Connect ─────────────────────────────────────────────────────────────────── */
  const client = new ApiClient(baseUrl);
  let terms: readonly TaxonomyTerm[] = SEEDED_TERMS;
  let axes: readonly FilterAxis[] = SEEDED_AXES;
  let factLabels: readonly FactLabel[] = SEEDED_FACT_LABELS;
  let existing = new Set<string>();
  let online = false;

  console.log(`bulk-import ${VERSION}`);
  console.log(`${dryRun ? 'DRY RUN — ' : ''}${kind.name} from ${root}\n  -> ${baseUrl}\n`);
  try {
    if (!password) throw new Error('No password: pass --password or set BULK_IMPORT_PASSWORD.');
    await client.login(password);
    terms = await client.listTaxonomy(kind.taxonomySubject);
    axes = await client.listFilterAxes(kind.taxonomySubject);
    factLabels = await client.listFactLabels();
    existing = await kind.existingSlugs(client);
    online = true;
    console.log(`Signed in. ${existing.size} ${kind.name} already on the server.\n`);
  } catch (error) {
    if (!dryRun) {
      console.error(`Cannot reach the site: ${message(error)}`);
      if (error instanceof ApiError && error.status === 404) {
        console.error('A 404 here usually means the deployment predates the import API routes.');
      }
      return 1;
    }
    console.warn(
      `Offline preview (${message(error)}); resolving against the seeded axes, taxonomy and fact labels.\n`,
    );
  }

  /* ── Phase 1: plan every folder ──────────────────────────────────────────────── */
  const folders = (await readdir(root, { withFileTypes: true }))
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
    .map(entry => entry.name)
    .filter(name => !values.only || values.only.includes(name))
    .sort(naturalCompare);

  if (folders.length === 0) {
    console.error('No folders to import.');
    return 1;
  }

  const planned: Planned[] = [];
  const failed: { folder: string; reason: string }[] = [];
  const skipped: { folder: string; slug: string }[] = [];
  const created: { folder: string; slug: string }[] = [];
  const slugOwners = new Map<string, string>();

  await mkdir(outDir, { recursive: true });

  for (const folder of folders) {
    try {
      const scanned = await scanFolder(
        join(root, folder),
        kind.galleryFolders,
        kind.specFolderNames,
      );
      if (!scanned.specFile) throw new Error('  - No مشخصات/ folder with a .docx in it.');

      const sheet = parseSpec(await readDocxLines(scanned.specFile));
      const plan = kind.plan({
        folderName: folder,
        sheet,
        images: scanned.images,
        terms,
        axes,
        factLabels,
        options: {
          includeCredits: !values['no-credits'],
          defaults: {
            type: values['default-type'],
            status: values['default-status'],
            scale: values['default-scale'],
          },
        },
      });

      const owner = slugOwners.get(plan.slug);
      if (owner) {
        throw new Error(
          [
            `  - Same English title as "${owner}" (both make the URL "${plan.slug}").`,
            `    The English half of one sheet was probably copied from the other: fix its`,
            `    English title (and check its English location, client and date), or add a`,
            `    line "Slug: another-name" if both titles really are correct.`,
          ].join('\n'),
        );
      }
      slugOwners.set(plan.slug, folder);

      const oversize = scanned.images.filter(image => image.size > MAX_UPLOAD_BYTES);
      if (oversize.length > 0) {
        throw new Error(
          oversize
            .map(i => `  - ${i.rel} is ${mb(i.size)}; the limit is ${mb(MAX_UPLOAD_BYTES)}.`)
            .join('\n'),
        );
      }

      await writeFile(join(outDir, `${plan.slug}.json`), JSON.stringify(plan.payload([]), null, 2));
      planned.push({ folder, plan, images: scanned.images });

      console.log(`✓ ${folder}  ->  ${plan.slug}  (${scanned.images.length} images)`);
      for (const line of [...scanned.warnings, ...plan.notes]) console.log(`    note: ${line}`);
    } catch (error) {
      failed.push({ folder, reason: message(error) });
      console.log(`✗ ${folder}\n${message(error)}`);
      if (values['stop-on-error']) break;
    }
  }

  console.log(`\nRequest bodies written to ${outDir}/<slug>.json`);

  if (dryRun || (values['stop-on-error'] && failed.length > 0)) {
    return report({ planned, created, skipped, failed, dryRun, online, existing });
  }

  /* ── Phase 2: upload and create, oldest first ────────────────────────────────── */
  const state = await ImportState.load(join(outDir, 'state.json'));
  planned.sort((a, b) => a.plan.sortKey - b.plan.sortKey || naturalCompare(a.folder, b.folder));

  for (const [n, { folder, plan, images }] of planned.entries()) {
    console.log(`\n[${n + 1}/${planned.length}] ${folder}  ->  ${plan.slug}`);

    if (existing.has(plan.slug)) {
      skipped.push({ folder, slug: plan.slug });
      console.log('  already on the server — skipped.');
      continue;
    }

    const record = state.record(baseUrl, kind.name, folder);
    try {
      const uploaded: UploadedRef[] = [];
      let done = 0;
      await pool(images, concurrency, async image => {
        const cached = ImportState.cachedUpload(record, image);
        const result = cached ?? (await client.uploadImage(image.file));
        if (!cached) {
          ImportState.rememberUpload(record, image, result);
          await state.save();
        }
        uploaded.push({ image, path: result.path });
        console.log(
          `  [${++done}/${images.length}] ${image.rel}  ${cached ? '(already uploaded)' : mb(image.size)}`,
        );
      });

      const payload = plan.payload(uploaded);
      await writeFile(join(outDir, `${plan.slug}.json`), JSON.stringify(payload, null, 2));

      try {
        await kind.create(client, payload);
      } catch (error) {
        // 409: the slug landed meanwhile — most likely an earlier run whose response was lost.
        if (!(error instanceof ApiError && error.status === 409)) throw error;
        skipped.push({ folder, slug: plan.slug });
        console.log('  already on the server — skipped.');
        continue;
      }

      record.slug = plan.slug;
      record.createdAt = new Date().toISOString();
      await state.save();
      created.push({ folder, slug: plan.slug });
      console.log(`  created ${baseUrl.replace(/\/$/, '')}/en/${kind.name}/${plan.slug}`);
    } catch (error) {
      failed.push({ folder, reason: `  - ${message(error)}` });
      console.log(`  FAILED: ${message(error)}`);
      if (error instanceof ApiError && error.status === 401) {
        console.log('  The session was refused; stopping.');
        break;
      }
      if (values['stop-on-error']) break;
    }
  }

  return report({ planned, created, skipped, failed, dryRun, online, existing });
}

function report(r: {
  planned: Planned[];
  created: { folder: string; slug: string }[];
  skipped: { folder: string; slug: string }[];
  failed: { folder: string; reason: string }[];
  dryRun: boolean;
  online: boolean;
  existing: Set<string>;
}): number {
  console.log('\n──────── Summary ────────');
  if (r.dryRun) {
    const fresh = r.planned.filter(p => !r.existing.has(p.plan.slug));
    console.log(
      `Ready:   ${r.planned.length}${r.online ? ` (${fresh.length} new, ${r.planned.length - fresh.length} already on the server)` : ''}`,
    );
  } else {
    console.log(`Created: ${r.created.length}`);
    console.log(`Skipped: ${r.skipped.length} (already on the server)`);
  }
  console.log(`Failed:  ${r.failed.length}`);
  for (const { folder, reason } of r.failed) console.log(`\n  ${folder}\n${reason}`);
  return r.failed.length > 0 ? 1 : 0;
}

main().then(
  code => process.exit(code),
  error => {
    console.error(error);
    process.exit(1);
  },
);
