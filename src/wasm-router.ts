import { z, ZodError } from 'zod';
import { newUuid } from '../shared/crypto-utils.js';
import type { StaticQuickCase } from '../shared/static-preview.js';
import type { CuratedCaseId } from '../shared/types.js';
import { readChanges } from '../server/changes.js';
import { AppError } from '../server/errors.js';
import { readHistory } from '../server/history.js';
import { Ingestion } from '../server/ingestion.js';
import {
  loadCuratedCaseFixture,
  readInsights,
  type CuratedFixtureData,
} from '../server/insights-core.js';
import type { RippleStoreCore } from '../server/store-core.js';

export type CasesFixtureBundle = Record<CuratedCaseId, CuratedFixtureData>;

export interface WasmBootstrapMeta {
  defaultSelection: string;
  defaultItemId: string;
  quickCases: StaticQuickCase[];
  bootElapsedMs: number;
  engine: string;
  version: string;
}

const id = z.string().min(1).max(150);
const changeInput = z
  .object({
    requestId: z.uuid(),
    itemId: id,
    expectedRevision: z.number().int().positive(),
    after: z.string().trim().min(1).max(10000),
    evidenceId: id,
  })
  .strict();
const reviewInput = z
  .object({
    requestId: z.uuid(),
    expectedRevision: z.number().int().nonnegative().safe(),
    status: z.enum(['keep', 'revise', 'defer']),
    reason: z.string().trim().min(1, 'Add a reason for your decision.').max(4000),
  })
  .strict();
const cypherQueryInput = z
  .object({
    cypher: z.string().trim().min(1, 'Enter a read-only Cypher query.').max(4000),
    params: z.record(z.string(), z.unknown()).optional(),
    maxRows: z.number().int().min(1).max(200).optional(),
  })
  .strict();

function parseIncludeProposed(value: string | null): boolean {
  if (value === null || value === '' || value === 'false') return false;
  if (value === 'true') return true;
  throw new AppError(400, 'INVALID_INPUT', 'includeProposed must be true or false.');
}

export function seedWasmShowcase(
  store: RippleStoreCore,
  ingestion: Ingestion,
  fixtures: CasesFixtureBundle,
): WasmBootstrapMeta {
  const started = performance.now();
  store.seed();

  // Preload the 3 fast cases + the 80-doc OpenTelemetry corpus so every quick-switch case is live in Relate WASM.
  const rippleLoaded = loadCuratedCaseFixture(
    store,
    ingestion,
    'ripple-review-contract',
    fixtures['ripple-review-contract'],
  );
  const semverLoaded = loadCuratedCaseFixture(
    store,
    ingestion,
    'semver-deprecation',
    fixtures['semver-deprecation'],
  );
  const ownerLoaded = loadCuratedCaseFixture(
    store,
    ingestion,
    'async-owner',
    fixtures['async-owner'],
  );
  const otelLoaded = loadCuratedCaseFixture(
    store,
    ingestion,
    'otel-spec-corpus',
    fixtures['otel-spec-corpus'],
  );

  // Apply the lead review API contract change and save its Defer review so Review / Brief / History are populated.
  const rippleFixture = fixtures['ripple-review-contract'];
  const applied = store.applyChange({
    requestId: newUuid(),
    itemId: rippleLoaded.proposal.itemId,
    expectedRevision: rippleLoaded.proposal.expectedRevision ?? 1,
    after: rippleLoaded.proposal.after,
    evidenceId: rippleLoaded.proposal.evidenceId,
  });
  const deferTarget = applied.reviews.find((r) => r.itemId === rippleLoaded.selectedItemId);
  if (deferTarget) {
    store.saveReview(applied.change.id, rippleLoaded.selectedItemId, {
      requestId: newUuid(),
      expectedRevision: deferTarget.revision,
      status: rippleFixture.review.status,
      reason: rippleFixture.review.reason,
    });
  }

  // Save a v2 source on async-owner so Older source badges and Stale-Source Dependency Radar are active.
  const ownerFixture = fixtures['async-owner'];
  const ownerSource = store
    .workspace()
    .sources.find((s) => s.title === ownerFixture.sources[0].title && s.version === '1');
  if (ownerSource) {
    ingestion.source({
      requestId: newUuid(),
      documentId: ownerSource.documentId,
      expectedVersion: 1,
      title: `${ownerSource.title} (updated)`,
      text: ownerFixture.proposal.after,
    });
  }

  const quickCases: StaticQuickCase[] = [
    {
      id: 'otel-spec-corpus',
      label: 'OpenTelemetry 80-doc Spec (18 impacts · 5 hops · 6 SIGs)',
      selection: `proposal:${otelLoaded.proposal.id}`,
      itemId: otelLoaded.selectedItemId,
    },
    {
      id: 'ripple-api',
      label: 'Review API contract (applied · Defer)',
      selection: applied.change.id,
      itemId: rippleLoaded.selectedItemId,
    },
    {
      id: 'semver',
      label: 'SemVer 2.0.0 (7 paths · What-If)',
      selection: `proposal:${semverLoaded.proposal.id}`,
      itemId: semverLoaded.selectedItemId,
    },
    {
      id: 'async-owner',
      label: 'Storage owner (older source · What-If)',
      selection: `proposal:${ownerLoaded.proposal.id}`,
      itemId: ownerLoaded.selectedItemId,
    },
    {
      id: 'inventory',
      label: 'Inventory example (EN/KO)',
      selection: 'proposal:supplier-daily',
      itemId: 'T1',
    },
  ];

  return {
    defaultSelection: `proposal:${otelLoaded.proposal.id}`,
    defaultItemId: otelLoaded.selectedItemId,
    quickCases,
    bootElapsedMs: Math.round((performance.now() - started) * 10) / 10,
    engine: store.engineName(),
    version: store.engineVersion(),
  };
}

