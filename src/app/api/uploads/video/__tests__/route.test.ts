// @vitest-environment node
/**
 * POST /api/uploads/video (prompt 26), end to end against a REAL temporary `UPLOAD_DIR`.
 *
 * The session is mocked (it reads a signed cookie) and the cap is lowered to 64 KB, so the
 * mid-stream refusal can be exercised without streaming 500 MB through a test. Everything
 * else is real: the sniff, the streaming store, the `.part` file and the rename — which is
 * the point, because what these cases protect is what is left on disk.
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
  MAX_VIDEO_UPLOAD_BYTES: LIMIT,
}));

let root: string;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'kavan-video-route-'));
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

const ascii = (text: string) => [...text].map(c => c.charCodeAt(0));

/** The leading box of an MP4 — `ftyp`, brand, version, a compatible brand — then padding. */
function mp4(brand = 'isom', total = 2048): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(total);
  bytes.set([0, 0, 0, 20, ...ascii('ftyp'), ...ascii(brand), 0, 0, 2, 0, ...ascii('isom')]);
  return bytes;
}

function post(body: BodyInit | null, headers: Record<string, string> = {}): Request {
  return new Request('http://localhost/api/uploads/video', {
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

describe('POST /api/uploads/video', () => {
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

  it('answers 413 from Content-Length alone, keyed `video`', async () => {
    const pull = vi.fn();
    // `highWaterMark: 0`: nothing is pulled until someone reads, so a call means a read.
    const body = new ReadableStream<Uint8Array>({ pull }, { highWaterMark: 0 });

    const { POST } = await route();
    const response = await POST(post(body, { 'content-length': String(LIMIT + 1) }));

    expect(response.status).toBe(413);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      status: 413,
      body: { video: ['That file is larger than 0 MB.'] },
    });
    expect(pull).not.toHaveBeenCalled();
  });

  it('answers 413 MID-STREAM when the body outgrows the cap, and leaves nothing on disk', async () => {
    // No Content-Length — the header is a claim, and a chunked body makes none.
    let sent = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        sent += 1;
        if (sent > 100) return controller.close();
        controller.enqueue(sent === 1 ? mp4('isom', 4096) : new Uint8Array(4096));
      },
    });

    const { POST } = await route();
    const response = await POST(post(body));

    expect(response.status).toBe(413);
    const json = (await response.json()) as { body: { video: string[] } };
    expect(Object.keys(json.body)).toEqual(['video']);
    expect(everyFile()).toEqual([]);
    // Abandoned, not drained: it stopped pulling soon after the cap.
    expect(sent).toBeLessThan(100);
  });

  it('answers 422 for a QuickTime .mov, naming it, and stores nothing', async () => {
    const { POST } = await route();
    const response = await POST(post(mp4('qt  ')));

    expect(response.status).toBe(422);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      status: 422,
      body: {
        video: ['That is a QuickTime (.mov) file. Export it as MP4 (H.264) and upload that.'],
      },
    });
    expect(everyFile()).toEqual([]);
  });

  it('answers 422 for a text file renamed .mp4, and stores nothing', async () => {
    const { POST } = await route();
    const response = await POST(
      post('These are my lecture notes.', { 'content-type': 'video/mp4' }),
    );

    expect(response.status).toBe(422);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      status: 422,
      body: { video: ['That file is not an MP4 or WebM video.'] },
    });
    expect(everyFile()).toEqual([]);
  });

  it('answers 422 for an empty body', async () => {
    const { POST } = await route();
    const response = await POST(post(new Uint8Array(0)));
    expect(response.status).toBe(422);
  });

  it('stores a valid MP4 and answers its generated path and size', async () => {
    const { POST } = await route();
    const { STORED_VIDEO_PATH_PATTERN } = await import('@/common/constants/uploads');
    const response = await POST(post(mp4('mp42', 2048)));

    expect(response.status).toBe(200);
    const json = (await response.json()) as { ok: true; data: { path: string; bytes: number } };
    expect(json.ok).toBe(true);
    expect(json.data.bytes).toBe(2048);
    expect(json.data.path).toMatch(STORED_VIDEO_PATH_PATTERN);
    expect(json.data.path.endsWith('.mp4')).toBe(true);
    expect(everyFile()).toEqual([json.data.path.split('/').pop()]);
  });
});
