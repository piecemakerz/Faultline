import assert from 'node:assert/strict';
import test from 'node:test';
import { buildStaticPreviewBundle } from '../scripts/export-static-demo.js';
import { routeStaticBundle } from '../src/static-preview.js';
import type {
  ChangeDetail,
  EvidenceDetail,
  HistoryPage,
  ImpactResult,
  ImpactTrace,
  LoadedCaseResponse,
  UpstreamResult,
  Workspace,
  WorkspaceInsights,
} from '../shared/types.js';
import { ApiError } from '../src/api.js';

test('static preview bundle exports native Relate 1.0.1 snapshots for all 4 cases without leaking local paths', () => {
  const bundle = buildStaticPreviewBundle();
  const serialized = JSON.stringify(bundle);
  assert.equal(/[A-Za-z]:\\/.test(serialized), false);
  assert.equal(serialized.includes('OneDrive'), false);
  assert.equal(bundle.meta.readOnly, true);
  assert.equal(bundle.meta.quickCases.length, 4);

  const ws = routeStaticBundle<Workspace>(bundle, '/api/workspace');
  assert.equal(ws.database.engine, 'Relate');
  assert.equal(ws.database.version, '1.0.1');
  assert.ok(ws.items.length >= 25);

  const insights = routeStaticBundle<WorkspaceInsights>(bundle, '/api/insights');
  assert.ok(insights.blastRadius.length > 0);
  assert.ok(insights.staleDependencies.length > 0);

  // Applied Ripple API change with Defer review
  const changeId = bundle.meta.defaultSelection;
  const detail = routeStaticBundle<ChangeDetail>(bundle, `/api/changes/${changeId}`);
  assert.equal(detail.change.snapshot.impacts.length, 4);
  assert.ok(detail.reviews.some((r) => r.status === 'defer'));

  // SemVer 2.0.0: 5 confirmed impacts vs 6 What-If impacts
  const semver = routeStaticBundle<LoadedCaseResponse>(
    bundle,
    '/api/cases/semver-deprecation/load',
    { method: 'POST' },
  );
  assert.equal(semver.alreadyLoaded, true);
  const semverConfirmed = routeStaticBundle<ImpactResult>(
    bundle,
    `/api/items/${semver.proposal.itemId}/impact`,
  );
  assert.equal(semverConfirmed.impacts.length, 5);
  const semverWhatIf = routeStaticBundle<ImpactResult>(
    bundle,
    `/api/items/${semver.proposal.itemId}/impact?includeProposed=true`,
  );
  assert.equal(semverWhatIf.impacts.length, 6);
  assert.equal(semverWhatIf.includesProposed, true);
  const semverTrace = routeStaticBundle<ImpactTrace>(
    bundle,
    `/api/items/${semver.proposal.itemId}/trace?includeProposed=true`,
  );
  assert.match(semverTrace.telemetry.cypher, /IN \['confirmed', 'proposed'\]/);

  // Upstream & evidence & history filtering
  const upstream = routeStaticBundle<UpstreamResult>(
    bundle,
    `/api/items/${semver.selectedItemId}/upstream`,
  );
  assert.ok(upstream.dependencies.length >= 2);
  const ev = routeStaticBundle<EvidenceDetail>(
    bundle,
    `/api/evidence/${semver.proposal.evidenceId}`,
  );
  assert.equal(ev.source.text.slice(ev.start, ev.end), ev.quote);

  const reviewHistory = routeStaticBundle<HistoryPage>(bundle, '/api/history?kind=review');
  assert.equal(reviewHistory.entries.length, 1);
  assert.equal(reviewHistory.entries[0].kind, 'review');

  // Actual writes are refused cleanly with 403 READ_ONLY_PREVIEW
  assert.throws(
    () => routeStaticBundle(bundle, '/api/changes', { method: 'POST', body: '{}' }),
    (err: unknown) =>
      err instanceof ApiError && err.status === 403 && err.code === 'READ_ONLY_PREVIEW',
  );
  assert.throws(
    () =>
      routeStaticBundle(bundle, `/api/changes/${changeId}/reviews/${bundle.meta.defaultItemId}`, {
        method: 'PUT',
        body: '{}',
      }),
    (err: unknown) =>
      err instanceof ApiError && err.status === 403 && err.code === 'READ_ONLY_PREVIEW',
  );
});
