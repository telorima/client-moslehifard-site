// @vitest-environment node
/**
 * POST /api/uploads/pdf (prompt 27), end to end against a REAL temporary `UPLOAD_DIR` — the
 * video route's suite, for the PDF route. The session is mocked and the cap lowered to 64 KB;
 * the sniff, the streaming store, the `.part` file and the rename are real, because what these
 * cases protect is what is left on disk.
 */
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const readSession = vi.fn();
vi.mock('@/common/services/session', () => ({ readSession: () => readSession() }));

const LIMIT = 64 * 1024;
vi.mock('@/common/constants/uploads', async importOriginal => ({
  ...(await importOriginal<typeof import('@/common/constants/uploads')>()),
  MAX_PDF_UPLOAD_BYTES: LIMIT,
}));

let root: string;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'kavan-pdf-route-'));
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

beforeEach(() => {
  vi.clearAllMocks();
  readSession.mockResolvedValue({ status: 'valid', session: { sub: 'admin', iat: 0, exp: 0 } });
});

/** Every file on disk under the root, `.part` included. */
const everyFile = () =>
  readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => entry.name);

/**
 * The smallest well-formed PDF: one empty page, its cross-reference table and trailer. What a
 * PDF writer puts on disk, byte for byte — the offsets in `xref` are real.
 */
const MINIMAL_PDF = [
  '%PDF-1.4',
  '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
  '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
  '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj',
  'xref',
  '0 4',
  '0000000000 65535 f ',
  '0000000009 00000 n ',
  '0000000058 00000 n ',
  '0000000115 00000 n ',
  'trailer << /Size 4 /Root 1 0 R >>',
  'startxref',
  '186',
  '%%EOF',
  '',
].join('\n');

function post(body: BodyInit | null, headers: Record<string, string> = {}): Request {
  return new Request('http://localhost/api/uploads/pdf', {
    method: 'POST',
    body,
    headers,
    // Required by undici for a streamed request body.
    ...(body instanceof ReadableStream ? { duplex: 'half' } : {}),
  } as RequestInit);
}

async function route() {
  return import('../route');
}

describe('POST /api/uploads/pdf', () => {
  it('answers 401 without a session, before reading a byte of the body', async () => {
    readSession.mockResolvedValue({ status: 'anonymous' });
    const pull = vi.fn();
    // `highWaterMark: 0`: nothing is pulled until someone reads, so a call means a read.
    const body = new ReadableStream<Uint8Array>({ pull }, { highWaterMark: 0 });

    const { POST } = await route();
    const response = await POST(post(body));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ ok: false, status: 401 });
    expect(pull).not.toHaveBeenCalled();
  });

  it('answers 413 from Content-Length alone, keyed `pdf`, without reading the body', async () => {
    const pull = vi.fn();
    const body = new ReadableStream<Uint8Array>({ pull }, { highWaterMark: 0 });

    const { POST } = await route();
    const response = await POST(post(body, { 'content-length': String(LIMIT + 1) }));

    expect(response.status).toBe(413);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      status: 413,
      body: { pdf: ['That file is larger than 0 MB.'] },
    });
    expect(pull).not.toHaveBeenCalled();
  });

  it('answers 413 MID-STREAM when the body outgrows the cap, and leaves nothing on disk', async () => {
    // No Content-Length — the header is a claim, and a chunked body makes none.
    const head = new TextEncoder().encode(MINIMAL_PDF);
    let sent = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        sent += 1;
        if (sent > 100) return controller.close();
        const chunk = new Uint8Array(4096);
        if (sent === 1) chunk.set(head);
        controller.enqueue(chunk);
      },
    });

    const { POST } = await route();
    const response = await POST(post(body));

    expect(response.status).toBe(413);
    const json = (await response.json()) as { body: { pdf: string[] } };
    expect(Object.keys(json.body)).toEqual(['pdf']);
    expect(everyFile()).toEqual([]);
    // Abandoned, not drained: it stopped pulling soon after the cap.
    expect(sent).toBeLessThan(100);
  });

  it('answers 422 for a file that is not a PDF, whatever it is called, and stores nothing', async () => {
    const { POST } = await route();
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0]);
    const response = await POST(post(jpeg, { 'content-type': 'application/pdf' }));

    expect(response.status).toBe(422);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      status: 422,
      body: { pdf: ['That file is not a PDF.'] },
    });
    expect(everyFile()).toEqual([]);
  });

  it('answers 422 for an empty body', async () => {
    const { POST } = await route();
    const response = await POST(post(new Uint8Array(0)));
    expect(response.status).toBe(422);
    expect(everyFile()).toEqual([]);
  });

  it('stores a minimal PDF and answers its generated path and size', async () => {
    const { POST } = await route();
    const { STORED_PDF_PATH_PATTERN } = await import('@/common/constants/uploads');
    const bytes = new TextEncoder().encode(MINIMAL_PDF);
    const response = await POST(post(bytes));

    expect(response.status).toBe(200);
    const json = (await response.json()) as { ok: true; data: { path: string; bytes: number } };
    expect(json.ok).toBe(true);
    expect(json.data.bytes).toBe(bytes.byteLength);
    expect(json.data.path).toMatch(STORED_PDF_PATH_PATTERN);
    expect(everyFile()).toEqual([json.data.path.split('/').pop()]);
  });
});