export function routeWasmRequest(
  store: RippleStoreCore,
  ingestion: Ingestion,
  fixtures: CasesFixtureBundle,
  rawUrl: string,
  methodRaw = 'GET',
  body?: unknown,
): { status: number; data: unknown } {
  const method = methodRaw.toUpperCase();
  const parsed = new URL(rawUrl, 'http://wasm.faultline.local');
  const path = parsed.pathname;

  try {
    if (method === 'GET') {
      if (path === '/api/health') {
        store.query('RETURN 1 AS ok');
        return {
          status: 200,
          data: { ok: true, engine: store.engineName(), version: store.engineVersion() },
        };
      }
      if (path === '/api/workspace') return { status: 200, data: store.workspace() };
      if (path === '/api/insights') return { status: 200, data: readInsights(store) };
      if (path === '/api/changes') {
        const query = Object.fromEntries(parsed.searchParams.entries());
        return { status: 200, data: readChanges(store, query) };
      }
      if (path === '/api/history') {
        const query = Object.fromEntries(parsed.searchParams.entries());
        return { status: 200, data: readHistory(store, query) };
      }

      const impactMatch = /^\/api\/items\/([^/]+)\/impact$/.exec(path);
      if (impactMatch) {
        const itemId = decodeURIComponent(impactMatch[1]);
        const includeProposed = parseIncludeProposed(parsed.searchParams.get('includeProposed'));
        return {
          status: 200,
          data: includeProposed ? store.whatIfImpact(itemId) : store.impact(itemId),
        };
      }

      const traceMatch = /^\/api\/items\/([^/]+)\/trace$/.exec(path);
      if (traceMatch) {
        const itemId = decodeURIComponent(traceMatch[1]);
        const includeProposed = parseIncludeProposed(parsed.searchParams.get('includeProposed'));
        return {
          status: 200,
          data: includeProposed ? store.traceWhatIfImpact(itemId) : store.traceImpact(itemId),
        };
      }

      const upstreamMatch = /^\/api\/items\/([^/]+)\/upstream$/.exec(path);
      if (upstreamMatch) {
        return { status: 200, data: store.upstream(decodeURIComponent(upstreamMatch[1])) };
      }

      const evidenceMatch = /^\/api\/evidence\/([^/]+)$/.exec(path);
      if (evidenceMatch) {
        return { status: 200, data: store.getEvidence(decodeURIComponent(evidenceMatch[1])) };
      }

      const changeMatch = /^\/api\/changes\/([^/]+)$/.exec(path);
      if (changeMatch) {
        return { status: 200, data: store.getChange(decodeURIComponent(changeMatch[1])) };
      }
    }

    if (method === 'POST') {
      if (path === '/api/cypher/query') {
        const input = cypherQueryInput.parse(body);
        return {
          status: 200,
          data: store.queryReadOnly(input.cypher, input.params ?? {}, input.maxRows ?? 50),
        };
      }
      const caseMatch = /^\/api\/cases\/([^/]+)\/load$/.exec(path);
      if (caseMatch) {
        const caseName = decodeURIComponent(caseMatch[1]) as CuratedCaseId;
        const fixture = fixtures[caseName];
        if (!fixture) throw new AppError(400, 'UNKNOWN_CASE', `Unknown curated case: ${caseName}`);
        return {
          status: 201,
          data: loadCuratedCaseFixture(store, ingestion, caseName, fixture),
        };
      }
      if (path === '/api/sources') return { status: 201, data: ingestion.source(body) };
      if (path === '/api/items') return { status: 201, data: ingestion.item(body) };
      if (path === '/api/candidates') return { status: 201, data: ingestion.candidate(body) };
      const replaceMatch = /^\/api\/dependencies\/([^/]+)\/replacements$/.exec(path);
      if (replaceMatch) {
        return {
          status: 201,
          data: ingestion.replace(decodeURIComponent(replaceMatch[1]), body),
        };
      }
      if (path === '/api/proposals') return { status: 201, data: ingestion.proposal(body) };
      if (path === '/api/changes') {
        return { status: 201, data: store.applyChange(changeInput.parse(body)) };
      }
    }

    if (method === 'PUT') {
      const candidateMatch = /^\/api\/candidates\/([^/]+)$/.exec(path);
      if (candidateMatch) {
        return {
          status: 200,
          data: ingestion.decide(decodeURIComponent(candidateMatch[1]), body),
        };
      }
      const reviewMatch = /^\/api\/changes\/([^/]+)\/reviews\/([^/]+)$/.exec(path);
      if (reviewMatch) {
        return {
          status: 200,
          data: store.saveReview(
            decodeURIComponent(reviewMatch[1]),
            decodeURIComponent(reviewMatch[2]),
            reviewInput.parse(body),
          ),
        };
      }
    }

    throw new AppError(404, 'NOT_FOUND', 'API route not found.');
  } catch (error) {
    if (error instanceof ZodError) {
      return {
        status: 400,
        data: { error: error.issues[0].message, code: 'INVALID_INPUT' },
      };
    }
    if (error instanceof AppError) {
      return {
        status: error.status,
        data: { error: error.message, code: error.code },
      };
    }
    return {
      status: 500,
      data: {
        error: error instanceof Error ? error.message : 'Unexpected browser Relate WASM error.',
        code: 'STORE_ERROR',
      },
    };
  }
}
