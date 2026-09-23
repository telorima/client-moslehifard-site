// scripts/bulk-import/state.ts
/**
 * What survives between runs, so an interrupted import resumes instead of starting over.
 *
 * Stored as `.bulk-import/state.json` inside the folder being imported. Per server
 * (`baseUrl`) and per record folder it remembers every image already uploaded — keyed by
 * its path inside the folder and checked against its size and modification time, so an
 * image replaced on disk is uploaded again — and whether the record was created.
 *
 * Written after every upload, through a temporary file and a rename, so a crash mid-write
 * never leaves a half-written state behind.
 */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { UploadedImage } from './api-client';
import type { LocalImage } from './folder';

interface StoredUpload extends UploadedImage {
  size: number;
  mtimeMs: number;
}

interface RecordState {
  slug?: string;
  createdAt?: string;
  uploads: Record<string, StoredUpload>;
}

interface StateFile {
  version: 1;
  /** baseUrl -> kind -> folder name -> record */
  servers: Record<string, Record<string, Record<string, RecordState>>>;
}

export class ImportState {
  private constructor(
    private readonly file: string,
    private readonly data: StateFile,
  ) {}

  static async load(file: string): Promise<ImportState> {
    try {
      const data = JSON.parse(await readFile(file, 'utf8')) as StateFile;
      if (data.version === 1) return new ImportState(file, data);
    } catch {
      // Missing or unreadable: start fresh.
    }
    return new ImportState(file, { version: 1, servers: {} });
  }

  record(baseUrl: string, kind: string, folder: string): RecordState {
    const byKind = (this.data.servers[baseUrl] ??= {});
    const byFolder = (byKind[kind] ??= {});
    return (byFolder[folder] ??= { uploads: {} });
  }

  /** The stored upload for this image, if it is still the same file. */
  static cachedUpload(record: RecordState, image: LocalImage): UploadedImage | null {
    const hit = record.uploads[image.rel];
    if (!hit || hit.size !== image.size || hit.mtimeMs !== image.mtimeMs) return null;
    return hit;
  }

  static rememberUpload(record: RecordState, image: LocalImage, uploaded: UploadedImage): void {
    record.uploads[image.rel] = { ...uploaded, size: image.size, mtimeMs: image.mtimeMs };
  }

  private saving: Promise<void> = Promise.resolve();

  /** Queued, so parallel uploads finishing together never race on the temporary file. */
  save(): Promise<void> {
    this.saving = this.saving.then(async () => {
      await mkdir(dirname(this.file), { recursive: true });
      const temp = `${this.file}.tmp`;
      await writeFile(temp, JSON.stringify(this.data, null, 2));
      await rename(temp, this.file);
    });
    return this.saving;
  }
}
