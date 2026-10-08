// src/app/api/filter-axes/route.ts
/**
 * GET /api/filter-axes?subject=project — `{ key, labelEn, labelFa, kind, required, visible }`
 * for every filter axis of one subject, session-gated (prompt 24). The bulk importer resolves
 * a spec sheet's type / status / scale / year against these keys, beside the taxonomy. See
 * `import-api.ts`.
 */
import { apiListFilterAxes } from '@/modules/dashboard';

export function GET(request: Request): Promise<Response> {
  return apiListFilterAxes(request);
}
