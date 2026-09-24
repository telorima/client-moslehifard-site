// src/app/api/fact-labels/route.ts
/**
 * GET /api/fact-labels — `{ id, labelEn, labelFa }` for every fact label, session-gated
 * (prompt 21). The bulk importer matches a spec sheet's credit lines against these. See
 * `import-api.ts`.
 */
import { apiListFactLabels } from '@/modules/dashboard';

export function GET(): Promise<Response> {
  return apiListFactLabels();
}
