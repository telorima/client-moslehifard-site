// scripts/bulk-import/folder.ts
/**
 * Reads one record folder from disk: which sub-folder holds the spec sheet, and which
 * images sit in each gallery sub-folder, in order.
 *
 * Folder names are compared through `matchKey`, so `سایت` typed with an Arabic yeh (`سايت`)
 * or with a stray space still matches. A missing gallery folder is normal (not every project
 * has site photographs); a missing spec folder is an error.
 */
import { readdir, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { matchKey, naturalCompare } from './text';

export const IMAGE_EXTENSIONS = new Set(['.webp', '.jpg', '.jpeg', '.png', '.avif', '.gif']);

export interface GalleryFolder {
  /** Every accepted spelling of the folder name. The first is the canonical one. */
  names: readonly string[];
  /** How an image from this folder is described: "Leyli Residence — plan 2". */
  labelEn: string;
  labelFa: string;
}

export interface LocalImage {
  /** Absolute path on disk. */
  file: string;
  /** `پلان/leyli-plan-01.webp` — the key the resume state is stored under. */
  rel: string;
  size: number;
  mtimeMs: number;
  folder: GalleryFolder;
  /** 1-based position within its folder. */
  index: number;
}

export interface ScannedFolder {
  specFile: string | null;
  images: LocalImage[];
  warnings: string[];
}

const matches = (name: string, spellings: readonly string[]) =>
  spellings.some(spelling => matchKey(spelling) === matchKey(name));

export async function scanFolder(
  dir: string,
  galleryFolders: readonly GalleryFolder[],
  specFolderNames: readonly string[],
): Promise<ScannedFolder> {
  const entries = await readdir(dir, { withFileTypes: true });
  const subdirs = entries.filter(entry => entry.isDirectory()).map(entry => entry.name);
  const warnings: string[] = [];

  /* The spec sheet */
  let specFile: string | null = null;
  const specDir = subdirs.find(name => matches(name, specFolderNames));
  if (specDir) {
    const docs = (await readdir(join(dir, specDir)))
      .filter(name => extname(name).toLowerCase() === '.docx' && !name.startsWith('~$'))
      .sort(naturalCompare);
    if (docs.length > 1)
      warnings.push(`${specDir}/ holds ${docs.length} .docx files; using ${docs[0]}.`);
    if (docs[0]) specFile = join(dir, specDir, docs[0]);
  }

  /* The galleries, in the order `galleryFolders` lists them */
  const images: LocalImage[] = [];
  for (const folder of galleryFolders) {
    const sub = subdirs.find(name => matches(name, folder.names));
    if (!sub) continue;

    const files = (await readdir(join(dir, sub), { withFileTypes: true }))
      .filter(entry => entry.isFile())
      .map(entry => entry.name)
      .sort(naturalCompare);

    let index = 0;
    for (const name of files) {
      if (!IMAGE_EXTENSIONS.has(extname(name).toLowerCase())) {
        if (!name.startsWith('.'))
          warnings.push(`Ignored ${sub}/${name}: not an image type the site accepts.`);
        continue;
      }
      const file = join(dir, sub, name);
      const info = await stat(file);
      images.push({
        file,
        rel: `${sub}/${name}`,
        size: info.size,
        mtimeMs: info.mtimeMs,
        folder,
        index: ++index,
      });
    }
  }

  const known = [...galleryFolders.flatMap(folder => folder.names), ...specFolderNames];
  for (const name of subdirs) {
    if (!matches(name, known) && !name.startsWith('.')) warnings.push(`Ignored folder ${name}/.`);
  }

  return { specFile, images, warnings };
}
