// src/app/api/taxonomy/route.ts
/**
 * GET /api/taxonomy?subject=project — every term on the subject's axes, session-gated. The
 * bulk importer resolves a spec sheet's "Type: Residential" against these. See `import-api.ts`.
 */
import { apiListTaxonomy } from '@/modules/dashboard';

export function GET(request: Request): Promise<Response> {
  return apiListTaxonomy(request);
}
