// @vitest-environment node
/**
 * GET /api/media, for a stored PDF (prompt 27). pdf.js fetches a large linearised PDF in byte
 * ranges rather than whole, so the route must say `Accept-Ranges` and answer a `Range` with
 * 206 for a `.pdf` exactly as it does for a video. The ranges themselves are covered at the
 * store (`upload-store.test.ts`); this pins the HEADERS the route puts on a PDF, against a
 * real file in a real temporary `UPLOAD_DIR`.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

let root: string;
const NAME = `${'7'.repeat(32)}.pdf`;
const CONTENT = '%PDF-1.7\n% a stored document, 40 bytes\n';

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'kavan-media-route-'));
  mkdirSync(join(root, '2026', '09'), { recursive: true });
  writeFileSync(join(root, '2026', '09', NAME), CONTENT);
  vi.stubEnv('UPLOAD_DIR', root);
  vi.stubEnv('TURSO_DATABASE_URL', 'file:./unused-by-this-suite.db');
  vi.stubEnv('TURSO_AUTH_TOKEN', '');
  vi.stubEnv('ADMIN_PASSWORD', 'test-password');
  vi.stubEnv('SESSION_SECRET', 'test-session-secret-at-least-32-characters-long');
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'http://localhost:3000');
});

afterAll(() => {
  vi.unstubAllEnvs();
  rmSync(root, { recursive: true, force: true });
});

function get(headers: Record<string, string> = {}) {
  return new Request(`http://localhost/api/media/2026/09/${NAME}`, { headers });
}

const params = { params: Promise.resolve({ path: ['2026', '09', NAME] }) };

describe('GET /api/media — a stored PDF', () => {
  it('serves it whole as application/pdf, saying it accepts ranges', async () => {
    const { GET } = await import('../route');
    const response = await GET(get(), params);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('accept-ranges')).toBe('bytes');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('content-length')).toBe(String(CONTENT.length));
    await expect(response.text()).resolves.toBe(CONTENT);
  });

  it('answers a Range request with 206 and exactly those bytes', async () => {
    const { GET } = await import('../route');
    const response = await GET(get({ range: 'bytes=0-7' }), params);

    expect(response.status).toBe(206);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('accept-ranges')).toBe('bytes');
    expect(response.headers.get('content-range')).toBe(`bytes 0-7/${CONTENT.length}`);
    expect(response.headers.get('content-length')).toBe('8');
    await expect(response.text()).resolves.toBe('%PDF-1.7');
  });
});
