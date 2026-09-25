// scripts/bulk-import/kinds/kind.ts
/**
 * What one KIND of record (projects today; design works and media next) has to tell the
 * importer. Everything else — scanning folders, reading the .docx, uploading images,
 * resuming, reporting — is shared and lives in `../index.ts`.
 *
 * Adding a kind is one file in this folder plus one line in `./index.ts`, and a matching
 * `POST /api/<kind>` endpoint on the server (see `src/modules/dashboard/api/import-api.ts`).
 */
import type { ApiClient, FilterAxis, TaxonomyTerm } from '../api-client';
import type { FactLabel } from '../credits';
import type { GalleryFolder, LocalImage } from '../folder';
import type { SpecSheet } from '../spec';

export interface UploadedRef {
  image: LocalImage;
  path: string;
}

export interface BuildOptions {
  /** `false` under `--no-credits`: the record gets no fact rows at all (prompt 21). */
  includeCredits: boolean;
  defaults: { type?: string; status?: string; scale?: string };
}

/** A record fully worked out from disk, before a single byte is uploaded. */
export interface RecordPlan {
  slug: string;
  /** Records are created in ascending `sortKey`; each new one goes FIRST in the list. */
  sortKey: number;
  /** Everything a human should check in the preview, and why it was chosen. */
  notes: string[];
  /** The request body, given the stored paths of the uploaded images. */
  payload(uploaded: readonly UploadedRef[]): Record<string, unknown>;
}

export interface ImportKind {
  /** The CLI name: `--kind projects`. */
  name: string;
  taxonomySubject: 'project' | 'design' | 'media';
  specFolderNames: readonly string[];
  galleryFolders: readonly GalleryFolder[];
  /** Throws an `Error` whose message lists every problem with the sheet. */
  plan(input: {
    folderName: string;
    sheet: SpecSheet;
    images: readonly LocalImage[];
    terms: readonly TaxonomyTerm[];
    /** The live filter axes (prompt 24): the keys the sheet's values go under. */
    axes: readonly FilterAxis[];
    /** The live fact labels (prompt 21) the sheet's credit lines are matched against. */
    factLabels: readonly FactLabel[];
    options: BuildOptions;
  }): RecordPlan;
  existingSlugs(client: ApiClient): Promise<Set<string>>;
  create(client: ApiClient, payload: Record<string, unknown>): Promise<{ slug: string }>;
}
