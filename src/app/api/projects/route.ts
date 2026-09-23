// src/app/api/projects/route.ts
/**
 * GET  /api/projects — `{ id, slug }` for every project, session-gated.
 * POST /api/projects — create one project from the dashboard's submission shape.
 *
 * Both exist for the bulk importer (`scripts/bulk-import/`); the dashboard itself writes
 * through `createProjectAction`. See `import-api.ts`.
 */
import { apiCreateProject, apiListProjects } from '@/modules/dashboard';

export function GET(): Promise<Response> {
  return apiListProjects();
}

export function POST(request: Request): Promise<Response> {
  return apiCreateProject(request);
}
