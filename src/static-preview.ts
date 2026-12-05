import type { StaticPreviewBundle, StaticQuickCase } from '../shared/static-preview.js';
import type { CuratedCaseId, HistoryPage } from '../shared/types.js';
import { ApiError } from './api.js';

export function isStaticPreview(): boolean {
  return import.meta.env?.VITE_STATIC_PREVIEW === '1';
}

const READ_ONLY_ERROR =
  'This static preview is read-only. Clone the repository and run npm ci && npm run dev for local edits and live MCP.';

let bundlePromise: Promise<StaticPreviewBundle> | null = null;
let cachedBundle: StaticPreviewBundle | null = null;

export function getCachedQuickCases(): StaticQuickCase[] {
  return cachedBundle?.meta.quickCases ?? [];
}

async function loadStaticBundle(): Promise<StaticPreviewBundle> {
  if (cachedBundle) return cachedBundle;
  if (!bundlePromise) {
    const base = import.meta.env?.BASE_URL ?? '/';
    const url = `${base.endsWith('/') ? base : `${base}/`}static-demo.json`;
    bundlePromise = fetch(url)
      .then(async (response) => {
        if (!response.ok)
          throw new ApiError(
            'Unable to load the static preview bundle.',
            'PREVIEW_LOAD',
            response.status,
          );
        const data = (await response.json()) as StaticPreviewBundle;
        cachedBundle = data;
        return data;
      })
      .catch((error) => {
        bundlePromise = null;
        throw error;
      });
  }
  return bundlePromise;
}

export function routeStaticBundle<T>(
  bundle: StaticPreviewBundle,
  rawUrl: string,
  init?: RequestInit,
): T {
  const method = (init?.method ?? 'GET').toUpperCase();
  const parsed = new URL(rawUrl, 'http://static.ripple.local');
  const path = parsed.pathname;

  if (method !== 'GET') {
    const caseMatch = method === 'POST' ? /^\/api\/cases\/([^/]+)\/load$/.exec(path) : null;
    if (caseMatch) {
      const caseName = decodeURIComponent(caseMatch[1]) as CuratedCaseId;
      const loaded = bundle.cases[caseName];
      if (!loaded) throw new ApiError('Unknown curated case.', 'INVALID_INPUT', 400);
      return loaded as T;
    }
    throw new ApiError(READ_ONLY_ERROR, 'READ_ONLY_PREVIEW', 403);
  }

  if (path === '/api/workspace') return bundle.workspace as T;
  if (path === '/api/insights') return bundle.insights as T;
  if (path === '/api/changes') return bundle.workspace.changePage as T;

  const impactMatch = /^\/api\/items\/([^/]+)\/impact$/.exec(path);
  if (impactMatch) {
    const id = decodeURIComponent(impactMatch[1]);
    const includeProposed = parsed.searchParams.get('includeProposed') === 'true';
    const trace = (includeProposed ? bundle.whatIfTraces : bundle.traces)[id];
    if (!trace) throw new ApiError('This item no longer exists.', 'ITEM_NOT_FOUND', 404);
    return trace.result as T;
  }

  const traceMatch = /^\/api\/items\/([^/]+)\/trace$/.exec(path);
  if (traceMatch) {
    const id = decodeURIComponent(traceMatch[1]);
    const includeProposed = parsed.searchParams.get('includeProposed') === 'true';
    const trace = (includeProposed ? bundle.whatIfTraces : bundle.traces)[id];
    if (!trace) throw new ApiError('This item no longer exists.', 'ITEM_NOT_FOUND', 404);
    return trace as T;
  }

  const upstreamMatch = /^\/api\/items\/([^/]+)\/upstream$/.exec(path);
  if (upstreamMatch) {
    const id = decodeURIComponent(upstreamMatch[1]);
    const upstream = bundle.upstreams[id];
    if (!upstream) throw new ApiError('This item no longer exists.', 'ITEM_NOT_FOUND', 404);
    return upstream as T;
  }

  const evidenceMatch = /^\/api\/evidence\/([^/]+)$/.exec(path);
  if (evidenceMatch) {
    const id = decodeURIComponent(evidenceMatch[1]);
    const evidence = bundle.evidences[id];
    if (!evidence)
      throw new ApiError('The original evidence is unavailable.', 'EVIDENCE_MISSING', 422);
    return evidence as T;
  }

  const changeMatch = /^\/api\/changes\/([^/]+)$/.exec(path);
  if (changeMatch) {
    const id = decodeURIComponent(changeMatch[1]);
    const change = bundle.changes[id];
    if (!change) throw new ApiError('This change no longer exists.', 'CHANGE_NOT_FOUND', 404);
    return change as T;
  }

  if (path === '/api/history') {
    const itemId = parsed.searchParams.get('itemId')?.trim() ?? '';
    const kind = parsed.searchParams.get('kind')?.trim() ?? '';
    const status = parsed.searchParams.get('status')?.trim() ?? '';
    const from = parsed.searchParams.get('from')?.trim() ?? '';
    const until = parsed.searchParams.get('until')?.trim() ?? '';
    const q = parsed.searchParams.get('q')?.trim().toLowerCase() ?? '';
    const filtered = bundle.history.filter((entry) => {
      if (itemId && !entry.itemIds.includes(itemId)) return false;
      if (kind && entry.kind !== kind) return false;
      if (status && (entry.kind !== 'review' || entry.status !== status)) return false;
      if (from && entry.createdAt < from) return false;
      if (until && entry.createdAt >= until) return false;
      if (q && !JSON.stringify(entry).toLowerCase().includes(q)) return false;
      return true;
    });
    const page: HistoryPage = { entries: filtered, nextCursor: null, pageSize: 50 };
    return page as T;
  }

  throw new ApiError('API route not found.', 'NOT_FOUND', 404);
}

export async function staticApi<T>(url: string, init?: RequestInit): Promise<T> {
  if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const bundle = await loadStaticBundle();
  if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  return routeStaticBundle<T>(bundle, url, init);
}
