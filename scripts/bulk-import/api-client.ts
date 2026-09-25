// scripts/bulk-import/api-client.ts
/**
 * The importer's only way into the site: plain HTTP against the endpoints in
 * `src/modules/dashboard/api/import-api.ts` and `src/app/api/uploads/route.ts`.
 *
 * Every response is the app's `ActionResult` envelope — `{ ok: true, data }` or
 * `{ ok: false, status, body }` — and a failure becomes an `ApiError` carrying both.
 */
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import type { FactLabel } from './credits';

export interface TaxonomyTerm {
  axis: string;
  value: string;
  labelEn: string;
  labelFa: string;
}

/** What `GET /api/filter-axes` returns (prompt 24). */
export interface FilterAxis {
  key: string;
  labelEn: string;
  labelFa: string;
  kind: 'single' | 'multi' | 'year';
  required: boolean;
  visible: boolean;
}

export interface UploadedImage {
  path: string;
  width: number;
  height: number;
  bytes: number;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
    what: string,
  ) {
    super(`${what} failed with HTTP ${status}${body ? `: ${JSON.stringify(body)}` : ''}`);
    this.name = 'ApiError';
  }
}

const CONTENT_TYPES: Record<string, string> = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
};

/** Retried: the network failing, the server being briefly unavailable, or rate limiting. */
const isTransient = (error: unknown) =>
  !(error instanceof ApiError) || error.status >= 500 || error.status === 429;

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface Envelope {
  ok?: boolean;
  data?: unknown;
  body?: unknown;
}

/** `null` when the body is not JSON: a proxy error page, or a deployment without these routes. */
function parseEnvelope(text: string): Envelope | null {
  try {
    const parsed = JSON.parse(text) as unknown;
    return typeof parsed === 'object' && parsed !== null ? (parsed as Envelope) : null;
  } catch {
    return null;
  }
}

export class ApiClient {
  private cookie = '';

  constructor(
    readonly baseUrl: string,
    private readonly retries = 3,
  ) {}

  private url(path: string): string {
    return new URL(path, this.baseUrl.endsWith('/') ? this.baseUrl : `${this.baseUrl}/`).href;
  }

  private async call<T>(what: string, path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    if (this.cookie) headers.set('cookie', this.cookie);
    headers.set('accept', 'application/json');

    const response = await fetch(this.url(path), { ...init, headers, redirect: 'manual' });
    const text = await response.text();
    const envelope = parseEnvelope(text);

    if (!response.ok || !envelope?.ok) {
      const body =
        envelope?.body ?? (envelope ? undefined : text.slice(0, 200).replace(/\s+/g, ' '));
      throw new ApiError(response.status, body, what);
    }

    for (const setCookie of response.headers.getSetCookie()) {
      const pair = setCookie.split(';')[0];
      if (pair) this.cookie = pair;
    }
    return envelope.data as T;
  }

  /** Runs `fn`, retrying transient failures with exponential backoff. */
  private async withRetry<T>(fn: () => Promise<T>): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await fn();
      } catch (error) {
        if (attempt >= this.retries || !isTransient(error)) throw error;
        await sleep(1000 * 2 ** attempt);
      }
    }
  }

  async login(password: string): Promise<void> {
    await this.call('Sign-in', 'api/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!this.cookie) throw new Error('Sign-in succeeded but the server set no session cookie.');
  }

  listTaxonomy(subject: 'project' | 'design' | 'media'): Promise<TaxonomyTerm[]> {
    return this.withRetry(() =>
      this.call<TaxonomyTerm[]>('Reading the taxonomy', `api/taxonomy?subject=${subject}`),
    );
  }

  /**
   * Every filter axis of one subject (prompt 24), so a sheet's type, status, scale and year go
   * under the keys the server has — and a required axis the sheet cannot fill stops a folder.
   */
  listFilterAxes(subject: 'project' | 'design' | 'media'): Promise<FilterAxis[]> {
    return this.withRetry(() =>
      this.call<FilterAxis[]>('Reading the filter axes', `api/filter-axes?subject=${subject}`),
    );
  }

  /** Every fact label (prompt 21), so a sheet's credit lines can be matched to ids. */
  listFactLabels(): Promise<FactLabel[]> {
    return this.withRetry(() =>
      this.call<FactLabel[]>('Reading the fact labels', 'api/fact-labels'),
    );
  }

  listProjects(): Promise<{ id: number; slug: string }[]> {
    return this.withRetry(() => this.call('Listing projects', 'api/projects'));
  }

  /** One file per request — the endpoint's body IS the file (raw bytes, not multipart). */
  async uploadImage(filePath: string): Promise<UploadedImage> {
    const bytes = await readFile(filePath);
    const type = CONTENT_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
    return this.withRetry(() =>
      this.call<UploadedImage>(`Uploading ${filePath}`, 'api/uploads', {
        method: 'POST',
        headers: { 'content-type': type },
        body: bytes,
      }),
    );
  }

  /**
   * NOT retried automatically: a create whose response was lost may still have landed. The
   * caller re-reads the slug list instead, which is what makes a re-run safe.
   */
  createProject(payload: unknown): Promise<{ id: number; slug: string }> {
    return this.call('Creating the project', 'api/projects', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }
}
