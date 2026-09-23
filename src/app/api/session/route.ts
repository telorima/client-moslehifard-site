// src/app/api/session/route.ts
/**
 * POST /api/session — `{ password }` in, the signed session cookie out. The bulk importer's
 * sign-in; the dashboard itself signs in through `loginAction`. See `import-api.ts`.
 */
import { apiLogin } from '@/modules/dashboard';

export function POST(request: Request): Promise<Response> {
  return apiLogin(request);
}
