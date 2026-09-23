// scripts/bulk-import/kinds/index.ts
/** Every kind the importer knows, by its `--kind` name. */
import type { ImportKind } from './kind';
import { projectsKind } from './projects';

export const KINDS: Record<string, ImportKind> = {
  [projectsKind.name]: projectsKind,
};
