// Generate a read-only static preview JSON bundle from real native Relate 1.0.1.
// Uses an isolated :memory: database; never opens a live user database.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StaticPreviewBundle, StaticQuickCase } from '../shared/static-preview.js';
import type { CuratedCaseId, EvidenceDetail, LoadedCaseResponse } from '../shared/types.js';
import { loadCase } from './evaluation/case.js';
import { readHistory } from '../server/history.js';
import { Ingestion } from '../server/ingestion.js';
import { loadCuratedCase, readInsights } from '../server/insights.js';
import { RippleStore } from '../server/store.js';

export function buildStaticPreviewBundle(): StaticPreviewBundle {
  const store = new RippleStore(':memory:');
  store.seed();
  const ingestion = new Ingestion(store);

  // 1. Load the three compact curated cases for the legacy static-JSON fallback bundle.
  //    (The 80-doc OpenTelemetry corpus runs live inside the browser Relate WASM workbench.)
  const rippleLoaded = loadCuratedCase(store, ingestion, 'ripple-review-contract');
  const semverLoaded = loadCuratedCase(store, ingestion, 'semver-deprecation');
  const ownerLoaded = loadCuratedCase(store, ingestion, 'async-owner');

  // 2. Apply the lead Ripple API change and record the fixture's Defer review so
  //    Explore, Review decisions, Decision brief, and History are all inspectable.
  const rippleFixture = loadCase('ripple-review-contract').fixture;
  const applied = store.applyChange({
    requestId: randomUUID(),
    itemId: rippleLoaded.proposal.itemId,
    expectedRevision: rippleLoaded.proposal.expectedRevision ?? 1,
    after: rippleLoaded.proposal.after,
    evidenceId: rippleLoaded.proposal.evidenceId,
  });
  const deferTarget = applied.reviews.find((r) => r.itemId === rippleLoaded.selectedItemId);
  assert.ok(deferTarget, 'Expected BUNDLE review in applied Ripple API change');
  const savedDetail = store.saveReview(applied.change.id, rippleLoaded.selectedItemId, {
    requestId: randomUUID(),
    expectedRevision: deferTarget.revision,
    status: rippleFixture.review.status,
    reason: rippleFixture.review.reason,
  });

  // 3. Save a v2 source version on async-owner's ownership doc (matching evaluation worker)
  //    so both the Stale-Source Dependency Radar and C-3 path staleness badges are live.
  const ownerFixture = loadCase('async-owner').fixture;
  const ownerSource = store
    .workspace()
    .sources.find((s) => s.title === ownerFixture.sources[0].title && s.version === '1');
  assert.ok(ownerSource, 'Expected async-owner v1 source');
  ingestion.source({
    requestId: randomUUID(),
    documentId: ownerSource.documentId,
    expectedVersion: 1,
    title: `${ownerSource.title} (updated)`,
    text: ownerFixture.proposal.after,
  });

  // 4. Extract authoritative outputs directly from native Relate 1.0.1.
  const rawWorkspace = store.workspace();
  const workspace: StaticPreviewBundle['workspace'] = {
    ...rawWorkspace,
    database: {
      engine: 'Relate',
      version: '1.0.1',
      path: 'static-preview (native Relate 1.0.1 snapshot)',
      storage: 'Static preview bundle (read-only)',
    },
  };
  const rawInsights = readInsights(store);
  const insights: StaticPreviewBundle['insights'] = {
    ...rawInsights,
    summary: {
      ...rawInsights.summary,
      storageMode: 'Static preview bundle (read-only)',
    },
  };

  const traces: StaticPreviewBundle['traces'] = {};
  const whatIfTraces: StaticPreviewBundle['whatIfTraces'] = {};
  const upstreams: StaticPreviewBundle['upstreams'] = {};
  for (const item of workspace.items) {
    traces[item.id] = store.traceImpact(item.id);
    whatIfTraces[item.id] = store.traceWhatIfImpact(item.id);
    upstreams[item.id] = store.upstream(item.id);
  }

  const evidenceIds = store
    .query('MATCH (e:Evidence) RETURN e.id AS id ORDER BY e.id')
    .rows.map((row) => String(row.id));
  const evidences: Record<string, EvidenceDetail> = {};
  for (const id of evidenceIds) evidences[id] = store.getEvidence(id);

  const changes: StaticPreviewBundle['changes'] = {
    [savedDetail.change.id]: store.getChange(savedDetail.change.id),
  };
  const history = readHistory(store, { limit: '50' }).entries;

  const cases: Partial<Record<CuratedCaseId, LoadedCaseResponse>> = {
    'ripple-review-contract': { ...rippleLoaded, alreadyLoaded: true },
    'semver-deprecation': { ...semverLoaded, alreadyLoaded: true },
    'async-owner': { ...ownerLoaded, alreadyLoaded: true },
  };

  const quickCases: StaticQuickCase[] = [
    {
      id: 'ripple-api',
      label: 'Ripple API (applied · Defer)',
      selection: savedDetail.change.id,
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

  assert.equal(traces[rippleLoaded.proposal.itemId].result.impacts.length, 4);
  assert.equal(traces[semverLoaded.proposal.itemId].result.impacts.length, 5);
  assert.equal(whatIfTraces[semverLoaded.proposal.itemId].result.impacts.length, 6);
  assert.ok(insights.staleDependencies.length > 0, 'Expected stale dependencies in static bundle');

  return {
    meta: {
      generatedFrom: 'native Relate 1.0.1',
      readOnly: true,
      defaultSelection: savedDetail.change.id,
      defaultItemId: rippleLoaded.selectedItemId,
      quickCases,
    },
    workspace,
    insights,
    traces,
    whatIfTraces,
    upstreams,
    evidences,
    changes,
    history,
    cases,
  };
}

export function writeStaticPreviewBundle(outPath: string) {
  const bundle = buildStaticPreviewBundle();
  const serialized = JSON.stringify(bundle);
  assert.equal(
    /[A-Za-z]:\\\\(?:Users|Windows|Program Files|OneDrive|Temp)/i.test(serialized) ||
      serialized.includes(process.cwd()),
    false,
    'Bundle must not leak local Windows paths',
  );
  const resolved = resolve(outPath);
  mkdirSync(dirname(resolved), { recursive: true });
  writeFileSync(resolved, serialized, 'utf8');
  return {
    ok: true,
    file: resolved,
    bytes: Buffer.byteLength(serialized, 'utf8'),
    items: bundle.workspace.items.length,
    sources: bundle.workspace.sources.length,
    changes: Object.keys(bundle.changes).length,
    staleDependencies: bundle.insights.staleDependencies.length,
    quickCases: bundle.meta.quickCases.length,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outArgIndex = process.argv.indexOf('--out');
  const target =
    outArgIndex >= 0 && process.argv[outArgIndex + 1]
      ? process.argv[outArgIndex + 1]
      : 'dist-pages/static-demo.json';
  console.log(JSON.stringify(writeStaticPreviewBundle(target), null, 2));
}
